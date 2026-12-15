-- Phase 2: answer history (one row per answer) and the coach dashboard.
--
-- What changes:
--   * New table public.attempts: one row every time a player answers a
--     scenario. Players can read their own rows. Nobody writes to it directly;
--     answers go through record_answers().
--   * record_answers() checks each answer against the answer key kept in the
--     database (private.scenario_keys), so the app sends "I picked answer X",
--     not "I got it right". It also limits how fast answers can be saved
--     (30 a minute, 600 a day per player) and ignores repeats of the same
--     answer, so a flaky connection can safely retry.
--   * Leaderboard numbers now come only from saved answers: the correct /
--     partial / incorrect / timeout counters in scenario_progress and the best
--     streak in drill_sessions are set by record_answers(). Values the app
--     writes for them are ignored (a reset to zero is still allowed). The app
--     still saves the spaced-repetition schedule (ease, interval, next due).
--   * Coach dashboard functions (team owners/admins and club admins only):
--     get_team_answer_summary, get_team_category_stats, get_player_answers.
--
-- What this still can't stop: someone who reads the right answers out of the
-- app and scripts them at human speed. The rate limits keep that slow, and the
-- coach sees every answer with its time, so it is easy to spot.

-- ------------------------------------------------------------
-- 1. Answer keys (not reachable from the app's API)
-- ------------------------------------------------------------
create table if not exists private.scenario_keys (
  scenario_id text primary key,
  best_id text not null,
  ok_id text not null,
  bad_id text not null,
  category text not null,
  sport text not null,
  level text not null,
  position text,
  title text not null,
  updated_at timestamptz not null default now()
);

revoke all on table private.scenario_keys from public, anon, authenticated;

-- ------------------------------------------------------------
-- 2. Answer history
-- ------------------------------------------------------------
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  -- Made by the app for each answer, so a retried save isn't counted twice.
  client_id uuid not null,
  scenario_id text not null,
  category text not null,
  -- The answer the player picked; null when time ran out.
  choice_id text,
  -- Worked out by the database from the answer key.
  quality public.answer_quality not null,
  response_ms integer check (response_ms is null or response_ms between 0 and 3600000),
  mode text not null default 'drill' check (mode in ('drill', 'quiz')),
  -- When the player answered (may be earlier than created_at if they were offline).
  answered_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint attempts_user_client_unique unique (user_id, client_id)
);

create index if not exists attempts_user_answered_idx on public.attempts (user_id, answered_at desc);
create index if not exists attempts_user_created_idx on public.attempts (user_id, created_at desc);

alter table public.attempts enable row level security;

revoke all on table public.attempts from public, anon, authenticated;
grant select on table public.attempts to authenticated;

drop policy if exists "Players read their own answers" on public.attempts;
create policy "Players read their own answers"
  on public.attempts for select
  to authenticated
  using (user_id = (select auth.uid()));

-- The database keeps a running streak so best_streak can be worked out exactly.
alter table public.drill_sessions
  add column if not exists current_streak integer not null default 0;

-- ------------------------------------------------------------
-- 3. Guards: counters and streaks come only from saved answers
-- ------------------------------------------------------------
create or replace function private.guard_scenario_progress()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_session_id uuid;
begin
  -- record_answers() and admin tools run as the table owner and are not limited.
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  -- Always attach progress to the caller's own session.
  select ds.id into v_session_id
  from public.drill_sessions ds
  where ds.user_id = new.user_id;

  if v_session_id is null then
    raise exception 'No drill session for this account'
      using errcode = '42501';
  end if;
  new.session_id := v_session_id;

  if tg_op = 'INSERT' then
    -- An upsert onto an existing row is checked by the UPDATE branch instead
    -- (Postgres runs this INSERT check first, then the update).
    if exists (
      select 1 from public.scenario_progress sp
      where sp.user_id = new.user_id and sp.scenario_id = new.scenario_id
    ) then
      return new;
    end if;

    new.correct := 0;
    new.incorrect := 0;
    new.partial := 0;
    new.timeouts := 0;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  if new.user_id is distinct from old.user_id or new.scenario_id is distinct from old.scenario_id then
    raise exception 'You cannot move progress to another account or scenario'
      using errcode = '42501';
  end if;

  -- Counters only change through record_answers().
  new.correct := old.correct;
  new.incorrect := old.incorrect;
  new.partial := old.partial;
  new.timeouts := old.timeouts;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.guard_scenario_progress() from public, anon, authenticated;

create or replace function private.guard_drill_session()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.total_attempts := 0;
    new.total_correct := 0;
    new.scenarios_mastered := 0;
    new.best_streak := 0;
    new.current_streak := 0;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  if new.user_id is distinct from old.user_id or new.id is distinct from old.id then
    raise exception 'You cannot move a drill session to another account'
      using errcode = '42501';
  end if;

  -- Totals come only from scenario_progress.
  new.total_attempts := old.total_attempts;
  new.total_correct := old.total_correct;
  new.scenarios_mastered := old.scenarios_mastered;
  new.created_at := old.created_at;
  new.updated_at := now();

  -- Streaks come only from saved answers. The app may reset them to zero.
  if new.best_streak = 0 then
    new.current_streak := 0;
  else
    new.best_streak := old.best_streak;
    new.current_streak := old.current_streak;
  end if;

  return new;
end;
$$;

revoke all on function private.guard_drill_session() from public, anon, authenticated;

-- ------------------------------------------------------------
-- 4. record_answers: the only way to save an answer
-- ------------------------------------------------------------
-- p_answers is a list of up to 25 answers:
--   [{ "client_id": uuid, "scenario_id": text, "choice_id": text or null,
--      "response_ms": int, "answered_at": timestamp, "mode": "drill" }]
-- Returns one row per answer with a status:
--   saved, duplicate (already saved earlier): done, the app can forget it
--   rate_limited: try again later
--   unknown_scenario, invalid, too_old: will never save, the app should drop it
create or replace function public.record_answers(p_answers jsonb)
returns table (client_id uuid, status text, quality public.answer_quality)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_session_id uuid;
  v_last_minute int;
  v_last_day int;
  v_item jsonb;
  v_client_id uuid;
  v_scenario_id text;
  v_choice_id text;
  v_response_ms int;
  v_answered_at timestamptz;
  v_mode text;
  v_key private.scenario_keys%rowtype;
  v_quality public.answer_quality;
begin
  if v_uid is null then
    raise exception 'Sign in to save answers' using errcode = '42501';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'Answers must be a list' using errcode = '22023';
  end if;
  if jsonb_array_length(p_answers) > 25 then
    raise exception 'At most 25 answers at a time' using errcode = '22023';
  end if;

  -- Make sure the player has a drill session to count answers in.
  insert into public.drill_sessions (user_id) values (v_uid)
  on conflict (user_id) do nothing;
  select ds.id into v_session_id from public.drill_sessions ds where ds.user_id = v_uid;

  -- One save at a time per player, so the rate limits and streak stay exact.
  perform 1 from public.drill_sessions ds where ds.id = v_session_id for update;

  select
    count(*) filter (where a.created_at > now() - interval '1 minute'),
    count(*)
  into v_last_minute, v_last_day
  from public.attempts a
  where a.user_id = v_uid and a.created_at > now() - interval '1 day';

  for v_item in
    select e.value
    from jsonb_array_elements(p_answers) as e(value)
    order by e.value->>'answered_at' nulls last
  loop
    v_client_id := null;
    v_quality := null;

    -- Read and check the fields.
    begin
      v_client_id := (v_item->>'client_id')::uuid;
      v_scenario_id := v_item->>'scenario_id';
      v_choice_id := nullif(v_item->>'choice_id', '');
      v_response_ms := (v_item->>'response_ms')::int;
      v_answered_at := coalesce((v_item->>'answered_at')::timestamptz, now());
      v_mode := coalesce(v_item->>'mode', 'drill');
    exception when others then
      client_id := v_client_id; status := 'invalid'; quality := null;
      return next;
      continue;
    end;

    if v_client_id is null or v_scenario_id is null or v_mode not in ('drill', 'quiz')
       or (v_response_ms is not null and (v_response_ms < 0 or v_response_ms > 3600000)) then
      client_id := v_client_id; status := 'invalid'; quality := null;
      return next;
      continue;
    end if;

    if exists (
      select 1 from public.attempts a where a.user_id = v_uid and a.client_id = v_client_id
    ) then
      client_id := v_client_id; status := 'duplicate'; quality := null;
      return next;
      continue;
    end if;

    -- Answers from the future count as now; answers older than 30 days are dropped.
    if v_answered_at > now() then
      v_answered_at := now();
    elsif v_answered_at < now() - interval '30 days' then
      client_id := v_client_id; status := 'too_old'; quality := null;
      return next;
      continue;
    end if;

    select * into v_key from private.scenario_keys k where k.scenario_id = v_scenario_id;
    if not found then
      client_id := v_client_id; status := 'unknown_scenario'; quality := null;
      return next;
      continue;
    end if;

    v_quality := case
      when v_choice_id is null then 'timeout'
      when v_choice_id = v_key.best_id then 'best'
      when v_choice_id = v_key.ok_id then 'ok'
      when v_choice_id = v_key.bad_id then 'bad'
    end::public.answer_quality;

    if v_quality is null then
      client_id := v_client_id; status := 'invalid'; quality := null;
      return next;
      continue;
    end if;

    if v_last_minute >= 30 or v_last_day >= 600 then
      client_id := v_client_id; status := 'rate_limited'; quality := null;
      return next;
      continue;
    end if;

    insert into public.attempts
      (user_id, client_id, scenario_id, category, choice_id, quality, response_ms, mode, answered_at)
    values
      (v_uid, v_client_id, v_scenario_id, v_key.category, v_choice_id, v_quality, v_response_ms, v_mode, v_answered_at);

    v_last_minute := v_last_minute + 1;
    v_last_day := v_last_day + 1;

    -- Count it. The app saves the spaced-repetition schedule separately.
    insert into public.scenario_progress as sp
      (user_id, session_id, scenario_id, correct, partial, incorrect, timeouts, repetitions, last_shown, last_answer)
    values
      (v_uid, v_session_id, v_scenario_id,
       (v_quality = 'best')::int, (v_quality = 'ok')::int, (v_quality = 'bad')::int, (v_quality = 'timeout')::int,
       1, v_answered_at, v_quality)
    on conflict (user_id, scenario_id) do update set
      correct = sp.correct + (v_quality = 'best')::int,
      partial = sp.partial + (v_quality = 'ok')::int,
      incorrect = sp.incorrect + (v_quality = 'bad')::int,
      timeouts = sp.timeouts + (v_quality = 'timeout')::int,
      updated_at = now();

    update public.drill_sessions ds set
      current_streak = case when v_quality = 'best' then ds.current_streak + 1 else 0 end,
      best_streak = greatest(ds.best_streak, case when v_quality = 'best' then ds.current_streak + 1 else 0 end)
    where ds.id = v_session_id;

    client_id := v_client_id; status := 'saved'; quality := v_quality;
    return next;
  end loop;
end;
$$;

revoke all on function public.record_answers(jsonb) from public, anon;
grant execute on function public.record_answers(jsonb) to authenticated;

-- ------------------------------------------------------------
-- 5. Coach dashboard functions (team owners/admins and club admins)
-- ------------------------------------------------------------

-- One row per team member: how many answers in the last p_days and how they went.
create or replace function public.get_team_answer_summary(p_team_id uuid, p_days integer default 30)
returns table (
  user_id uuid,
  display_name text,
  team_role public.team_role,
  answers integer,
  best integer,
  ok integer,
  bad integer,
  timeouts integer,
  avg_response_ms integer,
  last_answered_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_team_admin(p_team_id) then
    raise exception 'Only this team''s coaches can see its answers' using errcode = '42501';
  end if;

  return query
  select
    tm.user_id,
    p.display_name,
    tm.role,
    count(a.id)::int,
    (count(a.id) filter (where a.quality = 'best'))::int,
    (count(a.id) filter (where a.quality = 'ok'))::int,
    (count(a.id) filter (where a.quality = 'bad'))::int,
    (count(a.id) filter (where a.quality = 'timeout'))::int,
    (avg(a.response_ms) filter (where a.quality <> 'timeout'))::int,
    max(a.answered_at)
  from public.team_members tm
  join public.profiles p on p.id = tm.user_id
  left join public.attempts a
    on a.user_id = tm.user_id
   and a.answered_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
  where tm.team_id = p_team_id
  group by tm.user_id, p.display_name, tm.role
  order by p.display_name;
end;
$$;

-- One row per team member and situation (scenario category) they answered.
create or replace function public.get_team_category_stats(p_team_id uuid, p_days integer default 30)
returns table (
  user_id uuid,
  category text,
  answers integer,
  best integer,
  ok integer,
  bad integer,
  timeouts integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_team_admin(p_team_id) then
    raise exception 'Only this team''s coaches can see its answers' using errcode = '42501';
  end if;

  return query
  select
    a.user_id,
    a.category,
    count(*)::int,
    (count(*) filter (where a.quality = 'best'))::int,
    (count(*) filter (where a.quality = 'ok'))::int,
    (count(*) filter (where a.quality = 'bad'))::int,
    (count(*) filter (where a.quality = 'timeout'))::int
  from public.attempts a
  join public.team_members tm on tm.user_id = a.user_id and tm.team_id = p_team_id
  where a.answered_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
  group by a.user_id, a.category;
end;
$$;

-- A player's most recent answers, for their coach.
create or replace function public.get_player_answers(p_team_id uuid, p_user_id uuid, p_limit integer default 50)
returns table (
  id uuid,
  scenario_id text,
  category text,
  quality public.answer_quality,
  response_ms integer,
  answered_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_team_admin(p_team_id) then
    raise exception 'Only this team''s coaches can see its answers' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.team_members tm where tm.team_id = p_team_id and tm.user_id = p_user_id
  ) then
    raise exception 'That player is not on this team' using errcode = '42501';
  end if;

  return query
  select a.id, a.scenario_id, a.category, a.quality, a.response_ms, a.answered_at
  from public.attempts a
  where a.user_id = p_user_id
  order by a.answered_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 200));
end;
$$;

revoke all on function public.get_team_answer_summary(uuid, integer) from public, anon;
revoke all on function public.get_team_category_stats(uuid, integer) from public, anon;
revoke all on function public.get_player_answers(uuid, uuid, integer) from public, anon;
grant execute on function public.get_team_answer_summary(uuid, integer) to authenticated;
grant execute on function public.get_team_category_stats(uuid, integer) to authenticated;
grant execute on function public.get_player_answers(uuid, uuid, integer) to authenticated;

-- ------------------------------------------------------------
-- 6. Answer keys for the current scenarios
-- ------------------------------------------------------------
-- Answer keys for 42 scenarios (generated by scripts/generate-answer-keys.mjs).
insert into private.scenario_keys
  (scenario_id, best_id, ok_id, bad_id, category, sport, level, position, title)
values
  ('baseball-001', 'baseball-001-best', 'baseball-001-ok', 'baseball-001-bad', 'bases-empty', 'baseball', 'high-school', 'ss', 'Grounder to Shortstop, Bases Empty'),
  ('baseball-002', 'baseball-002-best', 'baseball-002-ok', 'baseball-002-bad', 'bases-empty', 'baseball', 'high-school', 'cf', 'Fly Ball to Center Field, Bases Empty'),
  ('baseball-003', 'baseball-003-best', 'baseball-003-ok', 'baseball-003-bad', 'runner-1b', 'baseball', 'high-school', 'ss', 'Double Play Ball, Runner on First'),
  ('baseball-004', 'baseball-004-best', 'baseball-004-ok', 'baseball-004-bad', 'runner-1b', 'baseball', 'high-school', 'lf', 'Fly Ball to Left Field, Runner on First'),
  ('baseball-005', 'baseball-005-best', 'baseball-005-ok', 'baseball-005-bad', 'runners-1b-3b', 'baseball', 'college', 'ss', 'Grounder to Shortstop, Runners on 1st & 3rd, Two Outs'),
  ('baseball-006', 'baseball-006-best', 'baseball-006-ok', 'baseball-006-bad', 'runners-1b-3b', 'baseball', 'high-school', 'cf', 'Fly Ball to Center, Runners on 1st & 3rd'),
  ('baseball-007', 'baseball-007-best', 'baseball-007-ok', 'baseball-007-bad', 'bases-loaded', 'baseball', 'high-school', 'c', 'Pop-up Behind Home Plate, Bases Loaded'),
  ('softball-001', 'softball-001-best', 'softball-001-ok', 'softball-001-bad', 'runner-2b', 'softball', 'high-school', 'ss', 'Grounder to Shortstop, Runner on Second'),
  ('softball-002', 'softball-002-best', 'softball-002-ok', 'softball-002-bad', 'runners-1b-2b', 'softball', 'college', 'p', 'Bunted Ball, Runners on 1st & 2nd'),
  ('softball-003', 'softball-003-best', 'softball-003-ok', 'softball-003-bad', 'bases-empty', 'softball', 'high-school', 'lf', 'Line Drive to Left Field, Bases Empty'),
  ('softball-004', 'softball-004-best', 'softball-004-ok', 'softball-004-bad', 'double-play-ball', 'softball', 'college', '3b', 'Grounder to Third, Runner on First (Potential DP)'),
  ('baseball-008', 'baseball-008-best', 'baseball-008-ok', 'baseball-008-bad', 'throwing-accuracy', 'baseball', 'high-school', 'rf', 'Single to Right Field, Runner on First'),
  ('baseball-009', 'baseball-009-best', 'baseball-009-ok', 'baseball-009-bad', 'cutoff-relay', 'baseball', 'college', 'c', 'Cutoff Assignment on a Single to Right'),
  ('softball-005', 'softball-005-best', 'softball-005-ok', 'softball-005-bad', 'situational-awareness', 'softball', 'high-school', 'ss', 'Infield Pop-up Between Short and Second, Runners on 1st & 2nd'),
  ('baseball-010', 'baseball-010-best', 'baseball-010-ok', 'baseball-010-bad', 'bases-empty', 'baseball', 'high-school', '2b', 'Slow Roller to Second Base, Bases Empty'),
  ('baseball-011', 'baseball-011-best', 'baseball-011-ok', 'baseball-011-bad', 'runner-3b', 'baseball', 'high-school', 'ss', 'Grounder to Short, Runner on Third, Less Than Two Outs'),
  ('baseball-012', 'baseball-012-best', 'baseball-012-ok', 'baseball-012-bad', 'runner-3b', 'baseball', 'college', '3b', 'Squeeze Bunt, Runner on Third'),
  ('baseball-013', 'baseball-013-best', 'baseball-013-ok', 'baseball-013-bad', 'runners-2b-3b', 'baseball', 'high-school', 'ss', 'Grounder to Short, Runners on 2nd & 3rd, One Out'),
  ('baseball-014', 'baseball-014-best', 'baseball-014-ok', 'baseball-014-bad', 'runners-2b-3b', 'baseball', 'high-school', 'cf', 'Fly Ball to Center, Runners on 2nd & 3rd, One Out'),
  ('baseball-015', 'baseball-015-best', 'baseball-015-ok', 'baseball-015-bad', 'runners-1b-2b', 'baseball', 'high-school', '3b', 'Grounder to Third, Runners on 1st & 2nd, No Outs'),
  ('baseball-016', 'baseball-016-best', 'baseball-016-ok', 'baseball-016-bad', 'bases-loaded', 'baseball', 'college', 'ss', 'Grounder to Short, Bases Loaded, Two Outs'),
  ('baseball-017', 'baseball-017-best', 'baseball-017-ok', 'baseball-017-bad', 'bases-loaded', 'baseball', 'high-school', '1b', 'Grounder to First, Bases Loaded, No Outs'),
  ('softball-006', 'softball-006-best', 'softball-006-ok', 'softball-006-bad', 'runner-3b', 'softball', 'high-school', 'rf', 'Fly Ball to Right, Runner on Third, Less Than Two Outs'),
  ('softball-007', 'softball-007-best', 'softball-007-ok', 'softball-007-bad', 'runners-2b-3b', 'softball', 'college', 'c', 'Passed Ball, Runners on 2nd & 3rd'),
  ('softball-008', 'softball-008-best', 'softball-008-ok', 'softball-008-bad', 'bases-loaded', 'softball', 'high-school', 'ss', 'Line Drive to Short, Bases Loaded, One Out'),
  ('softball-009', 'softball-009-best', 'softball-009-ok', 'softball-009-bad', 'runner-1b', 'softball', 'high-school', '2b', 'Steal Attempt, Runner on First'),
  ('softball-010', 'softball-010-best', 'softball-010-ok', 'softball-010-bad', 'runners-1b-3b', 'softball', 'college', 'lf', 'Single to Left, Runners on 1st & 3rd'),
  ('baseball-018', 'baseball-018-best', 'baseball-018-ok', 'baseball-018-bad', 'bases-empty', 'baseball', 'high-school', '3b', 'Bunt Down Third Base Line, Bases Empty'),
  ('baseball-019', 'baseball-019-best', 'baseball-019-ok', 'baseball-019-bad', 'bases-empty', 'baseball', 'college', 'cf', 'Gap Shot to Center, Bases Empty, Two Outs'),
  ('baseball-020', 'baseball-020-best', 'baseball-020-ok', 'baseball-020-bad', 'runner-2b', 'baseball', 'high-school', 'p', 'Comebacker to Pitcher, Runner on Second'),
  ('bunt-r1-3b-0out', 'bunt-r1-3b-0out-best', 'bunt-r1-3b-0out-ok', 'bunt-r1-3b-0out-bad', 'bunt-defense', 'softball', 'high-school', '3b', 'Bunt to 3B Side, Runner on 1st, No Outs'),
  ('bunt-r1-3b-1out', 'bunt-r1-3b-1out-best', 'bunt-r1-3b-1out-ok', 'bunt-r1-3b-1out-bad', 'bunt-defense', 'softball', 'high-school', '3b', 'Bunt to 3B Side, Runner on 1st, One Out'),
  ('bunt-r1-3b-2out', 'bunt-r1-3b-2out-best', 'bunt-r1-3b-2out-ok', 'bunt-r1-3b-2out-bad', 'bunt-defense', 'softball', 'high-school', '3b', 'Bunt to 3B Side, Runner on 1st, Two Outs'),
  ('bunt-r1-1b-0out', 'bunt-r1-1b-0out-best', 'bunt-r1-1b-0out-ok', 'bunt-r1-1b-0out-bad', 'bunt-defense', 'softball', 'high-school', '1b', 'Bunt to 1B Side, Runner on 1st, No Outs'),
  ('bunt-r1-1b-1out', 'bunt-r1-1b-1out-best', 'bunt-r1-1b-1out-ok', 'bunt-r1-1b-1out-bad', 'bunt-defense', 'softball', 'high-school', '1b', 'Bunt to 1B Side, Runner on 1st, One Out'),
  ('bunt-r1-1b-2out', 'bunt-r1-1b-2out-best', 'bunt-r1-1b-2out-ok', 'bunt-r1-1b-2out-bad', 'bunt-defense', 'softball', 'high-school', '1b', 'Bunt to 1B Side, Runner on 1st, Two Outs'),
  ('bunt-r1-p-0out', 'bunt-r1-p-0out-best', 'bunt-r1-p-0out-ok', 'bunt-r1-p-0out-bad', 'bunt-defense', 'softball', 'high-school', 'p', 'Bunt to Pitcher, Runner on 1st, No Outs'),
  ('bunt-r1-p-1out', 'bunt-r1-p-1out-best', 'bunt-r1-p-1out-ok', 'bunt-r1-p-1out-bad', 'bunt-defense', 'softball', 'high-school', 'p', 'Bunt to Pitcher, Runner on 1st, One Out'),
  ('bunt-r1-p-2out', 'bunt-r1-p-2out-best', 'bunt-r1-p-2out-ok', 'bunt-r1-p-2out-bad', 'bunt-defense', 'softball', 'high-school', 'p', 'Bunt to Pitcher, Runner on 1st, Two Outs'),
  ('bunt-r1-c-0out', 'bunt-r1-c-0out-best', 'bunt-r1-c-0out-ok', 'bunt-r1-c-0out-bad', 'bunt-defense', 'softball', 'college', 'c', 'Catcher Fields Bunt, Runner on 1st, No Outs'),
  ('bunt-r1-c-1out', 'bunt-r1-c-1out-best', 'bunt-r1-c-1out-ok', 'bunt-r1-c-1out-bad', 'bunt-defense', 'softball', 'college', 'c', 'Catcher Fields Bunt, Runner on 1st, One Out'),
  ('bunt-r1-c-2out', 'bunt-r1-c-2out-best', 'bunt-r1-c-2out-ok', 'bunt-r1-c-2out-bad', 'bunt-defense', 'softball', 'college', 'c', 'Catcher Fields Bunt, Runner on 1st, Two Outs')
on conflict (scenario_id) do update set
  best_id = excluded.best_id,
  ok_id = excluded.ok_id,
  bad_id = excluded.bad_id,
  category = excluded.category,
  sport = excluded.sport,
  level = excluded.level,
  position = excluded.position,
  title = excluded.title,
  updated_at = now();

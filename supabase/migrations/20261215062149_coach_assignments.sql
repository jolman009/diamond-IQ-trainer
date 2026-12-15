-- Phase 3: coach assignments (quizzes and practice sets) with opponent scouting.
--
-- What changes:
--   * New table public.assignments: a coach picks a list of scenarios for one
--     team, as a "quiz" (timed, scored on the first try) or "practice"
--     (untimed). It can carry a scouting report: the opponent's name and its
--     tendencies (for example "bunts a lot"), which the app used to choose
--     the scenarios. Nobody reads or writes the table directly; it goes
--     through the functions below.
--   * attempts.assignment_id: an answer given inside an assignment is linked
--     to it, so the coach can see who finished and how they did.
--   * record_answers() accepts an optional assignment_id on each answer. It
--     only links the answer if the player is on that team and the scenario is
--     part of the assignment; otherwise the answer is still saved, unlinked.
--   * Functions:
--       create_assignment, archive_assignment, get_team_assignments,
--       get_assignment_results   (team owners/admins and club admins)
--       get_my_assignments        (players: assignments for teams they're on)

-- ------------------------------------------------------------
-- 1. Assignments
-- ------------------------------------------------------------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  mode text not null default 'quiz' check (mode in ('quiz', 'practice')),
  scenario_ids text[] not null check (cardinality(scenario_ids) between 1 and 50),
  -- Scouting report (optional)
  opponent text check (opponent is null or char_length(opponent) <= 80),
  tendencies text[] not null default '{}' check (cardinality(tendencies) <= 20),
  note text check (note is null or char_length(note) <= 1000),
  due_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists assignments_team_idx on public.assignments (team_id, created_at desc);

alter table public.assignments enable row level security;
revoke all on table public.assignments from public, anon, authenticated;
-- No policies: reads and writes go through the functions below.

alter table public.attempts
  add column if not exists assignment_id uuid references public.assignments(id) on delete set null;

create index if not exists attempts_assignment_idx
  on public.attempts (assignment_id, user_id, scenario_id, answered_at)
  where assignment_id is not null;

-- ------------------------------------------------------------
-- 2. record_answers: same as before, plus the optional assignment link
-- ------------------------------------------------------------
-- p_answers is a list of up to 25 answers:
--   [{ "client_id": uuid, "scenario_id": text, "choice_id": text or null,
--      "response_ms": int, "answered_at": timestamp, "mode": "drill" | "quiz",
--      "assignment_id": uuid or null }]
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
  v_assignment_id uuid;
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

  insert into public.drill_sessions (user_id) values (v_uid)
  on conflict (user_id) do nothing;
  select ds.id into v_session_id from public.drill_sessions ds where ds.user_id = v_uid;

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
    v_assignment_id := null;

    begin
      v_client_id := (v_item->>'client_id')::uuid;
      v_scenario_id := v_item->>'scenario_id';
      v_choice_id := nullif(v_item->>'choice_id', '');
      v_response_ms := (v_item->>'response_ms')::int;
      v_answered_at := coalesce((v_item->>'answered_at')::timestamptz, now());
      v_mode := coalesce(v_item->>'mode', 'drill');
      v_assignment_id := nullif(v_item->>'assignment_id', '')::uuid;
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

    -- Link to the assignment only if the player is on its team and the
    -- scenario is part of it. Otherwise keep the answer, without the link.
    if v_assignment_id is not null and not exists (
      select 1
      from public.assignments asg
      join public.team_members tm on tm.team_id = asg.team_id and tm.user_id = v_uid
      where asg.id = v_assignment_id
        and v_scenario_id = any (asg.scenario_ids)
    ) then
      v_assignment_id := null;
    end if;

    insert into public.attempts
      (user_id, client_id, scenario_id, category, choice_id, quality, response_ms, mode, answered_at, assignment_id)
    values
      (v_uid, v_client_id, v_scenario_id, v_key.category, v_choice_id, v_quality, v_response_ms, v_mode, v_answered_at, v_assignment_id);

    v_last_minute := v_last_minute + 1;
    v_last_day := v_last_day + 1;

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
-- 3. Coach functions
-- ------------------------------------------------------------
create or replace function public.create_assignment(
  p_team_id uuid,
  p_title text,
  p_mode text,
  p_scenario_ids text[],
  p_due_at timestamptz default null,
  p_opponent text default null,
  p_tendencies text[] default '{}',
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids text[];
  v_unknown text;
  v_id uuid;
begin
  if not private.is_team_admin(p_team_id) then
    raise exception 'Only this team''s coaches can make assignments' using errcode = '42501';
  end if;
  if coalesce(btrim(p_title), '') = '' then
    raise exception 'Give the assignment a name' using errcode = '22023';
  end if;

  -- Keep the coach's order, drop repeats.
  select array_agg(s.id order by s.first_pos)
  into v_ids
  from (
    select x.id, min(x.pos) as first_pos
    from unnest(p_scenario_ids) with ordinality as x(id, pos)
    where x.id is not null
    group by x.id
  ) s;

  if v_ids is null or cardinality(v_ids) = 0 then
    raise exception 'Pick at least one scenario' using errcode = '22023';
  end if;
  if cardinality(v_ids) > 50 then
    raise exception 'At most 50 scenarios in one assignment' using errcode = '22023';
  end if;

  select u.id into v_unknown
  from unnest(v_ids) as u(id)
  where not exists (select 1 from private.scenario_keys k where k.scenario_id = u.id)
  limit 1;
  if v_unknown is not null then
    raise exception 'Unknown scenario: %', v_unknown using errcode = '22023';
  end if;

  insert into public.assignments
    (team_id, created_by, title, mode, scenario_ids, due_at, opponent, tendencies, note)
  values (
    p_team_id,
    (select auth.uid()),
    btrim(p_title),
    coalesce(p_mode, 'quiz'),
    v_ids,
    p_due_at,
    nullif(btrim(coalesce(p_opponent, '')), ''),
    coalesce(p_tendencies, '{}'),
    nullif(btrim(coalesce(p_note, '')), '')
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Hides an assignment from players and the coach list. Answers stay saved.
create or replace function public.archive_assignment(p_assignment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team_id uuid;
begin
  select a.team_id into v_team_id from public.assignments a where a.id = p_assignment_id;
  if v_team_id is null or not private.is_team_admin(v_team_id) then
    raise exception 'Only this team''s coaches can remove its assignments' using errcode = '42501';
  end if;
  update public.assignments set archived_at = now() where id = p_assignment_id and archived_at is null;
end;
$$;

-- The team's assignments with how many players have started and finished.
-- "Players" means team members with the member role (not owners/admins).
create or replace function public.get_team_assignments(p_team_id uuid)
returns table (
  id uuid,
  title text,
  mode text,
  scenario_ids text[],
  opponent text,
  tendencies text[],
  note text,
  due_at timestamptz,
  created_at timestamptz,
  players integer,
  players_started integer,
  players_finished integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_team_admin(p_team_id) then
    raise exception 'Only this team''s coaches can see its assignments' using errcode = '42501';
  end if;

  return query
  with players as (
    select tm.user_id from public.team_members tm
    where tm.team_id = p_team_id and tm.role = 'member'
  ),
  done as (
    select at.assignment_id, at.user_id, count(distinct at.scenario_id) as answered
    from public.attempts at
    join public.assignments a on a.id = at.assignment_id
    where a.team_id = p_team_id and at.user_id in (select pl.user_id from players pl)
    group by at.assignment_id, at.user_id
  )
  select
    a.id, a.title, a.mode, a.scenario_ids, a.opponent, a.tendencies, a.note, a.due_at, a.created_at,
    (select count(*) from players)::int,
    (select count(*) from done d where d.assignment_id = a.id)::int,
    (select count(*) from done d where d.assignment_id = a.id and d.answered >= cardinality(a.scenario_ids))::int
  from public.assignments a
  where a.team_id = p_team_id and a.archived_at is null
  order by a.created_at desc;
end;
$$;

-- One row per player on the team: how far they got and how their first try
-- at each scenario went (that's the quiz score).
create or replace function public.get_assignment_results(p_assignment_id uuid)
returns table (
  user_id uuid,
  display_name text,
  answered integer,
  total integer,
  best integer,
  ok integer,
  bad integer,
  timeouts integer,
  last_answered_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_asg public.assignments%rowtype;
begin
  select * into v_asg from public.assignments a where a.id = p_assignment_id;
  if not found or not private.is_team_admin(v_asg.team_id) then
    raise exception 'Only this team''s coaches can see these results' using errcode = '42501';
  end if;

  return query
  with first_try as (
    select distinct on (at.user_id, at.scenario_id)
      at.user_id, at.scenario_id, at.quality, at.answered_at
    from public.attempts at
    where at.assignment_id = p_assignment_id
    order by at.user_id, at.scenario_id, at.answered_at
  )
  select
    tm.user_id,
    p.display_name,
    count(f.scenario_id)::int,
    cardinality(v_asg.scenario_ids),
    (count(*) filter (where f.quality = 'best'))::int,
    (count(*) filter (where f.quality = 'ok'))::int,
    (count(*) filter (where f.quality = 'bad'))::int,
    (count(*) filter (where f.quality = 'timeout'))::int,
    (select max(at2.answered_at) from public.attempts at2
      where at2.assignment_id = p_assignment_id and at2.user_id = tm.user_id)
  from public.team_members tm
  join public.profiles p on p.id = tm.user_id
  left join first_try f on f.user_id = tm.user_id
  where tm.team_id = v_asg.team_id and tm.role = 'member'
  group by tm.user_id, p.display_name
  order by p.display_name;
end;
$$;

-- ------------------------------------------------------------
-- 4. Player function
-- ------------------------------------------------------------
-- Open assignments for every team the player is on, with their own progress.
create or replace function public.get_my_assignments()
returns table (
  id uuid,
  team_id uuid,
  team_name text,
  title text,
  mode text,
  scenario_ids text[],
  opponent text,
  tendencies text[],
  note text,
  due_at timestamptz,
  created_at timestamptz,
  answered_ids text[],
  best integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    a.id, a.team_id, t.name, a.title, a.mode, a.scenario_ids, a.opponent, a.tendencies, a.note,
    a.due_at, a.created_at,
    coalesce(
      (select array_agg(distinct at.scenario_id) from public.attempts at
        where at.assignment_id = a.id and at.user_id = (select auth.uid())),
      '{}'
    ),
    (select count(*)::int from (
      select distinct on (at.scenario_id) at.quality
      from public.attempts at
      where at.assignment_id = a.id and at.user_id = (select auth.uid())
      order by at.scenario_id, at.answered_at
    ) ft where ft.quality = 'best')
  from public.assignments a
  join public.teams t on t.id = a.team_id
  join public.team_members tm on tm.team_id = a.team_id and tm.user_id = (select auth.uid())
  where a.archived_at is null
  order by a.due_at nulls last, a.created_at desc;
$$;

revoke all on function public.create_assignment(uuid, text, text, text[], timestamptz, text, text[], text) from public, anon;
revoke all on function public.archive_assignment(uuid) from public, anon;
revoke all on function public.get_team_assignments(uuid) from public, anon;
revoke all on function public.get_assignment_results(uuid) from public, anon;
revoke all on function public.get_my_assignments() from public, anon;
grant execute on function public.create_assignment(uuid, text, text, text[], timestamptz, text, text[], text) to authenticated;
grant execute on function public.archive_assignment(uuid) to authenticated;
grant execute on function public.get_team_assignments(uuid) to authenticated;
grant execute on function public.get_assignment_results(uuid) to authenticated;
grant execute on function public.get_my_assignments() to authenticated;

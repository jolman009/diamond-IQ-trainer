-- Phase 0 (last item): players can no longer edit their own leaderboard numbers.
--
-- Before this, the app (and anyone holding a player's login) could write any
-- value straight into drill_sessions (total_attempts, total_correct,
-- scenarios_mastered, best_streak) and into scenario_progress counters, and the
-- leaderboard showed whatever was written.
--
-- Now, for requests from the app (role "authenticated"):
--   * drill_sessions totals are only ever set by the database itself, from
--     scenario_progress (trigger update_session_aggregates). Values the app
--     sends for them are ignored.
--   * best_streak can go down (reset) but never above the player's total
--     correct answers.
--   * scenario_progress counters can only grow, and only by a believable
--     amount: about one answer per 3 seconds since that row last changed,
--     at most 25 per save (25 for a brand-new row too, which also caps how much
--     guest progress can be imported at sign-in). A save that breaks this keeps
--     the old counters; the spaced-repetition fields still save.
--   * scenario_progress always points at the player's own session, so nobody
--     can add answers to someone else's totals.
-- Admin tools (SQL editor, service role) are not limited.
--
-- What this does NOT stop: a script that sends a stream of fake "correct"
-- answers at a human pace. Stopping that needs the server to check each answer
-- (Phase 2 attempts table).

-- ------------------------------------------------------------
-- drill_sessions guard
-- ------------------------------------------------------------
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

  -- A streak of correct answers can't be longer than the number of correct answers.
  new.best_streak := greatest(0, least(new.best_streak, old.total_correct));

  return new;
end;
$$;

revoke all on function private.guard_drill_session() from public, anon, authenticated;

drop trigger if exists guard_drill_session on public.drill_sessions;
create trigger guard_drill_session
  before insert or update on public.drill_sessions
  for each row execute function private.guard_drill_session();

-- ------------------------------------------------------------
-- scenario_progress guard
-- ------------------------------------------------------------
create or replace function private.guard_scenario_progress()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_session_id uuid;
  v_max_new int;
  v_added int;
begin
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

    if least(new.correct, new.incorrect, new.partial, new.timeouts) < 0
       or new.correct + new.incorrect + new.partial + new.timeouts > 25 then
      new.correct := 0;
      new.incorrect := 0;
      new.partial := 0;
      new.timeouts := 0;
    end if;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  if new.user_id is distinct from old.user_id or new.scenario_id is distinct from old.scenario_id then
    raise exception 'You cannot move progress to another account or scenario'
      using errcode = '42501';
  end if;

  -- About one answer per 3 seconds since this row last changed, at most 25 per save.
  v_max_new := least(25, 1 + floor(extract(epoch from (now() - old.updated_at)) / 3)::int);
  v_added := (new.correct - old.correct) + (new.incorrect - old.incorrect)
           + (new.partial - old.partial) + (new.timeouts - old.timeouts);

  if new.correct < old.correct
     or new.incorrect < old.incorrect
     or new.partial < old.partial
     or new.timeouts < old.timeouts
     or v_added > v_max_new then
    new.correct := old.correct;
    new.incorrect := old.incorrect;
    new.partial := old.partial;
    new.timeouts := old.timeouts;
  end if;

  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.guard_scenario_progress() from public, anon, authenticated;

drop trigger if exists guard_scenario_progress on public.scenario_progress;
create trigger guard_scenario_progress
  before insert or update on public.scenario_progress
  for each row execute function private.guard_scenario_progress();

-- Clean up numbers already in the table: recompute every player's totals from
-- their progress rows and cap streaks.
update public.drill_sessions ds
set total_attempts = coalesce(agg.attempts, 0),
    total_correct = coalesce(agg.correct, 0),
    scenarios_mastered = coalesce(agg.mastered, 0),
    best_streak = least(ds.best_streak, coalesce(agg.correct, 0))
from public.drill_sessions ds2
left join (
  select session_id,
         sum(correct + incorrect + partial + timeouts) as attempts,
         sum(correct) as correct,
         count(*) filter (
           where (correct::real / nullif(correct + incorrect + partial, 0)) >= 0.8
             and (correct + incorrect + partial) >= 3
         ) as mastered
  from public.scenario_progress
  group by session_id
) agg on agg.session_id = ds2.id
where ds.id = ds2.id;

refresh materialized view public.leaderboard_stats;
refresh materialized view public.team_leaderboard_stats;

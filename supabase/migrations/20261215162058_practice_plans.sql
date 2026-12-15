-- Phase 4: practice plans.
--
-- What changes:
--   * New table public.practice_plans: a coach's plan for one practice of one
--     team. The plan is an ordered list of blocks (warm-up, focus drills, a
--     live situational block, a whiteboard review). Each block is a small JSON
--     object written by the app; the drill library itself lives in the app
--     (src/data/practiceDrills.ts), so blocks refer to drills by id.
--     A plan can point at a follow-up quiz (an assignment) on the same
--     situations, so the coach can see a week later whether practice worked.
--     Nobody reads or writes the table directly; it goes through functions.
--   * Functions (team owners/admins and club admins only):
--       get_team_plan_inputs   what the plan suggestion is built from: the
--                              team's answers per scenario, newer answers
--                              counting more
--       save_practice_plan     create or update a plan
--       get_team_practice_plans, get_practice_plan, archive_practice_plan
--   Players don't see practice plans.

-- ------------------------------------------------------------
-- 1. Practice plans
-- ------------------------------------------------------------
create table if not exists public.practice_plans (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  practice_date date,
  duration_min integer not null check (duration_min between 15 and 240),
  -- The situations (scenario categories) the plan works on.
  focus text[] not null default '{}' check (cardinality(focus) <= 10),
  -- Ordered list of blocks: [{ "id", "kind", "title", "minutes", "drillId"?,
  -- "notes"?, "category"?, "scenarioIds"? }]. Checked by the app; the
  -- database only checks it is a list of objects of a sensible size.
  blocks jsonb not null default '[]'::jsonb,
  source text not null default 'custom' check (source in ('suggested', 'custom')),
  status text not null default 'draft' check (status in ('draft', 'final')),
  note text check (note is null or char_length(note) <= 2000),
  followup_assignment_id uuid references public.assignments(id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists practice_plans_team_idx
  on public.practice_plans (team_id, practice_date desc nulls last, created_at desc);

alter table public.practice_plans enable row level security;
revoke all on table public.practice_plans from public, anon, authenticated;
-- No policies: reads and writes go through the functions below.

-- ------------------------------------------------------------
-- 2. What a suggested plan is built from
-- ------------------------------------------------------------
-- One row per scenario the team's players answered in the last p_days.
-- Only players (team members with the member role) count, so coaches trying
-- the app don't skew it. "weight" sums each answer's weight, where an answer
-- counts half as much for every two weeks of age; "weighted_miss" is the same
-- sum for answers that weren't the best play (ok counts half, wrong or
-- timed out counts fully).
create or replace function public.get_team_plan_inputs(p_team_id uuid, p_days integer default 28)
returns table (
  scenario_id text,
  category text,
  field_position text,
  answers integer,
  best integer,
  ok integer,
  bad integer,
  timeouts integer,
  weight double precision,
  weighted_miss double precision,
  players integer,
  players_missed integer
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
  with recent as (
    select
      a.user_id,
      a.scenario_id,
      a.category,
      a.quality,
      power(0.5, extract(epoch from (now() - a.answered_at)) / (14 * 86400.0)) as w
    from public.attempts a
    join public.team_members tm
      on tm.user_id = a.user_id and tm.team_id = p_team_id and tm.role = 'member'
    where a.answered_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 28), 365)))
  )
  select
    r.scenario_id,
    min(r.category),
    min(k.position),
    count(*)::int,
    (count(*) filter (where r.quality = 'best'))::int,
    (count(*) filter (where r.quality = 'ok'))::int,
    (count(*) filter (where r.quality = 'bad'))::int,
    (count(*) filter (where r.quality = 'timeout'))::int,
    sum(r.w)::double precision,
    sum(r.w * case r.quality when 'best' then 0 when 'ok' then 0.5 else 1 end)::double precision,
    count(distinct r.user_id)::int,
    (count(distinct r.user_id) filter (where r.quality <> 'best'))::int
  from recent r
  left join private.scenario_keys k on k.scenario_id = r.scenario_id
  group by r.scenario_id
  order by r.scenario_id;
end;
$$;

-- ------------------------------------------------------------
-- 3. Save, list, read, remove
-- ------------------------------------------------------------
create or replace function private.check_plan_blocks(p_blocks jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_blocks is null then
    return '[]'::jsonb;
  end if;
  if jsonb_typeof(p_blocks) <> 'array' then
    raise exception 'Plan blocks must be a list' using errcode = '22023';
  end if;
  if jsonb_array_length(p_blocks) > 40 then
    raise exception 'At most 40 blocks in one plan' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_blocks) e(v) where jsonb_typeof(e.v) <> 'object') then
    raise exception 'Each plan block must be an object' using errcode = '22023';
  end if;
  if octet_length(p_blocks::text) > 60000 then
    raise exception 'This plan is too long to save' using errcode = '22023';
  end if;
  return p_blocks;
end;
$$;

-- Creates a plan when p_plan_id is null, otherwise updates that plan (its
-- team stays the same; p_team_id is ignored then). Returns the plan's id.
create or replace function public.save_practice_plan(
  p_team_id uuid,
  p_title text,
  p_duration_min integer,
  p_focus text[],
  p_blocks jsonb,
  p_plan_id uuid default null,
  p_practice_date date default null,
  p_source text default 'custom',
  p_status text default 'draft',
  p_note text default null,
  p_followup_assignment_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team_id uuid;
  v_id uuid;
  v_blocks jsonb;
begin
  if p_plan_id is not null then
    select pp.team_id into v_team_id
    from public.practice_plans pp
    where pp.id = p_plan_id and pp.archived_at is null;
    if v_team_id is null then
      raise exception 'That practice plan was not found' using errcode = 'P0002';
    end if;
  else
    v_team_id := p_team_id;
  end if;

  if v_team_id is null or not private.is_team_admin(v_team_id) then
    raise exception 'Only this team''s coaches can make practice plans' using errcode = '42501';
  end if;
  if coalesce(btrim(p_title), '') = '' then
    raise exception 'Give the practice plan a name' using errcode = '22023';
  end if;
  if p_duration_min is null or p_duration_min < 15 or p_duration_min > 240 then
    raise exception 'Practice length must be between 15 and 240 minutes' using errcode = '22023';
  end if;
  if p_followup_assignment_id is not null and not exists (
    select 1 from public.assignments a where a.id = p_followup_assignment_id and a.team_id = v_team_id
  ) then
    raise exception 'The follow-up quiz must belong to the same team' using errcode = '22023';
  end if;

  v_blocks := private.check_plan_blocks(p_blocks);

  if p_plan_id is null then
    insert into public.practice_plans
      (team_id, created_by, title, practice_date, duration_min, focus, blocks, source, status, note,
       followup_assignment_id)
    values (
      v_team_id,
      (select auth.uid()),
      btrim(p_title),
      p_practice_date,
      p_duration_min,
      coalesce(p_focus, '{}'),
      v_blocks,
      coalesce(p_source, 'custom'),
      coalesce(p_status, 'draft'),
      nullif(btrim(coalesce(p_note, '')), ''),
      p_followup_assignment_id
    )
    returning id into v_id;
  else
    update public.practice_plans set
      title = btrim(p_title),
      practice_date = p_practice_date,
      duration_min = p_duration_min,
      focus = coalesce(p_focus, '{}'),
      blocks = v_blocks,
      source = coalesce(p_source, source),
      status = coalesce(p_status, status),
      note = nullif(btrim(coalesce(p_note, '')), ''),
      followup_assignment_id = p_followup_assignment_id,
      updated_at = now()
    where id = p_plan_id
    returning id into v_id;
  end if;

  return v_id;
end;
$$;

create or replace function public.get_team_practice_plans(p_team_id uuid)
returns table (
  id uuid,
  title text,
  practice_date date,
  duration_min integer,
  focus text[],
  block_count integer,
  source text,
  status text,
  followup_assignment_id uuid,
  created_by_name text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_team_admin(p_team_id) then
    raise exception 'Only this team''s coaches can see its practice plans' using errcode = '42501';
  end if;

  return query
  select
    pp.id, pp.title, pp.practice_date, pp.duration_min, pp.focus,
    jsonb_array_length(pp.blocks)::int,
    pp.source, pp.status, pp.followup_assignment_id,
    p.display_name,
    pp.created_at, pp.updated_at
  from public.practice_plans pp
  left join public.profiles p on p.id = pp.created_by
  where pp.team_id = p_team_id and pp.archived_at is null
  order by pp.practice_date desc nulls last, pp.created_at desc;
end;
$$;

create or replace function public.get_practice_plan(p_plan_id uuid)
returns table (
  id uuid,
  team_id uuid,
  team_name text,
  title text,
  practice_date date,
  duration_min integer,
  focus text[],
  blocks jsonb,
  source text,
  status text,
  note text,
  followup_assignment_id uuid,
  created_by_name text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_team_id uuid;
begin
  select pp.team_id into v_team_id
  from public.practice_plans pp
  where pp.id = p_plan_id and pp.archived_at is null;
  if v_team_id is null or not private.is_team_admin(v_team_id) then
    raise exception 'Only this team''s coaches can see this practice plan' using errcode = '42501';
  end if;

  return query
  select
    pp.id, pp.team_id, t.name, pp.title, pp.practice_date, pp.duration_min, pp.focus, pp.blocks,
    pp.source, pp.status, pp.note, pp.followup_assignment_id, p.display_name,
    pp.created_at, pp.updated_at
  from public.practice_plans pp
  join public.teams t on t.id = pp.team_id
  left join public.profiles p on p.id = pp.created_by
  where pp.id = p_plan_id;
end;
$$;

-- Hides a plan from the list. It stays in the database.
create or replace function public.archive_practice_plan(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team_id uuid;
begin
  select pp.team_id into v_team_id from public.practice_plans pp where pp.id = p_plan_id;
  if v_team_id is null or not private.is_team_admin(v_team_id) then
    raise exception 'Only this team''s coaches can remove its practice plans' using errcode = '42501';
  end if;
  update public.practice_plans set archived_at = now() where id = p_plan_id and archived_at is null;
end;
$$;

revoke all on function private.check_plan_blocks(jsonb) from public, anon, authenticated;
revoke all on function public.get_team_plan_inputs(uuid, integer) from public, anon;
revoke all on function public.save_practice_plan(uuid, text, integer, text[], jsonb, uuid, date, text, text, text, uuid) from public, anon;
revoke all on function public.get_team_practice_plans(uuid) from public, anon;
revoke all on function public.get_practice_plan(uuid) from public, anon;
revoke all on function public.archive_practice_plan(uuid) from public, anon;
grant execute on function public.get_team_plan_inputs(uuid, integer) to authenticated;
grant execute on function public.save_practice_plan(uuid, text, integer, text[], jsonb, uuid, date, text, text, text, uuid) to authenticated;
grant execute on function public.get_team_practice_plans(uuid) to authenticated;
grant execute on function public.get_practice_plan(uuid) to authenticated;
grant execute on function public.archive_practice_plan(uuid) to authenticated;

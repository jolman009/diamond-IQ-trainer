-- Phase 5: parent view.
--
-- A parent account can follow one or more players (their kids), read-only:
-- recent answers per situation and their team assignments.
--
-- How a link is made: the PLAYER makes a short code (create_parent_code) and
-- gives it to their parent, who enters it (link_child). So no one can follow
-- a player without the player's say-so. Codes last 7 days and work once.
-- Either side can remove the link later (remove_parent_link).
--
-- Parents are not team members, so they never show up on rosters,
-- leaderboards or assignment results.
--
-- No direct table access: everything goes through the functions below.

-- ------------------------------------------------------------
-- 1. Parents may pick their role once at onboarding
-- ------------------------------------------------------------
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Requests from the app run as "authenticated" (or "anon").
  -- The dashboard SQL editor runs as "postgres" and the service-role key as
  -- "service_role"; those are trusted and may change anything.
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if new.id is distinct from old.id or new.email is distinct from old.email then
    raise exception 'You cannot change your account id or email here'
      using errcode = '42501';
  end if;

  if new.is_premium is distinct from old.is_premium then
    raise exception 'Premium status can only be changed by Diamond IQ'
      using errcode = '42501';
  end if;

  if new.role is distinct from old.role then
    -- Allowed once: picking player, coach or parent during onboarding.
    if old.role is null and new.role::text in ('player', 'coach', 'parent') then
      null;
    else
      raise exception 'Your role can only be changed by an administrator'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

-- ------------------------------------------------------------
-- 2. Tables
-- ------------------------------------------------------------
create table if not exists public.parent_links (
  parent_id uuid not null references public.profiles(id) on delete cascade,
  child_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, child_id),
  constraint parent_links_not_self check (parent_id <> child_id)
);
create index if not exists parent_links_child_idx on public.parent_links (child_id);

-- One live code per player; making a new one replaces the old one.
create table if not exists public.parent_link_codes (
  child_id uuid primary key references public.profiles(id) on delete cascade,
  code text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Wrong-code tries, to stop guessing.
create table if not exists public.parent_link_tries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  tried_at timestamptz not null default now()
);
create index if not exists parent_link_tries_user_idx on public.parent_link_tries (user_id, tried_at desc);

alter table public.parent_links enable row level security;
alter table public.parent_link_codes enable row level security;
alter table public.parent_link_tries enable row level security;
revoke all on table public.parent_links from public, anon, authenticated;
revoke all on table public.parent_link_codes from public, anon, authenticated;
revoke all on table public.parent_link_tries from public, anon, authenticated;

-- ------------------------------------------------------------
-- 3. Helpers
-- ------------------------------------------------------------
create or replace function private.is_parent_of(p_child_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.parent_links pl
    where pl.parent_id = (select auth.uid()) and pl.child_id = p_child_id
  );
$$;
revoke all on function private.is_parent_of(uuid) from public, anon;
grant execute on function private.is_parent_of(uuid) to authenticated;

-- ------------------------------------------------------------
-- 4. Player side: make a code, see and remove parents
-- ------------------------------------------------------------
create or replace function public.create_parent_code()
returns table (code text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_role text;
  v_code text;
begin
  if v_me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select p.role::text into v_role from public.profiles p where p.id = v_me;
  if v_role = 'parent' then
    raise exception 'Parent accounts can''t be followed' using errcode = '42501';
  end if;

  -- 8 letters/digits from a strong random source, without look-alikes (0/O, 1/I).
  loop
    v_code := upper(translate(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8), '01', '89'));
    exit when not exists (select 1 from public.parent_link_codes c where c.code = v_code);
  end loop;

  insert into public.parent_link_codes (child_id, code, expires_at)
  values (v_me, v_code, now() + interval '7 days')
  on conflict (child_id) do update
    set code = excluded.code, expires_at = excluded.expires_at, created_at = now();

  return query select v_code, now() + interval '7 days';
end;
$$;

create or replace function public.get_my_parents()
returns table (parent_id uuid, display_name text, linked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select pl.parent_id, p.display_name, pl.created_at
  from public.parent_links pl
  join public.profiles p on p.id = pl.parent_id
  where pl.child_id = (select auth.uid())
  order by pl.created_at;
$$;

-- Either the parent or the player can end a link.
create or replace function public.remove_parent_link(p_other_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  delete from public.parent_links pl
  where (pl.parent_id = v_me and pl.child_id = p_other_id)
     or (pl.child_id = v_me and pl.parent_id = p_other_id);
end;
$$;

-- ------------------------------------------------------------
-- 5. Parent side: link with a code, list and read players
-- ------------------------------------------------------------
-- Returns the player on success, or no rows when the code is wrong or expired.
create or replace function public.link_child(p_code text)
returns table (child_id uuid, display_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_role text;
  v_child uuid;
begin
  select p.role::text into v_role from public.profiles p where p.id = v_me;
  if v_role is distinct from 'parent' then
    raise exception 'Only parent accounts can follow a player' using errcode = '42501';
  end if;

  if (select count(*) from public.parent_link_tries t
      where t.user_id = v_me and t.tried_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many wrong codes. Try again in an hour.' using errcode = '54000';
  end if;

  select c.child_id into v_child
  from public.parent_link_codes c
  where c.code = upper(trim(p_code)) and c.expires_at > now();

  if v_child is null then
    -- Return no rows instead of raising, so this try is kept for the limit.
    -- The app reads "no rows" as a wrong or expired code.
    insert into public.parent_link_tries (user_id) values (v_me);
    return;
  end if;
  if v_child = v_me then
    raise exception 'You can''t follow yourself' using errcode = '22023';
  end if;
  if (select count(*) from public.parent_links pl where pl.parent_id = v_me) >= 8 then
    raise exception 'You can follow up to 8 players' using errcode = '54000';
  end if;

  insert into public.parent_links (parent_id, child_id) values (v_me, v_child)
  on conflict do nothing;
  -- Codes work once.
  delete from public.parent_link_codes c where c.child_id = v_child;

  return query select p.id, p.display_name from public.profiles p where p.id = v_child;
end;
$$;

create or replace function public.get_my_children()
returns table (
  child_id uuid,
  display_name text,
  linked_at timestamptz,
  last_answered_at timestamptz,
  answers_7d integer,
  best_7d integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    pl.child_id,
    p.display_name,
    pl.created_at,
    (select max(a.answered_at) from public.attempts a where a.user_id = pl.child_id),
    (select count(*)::int from public.attempts a
      where a.user_id = pl.child_id and a.answered_at > now() - interval '7 days'),
    (select count(*)::int from public.attempts a
      where a.user_id = pl.child_id and a.answered_at > now() - interval '7 days' and a.quality = 'best')
  from public.parent_links pl
  join public.profiles p on p.id = pl.child_id
  where pl.parent_id = (select auth.uid())
  order by p.display_name;
$$;

create or replace function public.get_child_category_stats(p_child_id uuid, p_days integer default 30)
returns table (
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
  if not private.is_parent_of(p_child_id) then
    raise exception 'You don''t follow this player' using errcode = '42501';
  end if;

  return query
  select
    a.category,
    count(*)::int,
    (count(*) filter (where a.quality = 'best'))::int,
    (count(*) filter (where a.quality = 'ok'))::int,
    (count(*) filter (where a.quality = 'bad'))::int,
    (count(*) filter (where a.quality = 'timeout'))::int
  from public.attempts a
  where a.user_id = p_child_id
    and a.answered_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
  group by a.category
  order by count(*) desc;
end;
$$;

create or replace function public.get_child_assignments(p_child_id uuid)
returns table (
  id uuid,
  team_name text,
  title text,
  mode text,
  due_at timestamptz,
  created_at timestamptz,
  scenario_ids text[],
  answered_ids text[],
  best integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_parent_of(p_child_id) then
    raise exception 'You don''t follow this player' using errcode = '42501';
  end if;

  return query
  select
    a.id, t.name, a.title, a.mode, a.due_at, a.created_at, a.scenario_ids,
    coalesce(
      (select array_agg(distinct at.scenario_id) from public.attempts at
        where at.assignment_id = a.id and at.user_id = p_child_id),
      '{}'
    ),
    (select count(*)::int from (
      select distinct on (at.scenario_id) at.quality
      from public.attempts at
      where at.assignment_id = a.id and at.user_id = p_child_id
      order by at.scenario_id, at.answered_at
    ) ft where ft.quality = 'best')
  from public.assignments a
  join public.teams t on t.id = a.team_id
  join public.team_members tm on tm.team_id = a.team_id and tm.user_id = p_child_id and tm.role = 'member'
  where a.archived_at is null
  order by a.due_at nulls last, a.created_at desc;
end;
$$;

-- ------------------------------------------------------------
-- 6. Grants
-- ------------------------------------------------------------
revoke all on function public.create_parent_code() from public, anon;
revoke all on function public.get_my_parents() from public, anon;
revoke all on function public.remove_parent_link(uuid) from public, anon;
revoke all on function public.link_child(text) from public, anon;
revoke all on function public.get_my_children() from public, anon;
revoke all on function public.get_child_category_stats(uuid, integer) from public, anon;
revoke all on function public.get_child_assignments(uuid) from public, anon;
grant execute on function public.create_parent_code() to authenticated;
grant execute on function public.get_my_parents() to authenticated;
grant execute on function public.remove_parent_link(uuid) to authenticated;
grant execute on function public.link_child(text) to authenticated;
grant execute on function public.get_my_children() to authenticated;
grant execute on function public.get_child_category_stats(uuid, integer) to authenticated;
grant execute on function public.get_child_assignments(uuid) to authenticated;

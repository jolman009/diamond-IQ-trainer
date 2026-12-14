-- Phase 0: security lock-down
--
-- What this migration fixes (plain English):
--   1. Users could give themselves premium or the admin role by editing their own
--      profile row. A trigger now blocks that. A brand-new user may still pick
--      "player" or "coach" once, during onboarding. Everything else about
--      is_premium / role / email can only be changed from the Supabase dashboard
--      (SQL editor) or a server using the service-role key.
--   2. The "view team members" rule looked up team_members from inside a rule on
--      team_members, which Postgres rejects as infinite recursion, so the Teams
--      page could not load members. Rules now call small helper functions that
--      live in a private schema the public API cannot reach.
--   3. Anyone (even signed-out visitors) could read every team, including join
--      codes, and could call every database function. Teams are now private to
--      their members; joining goes through join_team_by_code(). Functions are
--      locked to signed-in users (or nobody, for trigger-only functions), and
--      each one has a fixed search_path.
--   4. Teammates can now see each other's display names (via get_team_roster),
--      but only team owners/admins see emails.
--   5. generate_team_code() had an "ambiguous column" bug that made every team
--      insert fail. Fixed.

-- ============================================================
-- 0. Private schema for helper functions used inside RLS rules
-- ============================================================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_team_member(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_members
    where team_id = p_team_id and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_team_admin(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_members
    where team_id = p_team_id
      and user_id = (select auth.uid())
      and role in ('owner', 'admin')
  );
$$;

revoke all on function private.is_team_member(uuid) from public, anon;
revoke all on function private.is_team_admin(uuid) from public, anon;
grant execute on function private.is_team_member(uuid) to authenticated;
grant execute on function private.is_team_admin(uuid) to authenticated;

-- ============================================================
-- 1. Profiles: users cannot change their own is_premium / role / email
-- ============================================================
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
    -- Allowed once: picking player or coach during onboarding.
    if old.role is null and new.role in ('player', 'coach') then
      null;
    else
      raise exception 'Your role can only be changed by an administrator'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.guard_profile_update() from public, anon, authenticated;

drop trigger if exists guard_profile_update on public.profiles;
create trigger guard_profile_update
  before update on public.profiles
  for each row execute function private.guard_profile_update();

-- Recreate the profile rules scoped to signed-in users, with a WITH CHECK.
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- ============================================================
-- 2. Teams: members only (no more "anyone can view every team")
-- ============================================================
drop policy if exists "Anyone can view team by code" on public.teams;
drop policy if exists "Users can view teams they belong to" on public.teams;
create policy "Members can view their teams" on public.teams
  for select to authenticated
  using (private.is_team_member(id));

drop policy if exists "Premium users can create teams" on public.teams;
create policy "Premium users can create teams" on public.teams
  for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.is_premium = true
    )
  );

drop policy if exists "Owners can update their teams" on public.teams;
create policy "Owners can update their teams" on public.teams
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete their teams" on public.teams;
create policy "Owners can delete their teams" on public.teams
  for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- ============================================================
-- 3. Team members: no self-reference, owner row protected
-- ============================================================
drop policy if exists "Users can view team members" on public.team_members;
create policy "Members can view their team's members" on public.team_members
  for select to authenticated
  using (private.is_team_member(team_id));

-- Players join through join_team_by_code(); direct inserts are admin-only
-- (used when approving a join request).
drop policy if exists "Admins can add team members" on public.team_members;
create policy "Admins can add team members" on public.team_members
  for insert to authenticated
  with check (private.is_team_admin(team_id) and role <> 'owner');

drop policy if exists "Admins can update team members" on public.team_members;
create policy "Admins can update team members" on public.team_members
  for update to authenticated
  using (private.is_team_admin(team_id) and role <> 'owner')
  with check (private.is_team_admin(team_id) and role <> 'owner');

drop policy if exists "Admins can remove members or self-remove" on public.team_members;
create policy "Admins can remove members or self-remove" on public.team_members
  for delete to authenticated
  using (
    role <> 'owner'
    and ((select auth.uid()) = user_id or private.is_team_admin(team_id))
  );

-- ============================================================
-- 4. Join requests
-- ============================================================
drop policy if exists "Users can view own join requests" on public.team_join_requests;
create policy "Users can view own join requests" on public.team_join_requests
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Admins can view team join requests" on public.team_join_requests;
create policy "Admins can view team join requests" on public.team_join_requests
  for select to authenticated
  using (private.is_team_admin(team_id));

-- Requests are created by join_team_by_code() only.
drop policy if exists "Users can create join requests" on public.team_join_requests;

drop policy if exists "Admins can update join requests" on public.team_join_requests;
create policy "Admins can update join requests" on public.team_join_requests
  for update to authenticated
  using (private.is_team_admin(team_id))
  with check (private.is_team_admin(team_id));

-- ============================================================
-- 5. Fix and harden existing functions
-- ============================================================

-- 5a. generate_team_code: fix "column reference code is ambiguous"
create or replace function public.generate_team_code()
returns text
language plpgsql
set search_path = ''
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- no I, O, 0, 1
  v_code text;
  i integer;
begin
  loop
    v_code := '';
    for i in 1..8 loop
      v_code := v_code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from public.teams t where t.code = v_code);
  end loop;
  return v_code;
end;
$$;

-- 5b. Fixed search_path on the remaining functions
alter function public.handle_new_user() set search_path = '';
alter function public.update_session_aggregates() set search_path = '';
alter function public.add_owner_as_member() set search_path = '';
alter function public.set_team_code() set search_path = '';
alter function public.refresh_leaderboard() set search_path = '';
alter function public.refresh_team_leaderboard() set search_path = '';

-- 5c. Trigger-only functions: nobody needs to call these directly
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.update_session_aggregates() from public, anon, authenticated;
revoke all on function public.add_owner_as_member() from public, anon, authenticated;
revoke all on function public.set_team_code() from public, anon, authenticated;
-- generate_team_code runs inside the team-insert trigger as the signed-in user,
-- so signed-in users keep EXECUTE on it (it only returns a random code).
revoke all on function public.generate_team_code() from public, anon;
grant execute on function public.generate_team_code() to authenticated;

-- 5d. Leaderboard refresh: signed-in users only
revoke all on function public.refresh_leaderboard() from public, anon;
revoke all on function public.refresh_team_leaderboard() from public, anon;
grant execute on function public.refresh_leaderboard() to authenticated;
grant execute on function public.refresh_team_leaderboard() to authenticated;

-- 5e. Functions that took a user id as a parameter let anyone read anyone's
--     data. Replace them with versions that use the caller's own id.
drop function if exists public.get_user_teams(uuid);
drop function if exists public.get_coached_players(uuid);
drop function if exists public.is_profile_complete(uuid);
drop function if exists public.is_team_member(uuid, uuid);

create or replace function public.get_my_teams()
returns table (
  team_id uuid,
  team_name text,
  team_code text,
  user_role public.team_role,
  member_count bigint,
  owner_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.name,
    t.code,
    tm.role,
    (select count(*) from public.team_members m where m.team_id = t.id),
    p.display_name
  from public.teams t
  join public.team_members tm on tm.team_id = t.id
  join public.profiles p on p.id = t.owner_id
  where tm.user_id = (select auth.uid())
  order by tm.joined_at desc;
$$;

create or replace function public.get_my_players()
returns table (
  player_id uuid,
  display_name text,
  team_name text,
  accuracy_pct numeric,
  total_attempts integer,
  scenarios_mastered integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct
    tm.user_id,
    p.display_name,
    t.name,
    case when ds.total_attempts > 0
      then round((ds.total_correct::numeric / ds.total_attempts) * 100, 1)
      else 0
    end,
    ds.total_attempts,
    ds.scenarios_mastered
  from public.team_members tm
  join public.teams t on t.id = tm.team_id
  join public.profiles p on p.id = tm.user_id
  left join public.drill_sessions ds on ds.user_id = tm.user_id
  where tm.user_id <> (select auth.uid())
    and exists (
      select 1 from public.team_members c
      where c.team_id = tm.team_id
        and c.user_id = (select auth.uid())
        and c.role in ('owner', 'admin')
    )
  order by p.display_name;
$$;

-- ============================================================
-- 6. New functions: join by code, roster with names, team leaderboard
-- ============================================================
create or replace function public.join_team_by_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_team public.teams%rowtype;
  v_count integer;
  v_status text;
begin
  if v_uid is null then
    raise exception 'You must be signed in to join a team' using errcode = '42501';
  end if;

  select * into v_team from public.teams where code = upper(trim(p_code));
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if exists (select 1 from public.team_members where team_id = v_team.id and user_id = v_uid) then
    return jsonb_build_object('status', 'already_member', 'team_id', v_team.id, 'team_name', v_team.name);
  end if;

  select count(*) into v_count from public.team_members where team_id = v_team.id;
  if v_count >= v_team.max_members then
    return jsonb_build_object('status', 'team_full', 'team_name', v_team.name);
  end if;

  if v_team.require_approval then
    select status into v_status from public.team_join_requests
      where team_id = v_team.id and user_id = v_uid;
    if v_status = 'pending' then
      return jsonb_build_object('status', 'already_requested', 'team_name', v_team.name);
    elsif v_status = 'rejected' then
      return jsonb_build_object('status', 'rejected', 'team_name', v_team.name);
    elsif v_status = 'approved' then
      -- Approved before but no longer a member (left or removed): ask again.
      update public.team_join_requests
        set status = 'pending', requested_at = now(), responded_at = null
        where team_id = v_team.id and user_id = v_uid;
    else
      insert into public.team_join_requests (team_id, user_id) values (v_team.id, v_uid);
    end if;
    return jsonb_build_object('status', 'requested', 'team_id', v_team.id, 'team_name', v_team.name);
  end if;

  insert into public.team_members (team_id, user_id, role) values (v_team.id, v_uid, 'member');
  return jsonb_build_object('status', 'joined', 'team_id', v_team.id, 'team_name', v_team.name);
end;
$$;

-- Members see teammates' display names; only owners/admins see emails.
create or replace function public.get_team_roster(p_team_id uuid)
returns table (
  id uuid,
  team_id uuid,
  user_id uuid,
  role public.team_role,
  joined_at timestamptz,
  display_name text,
  email text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    tm.id,
    tm.team_id,
    tm.user_id,
    tm.role,
    tm.joined_at,
    p.display_name,
    case when private.is_team_admin(p_team_id) then p.email end
  from public.team_members tm
  join public.profiles p on p.id = tm.user_id
  where tm.team_id = p_team_id
    and private.is_team_member(p_team_id)
  order by tm.joined_at;
$$;

-- Pending join requests with the requester's name (owners/admins only).
create or replace function public.get_team_join_requests(p_team_id uuid)
returns table (
  id uuid,
  team_id uuid,
  user_id uuid,
  status text,
  requested_at timestamptz,
  responded_at timestamptz,
  display_name text,
  email text
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.team_id, r.user_id, r.status, r.requested_at, r.responded_at,
         p.display_name, p.email
  from public.team_join_requests r
  join public.profiles p on p.id = r.user_id
  where r.team_id = p_team_id
    and r.status = 'pending'
    and private.is_team_admin(p_team_id)
  order by r.requested_at;
$$;

-- Team leaderboard: only for members of that team.
create or replace function public.get_team_leaderboard(p_team_id uuid)
returns setof public.team_leaderboard_stats
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.team_leaderboard_stats s
  where s.team_id = p_team_id
    and private.is_team_member(p_team_id)
  order by s.accuracy_pct desc, s.best_streak desc
  limit 50;
$$;

revoke all on function public.get_my_teams() from public, anon;
revoke all on function public.get_my_players() from public, anon;
revoke all on function public.join_team_by_code(text) from public, anon;
revoke all on function public.get_team_roster(uuid) from public, anon;
revoke all on function public.get_team_join_requests(uuid) from public, anon;
revoke all on function public.get_team_leaderboard(uuid) from public, anon;
grant execute on function public.get_my_teams() to authenticated;
grant execute on function public.get_my_players() to authenticated;
grant execute on function public.join_team_by_code(text) to authenticated;
grant execute on function public.get_team_roster(uuid) to authenticated;
grant execute on function public.get_team_join_requests(uuid) to authenticated;
grant execute on function public.get_team_leaderboard(uuid) to authenticated;

-- ============================================================
-- 7. Leaderboard views (materialized views have no row rules)
-- ============================================================
-- Global leaderboard: signed-in users only.
revoke all on public.leaderboard_stats from anon;
-- Team leaderboard: only through get_team_leaderboard().
revoke all on public.team_leaderboard_stats from anon, authenticated;

-- ============================================================
-- 8. Signed-out visitors don't need any table access
-- ============================================================
revoke all on public.profiles, public.drill_sessions, public.scenario_progress,
  public.teams, public.team_members, public.team_join_requests
  from anon;

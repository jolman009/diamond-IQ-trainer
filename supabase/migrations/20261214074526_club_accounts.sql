-- Phase 1: club accounts and invites.
--
-- A club (organization) holds several teams (Varsity, JV, 12U ...).
--   organizations         the club
--   organization_members  who belongs to the club: admin, coach or player
--   teams.organization_id which club a team belongs to (null = a coach's own team)
--   invites               invite links (anyone with the link) or email invites
--                         (only that email address can accept, once)
--
-- Club admins can see and manage every team in their club: the team helper
-- functions below now count them as team admins.
-- All writes go through the functions in this file; the tables have no write rules.

-- ============================================================
-- 1. Tables
-- ============================================================
create type public.club_role as enum ('admin', 'coach', 'player');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 80),
  sport text not null default 'baseball' check (sport in ('baseball', 'softball', 'both')),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.club_role not null default 'player',
  joined_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members(user_id);

alter table public.teams
  add column organization_id uuid references public.organizations(id) on delete cascade,
  add column season text,
  add column level text;
create index teams_organization_idx on public.teams(organization_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  team_id uuid references public.teams(id) on delete cascade,
  role public.club_role not null check (role in ('coach', 'player')),
  email text check (email is null or email = lower(trim(email))),
  token text not null unique,
  invited_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  revoked_at timestamptz,
  accepted_at timestamptz,
  accepted_by uuid references public.profiles(id) on delete set null,
  use_count integer not null default 0
);
create index invites_organization_idx on public.invites(organization_id);

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.invites enable row level security;

revoke all on public.organizations, public.organization_members, public.invites from anon;
revoke insert, update, delete on public.organizations, public.organization_members, public.invites
  from authenticated;
revoke all on public.invites from authenticated;

-- ============================================================
-- 2. Helpers (private schema, not callable through the API)
-- ============================================================
create or replace function private.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = p_org_id and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_org_admin(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = p_org_id
      and user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- Club admins count as members and admins of every team in their club.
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
  ) or exists (
    select 1 from public.teams t
    join public.organization_members om on om.organization_id = t.organization_id
    where t.id = p_team_id and om.user_id = (select auth.uid()) and om.role = 'admin'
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
  ) or exists (
    select 1 from public.teams t
    join public.organization_members om on om.organization_id = t.organization_id
    where t.id = p_team_id and om.user_id = (select auth.uid()) and om.role = 'admin'
  );
$$;

revoke all on function private.is_org_member(uuid) from public, anon;
revoke all on function private.is_org_admin(uuid) from public, anon;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.is_org_admin(uuid) to authenticated;

-- ============================================================
-- 3. Read rules
-- ============================================================
create policy "Club members can view their club" on public.organizations
  for select to authenticated
  using (private.is_org_member(id));

create policy "Club members can view club membership" on public.organization_members
  for select to authenticated
  using (private.is_org_member(organization_id));

-- ============================================================
-- 4. Clubs and club teams
-- ============================================================
create or replace function public.create_club(p_name text, p_sport text default 'baseball')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_org uuid;
begin
  if v_uid is null then
    raise exception 'You must be signed in' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = v_uid and (is_premium = true or role = 'admin')
  ) then
    raise exception 'Creating a club needs a premium account' using errcode = '42501';
  end if;

  insert into public.organizations (name, sport, owner_id)
  values (trim(p_name), coalesce(p_sport, 'baseball'), v_uid)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org, v_uid, 'admin');

  return v_org;
end;
$$;

create or replace function public.create_club_team(
  p_org_id uuid,
  p_name text,
  p_season text default null,
  p_level text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team uuid;
begin
  if not private.is_org_admin(p_org_id) then
    raise exception 'Only club admins can add teams' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Team name is too short' using errcode = '22023';
  end if;

  -- The code is filled in by the set_team_code trigger; the creator becomes
  -- the team owner (add_owner_as_member trigger).
  insert into public.teams (name, code, owner_id, organization_id, season, level)
  values (trim(p_name), '', (select auth.uid()), p_org_id,
          nullif(trim(p_season), ''), nullif(trim(p_level), ''))
  returning id into v_team;

  return v_team;
end;
$$;

create or replace function public.get_my_clubs()
returns table (
  club_id uuid,
  club_name text,
  sport text,
  my_role public.club_role,
  team_count bigint,
  member_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    o.id,
    o.name,
    o.sport,
    om.role,
    (select count(*) from public.teams t where t.organization_id = o.id),
    (select count(*) from public.organization_members m where m.organization_id = o.id)
  from public.organizations o
  join public.organization_members om on om.organization_id = o.id
  where om.user_id = (select auth.uid())
  order by o.created_at;
$$;

-- Admins see every team in the club; coaches and players see the club's teams they are on.
create or replace function public.get_club_teams(p_org_id uuid)
returns table (
  team_id uuid,
  team_name text,
  team_code text,
  season text,
  level text,
  coach_names text,
  player_count bigint,
  my_team_role public.team_role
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
    t.season,
    t.level,
    (select string_agg(p.display_name, ', ' order by tm.joined_at)
       from public.team_members tm join public.profiles p on p.id = tm.user_id
       where tm.team_id = t.id and tm.role in ('owner', 'admin')),
    (select count(*) from public.team_members tm
       where tm.team_id = t.id and tm.role = 'member'),
    (select tm.role from public.team_members tm
       where tm.team_id = t.id and tm.user_id = (select auth.uid()))
  from public.teams t
  where t.organization_id = p_org_id
    and private.is_org_member(p_org_id)
    and (private.is_org_admin(p_org_id) or exists (
      select 1 from public.team_members tm
      where tm.team_id = t.id and tm.user_id = (select auth.uid())
    ))
  order by t.created_at;
$$;

-- Club admins only: everyone in the club, their club role and teams.
create or replace function public.get_club_members(p_org_id uuid)
returns table (
  user_id uuid,
  display_name text,
  email text,
  role public.club_role,
  joined_at timestamptz,
  team_names text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    om.user_id,
    p.display_name,
    p.email,
    om.role,
    om.joined_at,
    (select string_agg(t.name, ', ' order by t.name)
       from public.team_members tm join public.teams t on t.id = tm.team_id
       where tm.user_id = om.user_id and t.organization_id = p_org_id)
  from public.organization_members om
  join public.profiles p on p.id = om.user_id
  where om.organization_id = p_org_id
    and private.is_org_admin(p_org_id)
  order by om.role, p.display_name;
$$;

create or replace function public.set_club_member_role(p_org_id uuid, p_user_id uuid, p_role public.club_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_org_admin(p_org_id) then
    raise exception 'Only club admins can change roles' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'You cannot change your own club role' using errcode = '42501';
  end if;
  update public.organization_members set role = p_role
  where organization_id = p_org_id and user_id = p_user_id;
  if not found then
    raise exception 'That person is not in this club' using errcode = '22023';
  end if;
end;
$$;

-- Removes someone from the club and from all of the club's teams.
create or replace function public.remove_club_member(p_org_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_org_admin(p_org_id) then
    raise exception 'Only club admins can remove people' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'You cannot remove yourself from your club' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.teams where organization_id = p_org_id and owner_id = p_user_id
  ) then
    raise exception 'This person owns a team in the club; delete or hand over that team first'
      using errcode = '22023';
  end if;

  delete from public.team_members tm
  using public.teams t
  where t.id = tm.team_id and t.organization_id = p_org_id and tm.user_id = p_user_id;

  delete from public.organization_members
  where organization_id = p_org_id and user_id = p_user_id;
end;
$$;

-- ============================================================
-- 5. Invites
-- ============================================================
-- Club admins can invite coaches or players to the club or any club team.
-- Team coaches can invite players to their own team.
-- p_email null = a link anyone can use until it expires or is revoked.
create or replace function public.create_invite(
  p_org_id uuid,
  p_team_id uuid,
  p_role public.club_role,
  p_email text default null
)
returns table (invite_id uuid, token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if p_role not in ('coach', 'player') then
    raise exception 'Invites are for coaches or players' using errcode = '22023';
  end if;
  if p_team_id is not null and not exists (
    select 1 from public.teams where id = p_team_id and organization_id = p_org_id
  ) then
    raise exception 'That team is not in this club' using errcode = '22023';
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'That email address does not look right' using errcode = '22023';
  end if;

  if not (
    private.is_org_admin(p_org_id)
    or (p_role = 'player' and p_team_id is not null and exists (
      select 1 from public.team_members
      where team_id = p_team_id and user_id = v_uid and role in ('owner', 'admin')
    ))
  ) then
    raise exception 'You cannot send this invite' using errcode = '42501';
  end if;

  return query
  insert into public.invites (organization_id, team_id, role, email, token, invited_by)
  values (p_org_id, p_team_id, p_role, v_email, v_token, v_uid)
  returning invites.id, invites.token, invites.expires_at;
end;
$$;

-- Open invites the caller can manage (club admins: all; coaches: the ones they sent).
create or replace function public.list_club_invites(p_org_id uuid)
returns table (
  invite_id uuid,
  team_id uuid,
  team_name text,
  role public.club_role,
  email text,
  token text,
  created_at timestamptz,
  expires_at timestamptz,
  use_count integer,
  invited_by_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.team_id, t.name, i.role, i.email, i.token, i.created_at, i.expires_at,
         i.use_count, p.display_name
  from public.invites i
  left join public.teams t on t.id = i.team_id
  join public.profiles p on p.id = i.invited_by
  where i.organization_id = p_org_id
    and i.revoked_at is null
    and i.expires_at > now()
    and i.accepted_at is null
    and (private.is_org_admin(p_org_id) or i.invited_by = (select auth.uid()))
  order by i.created_at desc;
$$;

create or replace function public.revoke_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.invites i set revoked_at = now()
  where i.id = p_invite_id
    and i.revoked_at is null
    and (private.is_org_admin(i.organization_id) or i.invited_by = (select auth.uid()));
  if not found then
    raise exception 'Invite not found' using errcode = '22023';
  end if;
end;
$$;

-- What an invite is for, before accepting it.
create or replace function public.get_invite(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_inv public.invites%rowtype;
  v_status text;
begin
  select * into v_inv from public.invites where token = trim(p_token);
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  v_status := case
    when v_inv.revoked_at is not null then 'revoked'
    when v_inv.accepted_at is not null then 'used'
    when v_inv.expires_at <= now() then 'expired'
    else 'valid'
  end;

  return jsonb_build_object(
    'status', v_status,
    'club_name', (select name from public.organizations where id = v_inv.organization_id),
    'team_name', (select name from public.teams where id = v_inv.team_id),
    'role', v_inv.role,
    'for_email', v_inv.email is not null,
    'invited_by', (select display_name from public.profiles where id = v_inv.invited_by)
  );
end;
$$;

create or replace function public.accept_invite(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.invites%rowtype;
  v_team public.teams%rowtype;
  v_email text;
  v_profile_role public.user_role;
  v_count integer;
  v_club_name text;
begin
  if v_uid is null then
    raise exception 'You must be signed in' using errcode = '42501';
  end if;

  select * into v_inv from public.invites where token = trim(p_token) for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_inv.revoked_at is not null then
    return jsonb_build_object('status', 'revoked');
  end if;
  if v_inv.accepted_at is not null then
    return jsonb_build_object('status', 'used');
  end if;
  if v_inv.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  select lower(email), role into v_email, v_profile_role from public.profiles where id = v_uid;
  if v_inv.email is not null and v_inv.email is distinct from v_email then
    return jsonb_build_object('status', 'wrong_email');
  end if;

  select name into v_club_name from public.organizations where id = v_inv.organization_id;

  -- Already in (e.g. clicked a shared link twice): nothing to do.
  if v_inv.role = 'player'
     and exists (select 1 from public.organization_members
                 where organization_id = v_inv.organization_id and user_id = v_uid)
     and (v_inv.team_id is null or exists (select 1 from public.team_members
                 where team_id = v_inv.team_id and user_id = v_uid)) then
    return jsonb_build_object(
      'status', 'already_member',
      'club_id', v_inv.organization_id,
      'club_name', v_club_name,
      'team_id', v_inv.team_id,
      'team_name', (select name from public.teams where id = v_inv.team_id)
    );
  end if;

  if v_inv.team_id is not null then
    select * into v_team from public.teams where id = v_inv.team_id;
    if not exists (select 1 from public.team_members where team_id = v_team.id and user_id = v_uid) then
      select count(*) into v_count from public.team_members where team_id = v_team.id;
      if v_count >= v_team.max_members then
        return jsonb_build_object('status', 'team_full', 'team_name', v_team.name);
      end if;
    end if;
  end if;

  -- Club membership: never lower an existing role.
  insert into public.organization_members (organization_id, user_id, role)
  values (v_inv.organization_id, v_uid, v_inv.role)
  on conflict (organization_id, user_id) do update
    set role = case
      when public.organization_members.role = 'admin' then 'admin'::public.club_role
      when excluded.role = 'coach' then 'coach'::public.club_role
      else public.organization_members.role
    end;

  if v_inv.team_id is not null then
    insert into public.team_members (team_id, user_id, role)
    values (v_inv.team_id, v_uid,
            case when v_inv.role = 'coach' then 'admin'::public.team_role else 'member'::public.team_role end)
    on conflict (team_id, user_id) do update
      set role = case
        when public.team_members.role = 'member' and excluded.role = 'admin' then 'admin'::public.team_role
        else public.team_members.role
      end;
  end if;

  -- The home page follows the profile role: a coach invite makes a player a coach.
  if v_inv.role = 'coach' and (v_profile_role is null or v_profile_role = 'player') then
    update public.profiles set role = 'coach' where id = v_uid;
  elsif v_profile_role is null then
    update public.profiles set role = 'player' where id = v_uid;
  end if;

  if v_inv.email is not null then
    update public.invites set accepted_at = now(), accepted_by = v_uid, use_count = use_count + 1
    where id = v_inv.id;
  else
    update public.invites set use_count = use_count + 1 where id = v_inv.id;
  end if;

  return jsonb_build_object(
    'status', 'joined',
    'club_id', v_inv.organization_id,
    'club_name', v_club_name,
    'team_id', v_inv.team_id,
    'team_name', v_team.name,
    'role', v_inv.role
  );
end;
$$;

-- ============================================================
-- 6. Function access
-- ============================================================
revoke all on function public.create_club(text, text) from public, anon;
revoke all on function public.create_club_team(uuid, text, text, text) from public, anon;
revoke all on function public.get_my_clubs() from public, anon;
revoke all on function public.get_club_teams(uuid) from public, anon;
revoke all on function public.get_club_members(uuid) from public, anon;
revoke all on function public.set_club_member_role(uuid, uuid, public.club_role) from public, anon;
revoke all on function public.remove_club_member(uuid, uuid) from public, anon;
revoke all on function public.create_invite(uuid, uuid, public.club_role, text) from public, anon;
revoke all on function public.list_club_invites(uuid) from public, anon;
revoke all on function public.revoke_invite(uuid) from public, anon;
revoke all on function public.get_invite(text) from public, anon;
revoke all on function public.accept_invite(text) from public, anon;

grant execute on function public.create_club(text, text) to authenticated;
grant execute on function public.create_club_team(uuid, text, text, text) to authenticated;
grant execute on function public.get_my_clubs() to authenticated;
grant execute on function public.get_club_teams(uuid) to authenticated;
grant execute on function public.get_club_members(uuid) to authenticated;
grant execute on function public.set_club_member_role(uuid, uuid, public.club_role) to authenticated;
grant execute on function public.remove_club_member(uuid, uuid) to authenticated;
grant execute on function public.create_invite(uuid, uuid, public.club_role, text) to authenticated;
grant execute on function public.list_club_invites(uuid) to authenticated;
grant execute on function public.revoke_invite(uuid) to authenticated;
grant execute on function public.get_invite(text) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;

-- Admin tools
--
-- Lets a user whose profile role is 'admin' see every user and team, and
-- change other users' role and premium status from the app's Admin page.
-- Every function checks the caller is an admin on the server, so a player or
-- coach calling them directly gets "Admins only".
-- These run as the database owner, so the profile guard trigger (which blocks
-- users from changing their own role/premium) lets the change through.

create or replace function private.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function private.is_app_admin() from public, anon;
grant execute on function private.is_app_admin() to authenticated;

-- All users, newest first
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  display_name text,
  role public.user_role,
  is_premium boolean,
  onboarding_completed boolean,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_app_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  return query
    select p.id, p.email, p.display_name, p.role, p.is_premium,
           p.onboarding_completed, p.created_at
    from public.profiles p
    order by p.created_at desc;
end;
$$;

-- All teams with owner and member count
create or replace function public.admin_list_teams()
returns table (
  id uuid,
  name text,
  code text,
  owner_id uuid,
  owner_name text,
  member_count bigint,
  require_approval boolean,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_app_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  return query
    select t.id, t.name, t.code, t.owner_id, p.display_name,
           (select count(*) from public.team_members m where m.team_id = t.id),
           t.require_approval, t.created_at
    from public.teams t
    join public.profiles p on p.id = t.owner_id
    order by t.created_at desc;
end;
$$;

-- Change a user's role
create or replace function public.admin_set_user_role(p_user_id uuid, p_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_app_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  if p_user_id = (select auth.uid()) and p_role is distinct from 'admin' then
    raise exception 'You cannot remove your own admin role' using errcode = '42501';
  end if;

  update public.profiles
    set role = p_role, updated_at = now()
    where id = p_user_id;

  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
end;
$$;

-- Turn premium on or off for a user
create or replace function public.admin_set_user_premium(p_user_id uuid, p_is_premium boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_app_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  update public.profiles
    set is_premium = p_is_premium, updated_at = now()
    where id = p_user_id;

  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_list_teams() from public, anon;
revoke all on function public.admin_set_user_role(uuid, public.user_role) from public, anon;
revoke all on function public.admin_set_user_premium(uuid, boolean) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_list_teams() to authenticated;
grant execute on function public.admin_set_user_role(uuid, public.user_role) to authenticated;
grant execute on function public.admin_set_user_premium(uuid, boolean) to authenticated;

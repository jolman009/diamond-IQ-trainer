-- Phase 5: billing (Stripe).
--
-- Two plans:
--   * Coach plan: one coach. Lets them create teams and use coach tools
--     (assignments, practice plans) on teams they own.
--   * Club plan:  one club. Covers every team in the club, whoever coaches it.
-- Players never pay: solo drills, progress and the leaderboard stay free.
--
-- Stripe is the source of truth. The stripe-webhook Edge Function copies
-- each subscription into public.subscriptions using the service-role key.
-- The app can only read its own billing through get_my_billing().
--
-- The old is_premium flag still counts as a plan, so accounts an admin has
-- turned on by hand (and everyone who had it before billing) keep working.

-- ------------------------------------------------------------
-- 1. Tables (written only by the webhook / checkout functions)
-- ------------------------------------------------------------
create table if not exists public.billing_customers (
  -- 'user:<uuid>' for a coach plan, 'org:<uuid>' for a club plan
  owner_key text primary key check (owner_key ~ '^(user|org):[0-9a-f-]{36}$'),
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  stripe_subscription_id text primary key,
  stripe_customer_id text not null,
  plan text not null check (plan in ('coach', 'club')),
  -- Coach plan: the coach. Club plan: who bought it.
  user_id uuid references public.profiles(id) on delete set null,
  -- Club plan only.
  organization_id uuid references public.organizations(id) on delete set null,
  -- Stripe's status: active, trialing, past_due, canceled, unpaid, incomplete, ...
  status text not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint subscriptions_owner check (
    (plan = 'coach' and user_id is not null) or (plan = 'club' and organization_id is not null)
  )
);
create index if not exists subscriptions_user_idx on public.subscriptions (user_id);
create index if not exists subscriptions_org_idx on public.subscriptions (organization_id);

alter table public.billing_customers enable row level security;
alter table public.subscriptions enable row level security;
revoke all on table public.billing_customers from public, anon, authenticated;
revoke all on table public.subscriptions from public, anon, authenticated;

-- ------------------------------------------------------------
-- 2. Who has a plan
-- ------------------------------------------------------------
-- past_due keeps access while Stripe retries the card.
create or replace function private.plan_status_ok(p_status text)
returns boolean
language sql
immutable
set search_path = ''
as $$ select p_status in ('active', 'trialing', 'past_due') $$;

create or replace function private.user_has_coach_plan(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user_id and (p.is_premium = true or p.role = 'admin')
  ) or exists (
    select 1 from public.subscriptions s
    where s.plan = 'coach' and s.user_id = p_user_id and private.plan_status_ok(s.status)
  );
$$;

create or replace function private.club_has_plan(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.plan = 'club' and s.organization_id = p_org_id and private.plan_status_ok(s.status)
  ) or exists (
    -- Clubs whose owner has a coach plan (or premium) keep working.
    select 1 from public.organizations o
    where o.id = p_org_id and private.user_has_coach_plan(o.owner_id)
  );
$$;

create or replace function private.team_has_plan(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.teams t
    where t.id = p_team_id
      and (
        private.user_has_coach_plan(t.owner_id)
        or (t.organization_id is not null and private.club_has_plan(t.organization_id))
      )
  );
$$;

revoke all on function private.plan_status_ok(text) from public, anon;
revoke all on function private.user_has_coach_plan(uuid) from public, anon;
revoke all on function private.club_has_plan(uuid) from public, anon;
revoke all on function private.team_has_plan(uuid) from public, anon;
grant execute on function private.plan_status_ok(text) to authenticated;
grant execute on function private.user_has_coach_plan(uuid) to authenticated;
grant execute on function private.club_has_plan(uuid) to authenticated;
grant execute on function private.team_has_plan(uuid) to authenticated;

-- ------------------------------------------------------------
-- 3. Use the plan checks where premium was checked
-- ------------------------------------------------------------
-- Creating a team on your own needs a coach plan.
drop policy if exists "Premium users can create teams" on public.teams;
drop policy if exists "Coaches with a plan can create teams" on public.teams;
create policy "Coaches with a plan can create teams" on public.teams
  for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and private.user_has_coach_plan((select auth.uid()))
  );

-- Any coach can start a club (so they can then buy a club plan for it).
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
    where id = v_uid and (role in ('coach', 'admin') or is_premium = true)
  ) then
    raise exception 'Only coaches can start a club' using errcode = '42501';
  end if;

  insert into public.organizations (name, sport, owner_id)
  values (trim(p_name), coalesce(p_sport, 'baseball'), v_uid)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org, v_uid, 'admin');

  return v_org;
end;
$$;

-- Adding teams to a club needs a plan for the club.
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
  if not private.club_has_plan(p_org_id) then
    raise exception 'This club needs a plan before it can add teams. Open Billing to pick one.'
      using errcode = '42501';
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

-- New assignments and practice plans need a plan on the team. Checked in a
-- trigger so the existing functions don't have to change. Inserts with no
-- signed-in user (dashboard SQL editor) are not checked.
create or replace function private.require_team_plan()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.team_has_plan(new.team_id) then
    raise exception 'This team needs a coach or club plan for this. Open Billing to pick one.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.require_team_plan() from public, anon, authenticated;

drop trigger if exists require_team_plan on public.assignments;
create trigger require_team_plan
  before insert on public.assignments
  for each row execute function private.require_team_plan();

drop trigger if exists require_team_plan on public.practice_plans;
create trigger require_team_plan
  before insert on public.practice_plans
  for each row execute function private.require_team_plan();

-- ------------------------------------------------------------
-- 4. What the app can read
-- ------------------------------------------------------------
-- My plan in one row.
--   coach_plan: I can create my own teams (coach plan, or premium/admin).
--   club_plan:  a club I coach or run has a plan (covers that club's teams).
--   via:        'coach_plan', 'complimentary' or null, for the Billing page.
create or replace function public.get_my_plan()
returns table (coach_plan boolean, club_plan boolean, via text)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select (select auth.uid()) as id)
  select
    private.user_has_coach_plan(me.id),
    exists (
      select 1 from public.organization_members om
      where om.user_id = me.id and om.role in ('admin', 'coach')
        and private.club_has_plan(om.organization_id)
    ),
    case
      when exists (select 1 from public.subscriptions s
                   where s.plan = 'coach' and s.user_id = me.id and private.plan_status_ok(s.status))
        then 'coach_plan'
      when exists (select 1 from public.profiles p where p.id = me.id and (p.is_premium or p.role = 'admin'))
        then 'complimentary'
      else null
    end
  from me;
$$;

-- My subscriptions: my coach plan, and club plans for clubs I run.
create or replace function public.get_my_billing()
returns table (
  plan text,
  organization_id uuid,
  club_name text,
  status text,
  current_period_end timestamptz,
  cancel_at_period_end boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.plan, s.organization_id, o.name, s.status, s.current_period_end, s.cancel_at_period_end
  from public.subscriptions s
  left join public.organizations o on o.id = s.organization_id
  where (s.plan = 'coach' and s.user_id = (select auth.uid()))
     or (s.plan = 'club' and private.is_org_admin(s.organization_id))
  order by s.updated_at desc;
$$;

revoke all on function public.get_my_plan() from public, anon;
revoke all on function public.get_my_billing() from public, anon;
grant execute on function public.get_my_plan() to authenticated;
grant execute on function public.get_my_billing() to authenticated;

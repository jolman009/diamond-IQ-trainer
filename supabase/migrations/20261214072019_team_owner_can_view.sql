-- Fix: creating a team failed with "new row violates row-level security policy for table teams".
--
-- The app inserts a team and asks for the new row back (insert ... returning).
-- Postgres checks the SELECT rule on that returned row before the AFTER INSERT
-- trigger (add_owner_as_member) has added the owner to team_members, so the
-- "members only" rule hid the brand-new team from its own owner and the insert failed.
-- Owners can always see their own teams.

drop policy if exists "Members can view their teams" on public.teams;
create policy "Members can view their teams" on public.teams
  for select to authenticated
  using (owner_id = (select auth.uid()) or private.is_team_member(id));

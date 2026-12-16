-- Phase 5: a "parent" account role.
--
-- Kept in its own migration because Postgres won't let a new enum value be
-- used in the same transaction that adds it. The next migration uses it.
alter type public.user_role add value if not exists 'parent';

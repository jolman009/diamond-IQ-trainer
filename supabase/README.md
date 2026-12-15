# Supabase (database) folder

This folder holds the database for Diamond IQ as code.

- `migrations/` – every change to the database, in date order. Each file runs once.
  - `20260610000000_baseline.sql` – the original schema (tables, rules, functions).
  - `20261214043158_phase0_security.sql` – Phase 0 security lock-down.
  - `20261214070900_admin_functions.sql` – admin-only functions for the Admin page.
  - `20261214072019_team_owner_can_view.sql` – team owners can see the team they just created.
  - `20261214074526_club_accounts.sql` – clubs that hold several teams, club roles, invite links and email invites.
  - `20261214074554_lock_leaderboard_stats.sql` – players can't edit their own leaderboard numbers.
  - `20261215054109_answer_history.sql` – every answer saved and graded by the database; coach dashboard functions.
  - `20261215062149_coach_assignments.sql` – coach assignments (quizzes / practice sets, with opponent scouting).
  - `20261215162058_practice_plans.sql` – practice plans built from team answers.
  - `20261215172902_team_defense_answer_keys.sql` – answer keys for the 18 team defense scenarios.
- `config.jsonc` – settings for running Supabase locally with the CLI (optional).

Live project: **Diamond-IQ-Trainer-v2** (project ref `jvxjfsqufiicclyeokms`).

## Everyday workflow

```bash
# one-time: log in and link this folder to the live project
npx supabase login
npx supabase link --project-ref jvxjfsqufiicclyeokms

# one-time: tell the CLI the baseline is already on the live database
npx supabase migration repair --status applied 20260610000000

# make a change
npx supabase migration new add_something   # creates an empty file in migrations/
# ...write SQL in that file...
npx supabase db push                        # applies new migrations to the live DB

# keep the TypeScript types in sync with the database
pnpm db:types
```

Rules of thumb:

- Never edit a migration that has already been applied. Add a new one.
- Every new table needs `enable row level security` and policies.
- New functions in `public` can be called by anyone through the API unless you
  `revoke ... from public, anon`. Helper functions used inside policies go in
  the `private` schema.
- Admin-only changes (premium, roles) are done from the Supabase dashboard SQL
  editor, for example:

  ```sql
  update public.profiles set is_premium = true where email = 'someone@example.com';
  update public.profiles set role = 'admin' where email = 'someone@example.com';
  ```

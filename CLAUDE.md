# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Diamond IQ is an adaptive baseball/softball situational awareness trainer. Players practice decision-making through scenario drills powered by SM-2 spaced repetition. The app is offline-first with optional Supabase cloud sync.

## Commands

```bash
pnpm dev          # Start dev server on localhost:3000
pnpm build        # Type-check (tsc) then build with Vite
pnpm type-check   # TypeScript type checking only (tsc --noEmit)
pnpm lint         # ESLint for .ts/.tsx files
pnpm lint:fix     # ESLint with auto-fix
pnpm format       # Prettier formatting

# Tests
pnpm test                                   # Run all tests (jest)
npx jest src/utils/__tests__/drillEngine.test.ts  # Run a single test file
```

CI: `.github/workflows/checks.yml` runs `pnpm type-check`, `pnpm lint` and `pnpm test` on every pull request and push to `main`. Lint must have 0 errors (warnings are allowed).

## Architecture

### Routing & Layout

`App.tsx` defines all routes inside `BrowserRouter > AuthProvider > Routes`. Three route types:
- **Public**: `/welcome`, `/login` (`?mode=signup`, `?mode=reset`), `/reset-password` (where password reset emails lead) — no auth required, no sidebar. Unknown addresses show `NotFoundPage`
- **Onboarding**: `/onboarding` — protected but skips onboarding-complete check
- **Role home**: `/` — `RoleHome` sends players to `/scenarios`, coaches to `/coach`, admins to `/admin`
- **Protected with Layout**: `/scenarios`, `/drill`, `/progress`, `/leaderboard`, `/teams`, `/assignments`, `/assignments/:id` — wrapped in `ProtectedRoute > Layout` (sidebar + nav)
- **Invite links**: `/join/:token` — public; signed-out visitors are sent to sign in and the invite is remembered (`RoleHome` brings them back)
- **Role-limited**: `/coach`, `/coach/plans`, `/coach/plans/:id` and `/club` (coach, admin), `/parent` (parent, admin) and `/admin`, `/preview` (admin; `/preview` is the animation review tool and has no sidebar) — wrapped in `ProtectedRoute > RoleRoute > Layout`. Admin actions go through `admin_*` database functions that re-check the role server-side.

`ProtectedRoute` checks auth state from `AuthContext`, redirects unauthenticated users to `/welcome`, and redirects users who haven't completed onboarding to `/onboarding`.

### State Management

No global state library. State lives in:
- **AuthContext** (`contexts/AuthContext.tsx`) — user auth, profile, Supabase session. Falls back to localStorage demo mode when Supabase is not configured.
- **Page-level useState** — each page manages its own drill session, filters, etc.
- **localStorage** — filter preferences (`filterPersistence.ts`), session data (`sessionPersistence.ts`)
- **syncService** (singleton) — debounced (2s) sync between localStorage and Supabase. Queues progress updates and batch-saves. Emits sync status to UI.

### Offline-First Data Flow

```
User action → local state update → localStorage save → debounced Supabase sync
```

- Pages with a `DrillPlayer` use `useDrillSession`. Save in `onAnswered` (fires the moment the player answers, before the reveal), move on in `onNext`. Never save on Next: closing the page after the reveal would lose or undo the answer.
- The copy in localStorage carries `ownerId`; another user's copy on a shared device is ignored (`utils/sessionOwner.ts`). The "Import Your Progress" dialog is only for progress made without an account.
- `useSendWaitingAnswers` (in `Layout`) sends queued answers when the app opens or comes back online.
- `AuthContext` keeps the same `user` object when nothing changed (Supabase repeats SIGNED_IN on every tab refocus), and uses the last known profile when the profile can't be loaded. Depend on `user?.id`, not `user`, in effects.

All features work without Supabase. Services gracefully degrade when env vars are missing.

### Core Domain Logic

- **drillEngine.ts** — scenario selection: picks due scenarios first (sorted by lowest correctness rate, then fewest repetitions), falls back to the soonest-due scenario.
- **leitnerAlgorithm.ts** — SM-2 spaced repetition: maps answer quality (best/ok/bad/timeout) to quality scores, adjusts interval (in days, at most 365) and ease factor (1.3–2.5). Read stored intervals through `normalizeIntervalDays`, which repairs values older versions saved in the wrong unit.
- **starterDataset.ts** — 86 curated `ScenarioV2` objects validated by Zod schemas at app startup. The last 18, plus `baseball-008` and `baseball-009`, are team defense scenarios (singles, extra-base hits, shallow pop flies, wheel play): each answer animates all nine players. Their movement lists are constants at the top of the file, changed per answer with `teamMoves()`; `ballLocation` says where the ball is drawn before the player answers. Levels run 8U to college; youth scenarios (ids `youth-8u-*`, `youth-10u-*`, `youth-12u-*`) use short sentences and one idea each. Field spots are named in `AnimationLocationEnum` (`types/scenario.ts`) and placed in `BaseballField.tsx`.

### Service Layer

Services in `src/services/` abstract all Supabase operations:
- `sessionService` — drill session CRUD, progress save/batch-save
- `profileService` — user profile CRUD, onboarding completion
- `syncService` — offline-first sync orchestration (singleton)
- `leaderboardService` — materialized view refresh (cloud-only)
- `teamService` — team management (premium feature)

### Type System

Domain types live in `src/types/` with Zod schemas for runtime validation. Key types: `ScenarioV2` (drill scenario with question + 3 answer tiers), `ScenarioProgress` (SM-2 tracking per scenario), `DrillSession` (progress map + best streak), `ScenarioFilter`.

## Path Aliases

Configured in both `tsconfig.json` and `vite.config.ts`:
- `@/` → `src/`
- `@components/`, `@hooks/`, `@utils/`, `@types/`, `@theme/`, `@data/`

## Styling

Hybrid approach: MUI components with Material Design 3 dark theme (`theme/m3Theme.ts`) plus Tailwind CSS utilities. Glass morphism effects and mobile-first responsive design.

## TypeScript

Strict mode with all strict checks enabled plus `noUncheckedIndexedAccess` and `noPropertyAccessFromIndexSignature`. Unused variables/params are errors (prefix with `_` to suppress). No `any` allowed (`@typescript-eslint/no-explicit-any: error`).

## Environment Variables

Optional — app works fully offline without them:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Database

Schema lives in `supabase/migrations/` (Supabase CLI format). `20260610000000_baseline.sql` is the original schema (formerly the three `supabase-schema*.sql` root files); later files change it. See `supabase/README.md` for the workflow.

- Never edit an applied migration; add a new one (`supabase migration new <name>`).
- After a schema change, regenerate types with `pnpm db:types` (writes `src/types/database.generated.ts`; `src/types/supabase.ts` holds friendly aliases).
- Security model: users cannot change their own `is_premium`, `role` (except picking player/coach once at onboarding) or `email` (trigger `private.guard_profile_update`). RLS helper functions live in the `private` schema. Teams are visible to members only; join via `join_team_by_code()`; read rosters/requests/team leaderboard via `get_team_roster()`, `get_team_join_requests()`, `get_team_leaderboard()`.
- Clubs: `organizations` (a club) → `teams.organization_id`; `organization_members` holds club roles (admin/coach/player). Club admins count as admins of every team in their club (`private.is_team_admin`). All club writes go through functions (`create_club`, `create_club_team`, `create_invite`, `accept_invite`, ...) used by `clubService`. Invites: no email = reusable link until it expires (14 days); with email = that address only, once. Email invites open the sender's own email app (mailto); the app sends no email itself.
- Active team: `ActiveTeamContext` + `TeamSwitcher` (sidebar / mobile Account menu); Coach and Leaderboard pages follow it.
- Leaderboard numbers: `drill_sessions` totals are computed by the database from `scenario_progress` (app-sent totals are ignored); `scenario_progress` counters can only grow at a believable rate (max 25 per save); `best_streak` is capped at total correct (triggers `private.guard_drill_session`, `private.guard_scenario_progress`).
- `RoleRoute` (`components/RoleRoute.tsx`) limits pages by profile role; admins pass every check.
- Answer history: every answer is a row in `attempts`, saved only through `record_answers()` (the app sends which answer was picked; the database grades it against `private.scenario_keys`, ignores repeats by `client_id`, and limits saves to 30/minute and 600/day per player). `answerService` queues answers in localStorage and `syncService` sends them. `scenario_progress` counters and `drill_sessions.best_streak` are set only by `record_answers()`; the app still saves the spaced-repetition fields.
- When scenarios are added or changed, run `pnpm db:answer-keys > supabase/migrations/<timestamp>_answer_keys.sql` and apply it, or answers to the new scenarios are rejected (`unknown_scenario`).
- Assignments: `assignments` (one team, a list of `scenario_ids`, mode `quiz` = timed / first answer scores, or `practice` = untimed; optional scouting `opponent` + `tendencies`). No direct table access; coaches use `create_assignment`, `archive_assignment`, `get_team_assignments`, `get_assignment_results`; players use `get_my_assignments`. Answers carry `assignment_id` through `record_answers()` (linked only if the player is on the team and the scenario is in the list). Scouting tendencies → scenarios live in `src/data/scoutingTendencies.ts` (matched by category and words in the title/question). Pages: Coach page `AssignmentsPanel`, player `/assignments` and `/assignments/:id`.
- Coach dashboard (`components/coach/TeamInsights.tsx`) reads `get_team_answer_summary`, `get_team_category_stats`, `get_player_answers` (team owners/admins and club admins only).
- Reminders: no email/push service. `utils/reminders.ts` (pure, tested) picks unfinished assignments due within 3 days or overdue up to 7; players see `ReminderBanner` + a count on the Assignments tab (`usePlayerReminders`), coaches get "Copy reminder" text for the team chat on the Assignments dashboard.
- Parents: profile role `parent` (picked once at onboarding). `parent_links` (parent → child), `parent_link_codes` (one 8-character code per player, 7 days, works once), `parent_link_tries` (10 wrong codes/hour). No direct table access; players use `create_parent_code`, `get_my_parents`, `remove_parent_link` (card on Progress page, also opened from "Share with a parent" under the email in the sidebar and phone Account menu); parents use `link_child` (no rows = wrong code), `get_my_children`, `get_child_category_stats`, `get_child_assignments` on `/parent`. Parents are never team members.
- Practice plans: `practice_plans` (one team; ordered `blocks` JSON checked by `types/practicePlan.ts`; optional `followup_assignment_id`). No direct table access; coaches use `get_team_plan_inputs` (answers per scenario, newer weigh more, players only), `save_practice_plan`, `get_team_practice_plans`, `get_practice_plan`, `archive_practice_plan`. The drill library is app data (`src/data/practiceDrills.ts`, referenced by id); the suggestion logic is `utils/practicePlanEngine.ts` (pure, tested). Pages: `/coach/plans`, `/coach/plans/:id` (print via `.print-only` in `index.css`).

## Deployment

- **Hosting**: Netlify (site: `diamondiq`). This is the one live site.
- **Domain**: `https://diamondiq.netlify.app`
- **Dashboard**: https://app.netlify.com/projects/diamondiq
- **Supabase env vars** (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) must be set in both `.env.local` (local) and the Netlify site settings (production)
- Pushes to `main` trigger the Netlify deploy
- This app is not deployed on Vercel. The Vercel project `diamond-ai-performance` is a different project; don't deploy this repo or set its env vars there.

## Session Log

### 2026-06-10: Supabase project rebuild
- Original Supabase project `Diamond-IQ-Trainer` (id: `ppmcemxesjmxclvicile`, us-west-2) was paused >90 days and could not be restored (backup retrieval failed).
- Created new project `Diamond-IQ-Trainer-v2` (id: `jvxjfsqufiicclyeokms`, us-west-1).
- Applied all 3 SQL schemas in order: `supabase-schema.sql` → `supabase-schema-roles.sql` → `supabase-schema-teams.sql`.
- Created `.env.local` with new credentials.
- Updated Vercel env vars and redeployed. (Correction, 2026-12-12: the Vercel project touched here, `diamond-ai-performance`, is a different project, not this app. Netlify is this app's host.)
- Old project `ppmcemxesjmxclvicile` still exists as INACTIVE and can be deleted from the Supabase dashboard.
- Also in this session: ran `pnpm install` (node_modules were missing), created `CLAUDE.md`.

### 2026-12-14: Phase 0 security lock-down
- Moved the schema into `supabase/migrations/` and added `20261214043158_phase0_security.sql` (profile role/premium lock, non-recursive team rules, private teams + join_team_by_code, function/view lock-down).
- Added generated DB types and `RoleRoute`. Removed self-service "Administrator" from onboarding.
- Added role pages: role badge in sidebar/header, `/admin` (users + teams, change role/premium via `admin_*` functions, migration `20261214070900_admin_functions.sql`), `/coach` (teams, join codes, rosters, player progress). Scenario browser moved from `/` to `/scenarios`.

### 2026-12-12: Netlify chosen as the live host
- Confirmed Netlify (`diamondiq.netlify.app`) is this app's only live site. The earlier Vercel references were wrong: `diamond-ai-performance` is a separate project.
- The old inactive Supabase project `ppmcemxesjmxclvicile` was deleted.

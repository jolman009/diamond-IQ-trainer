-- Baseline: the schema as it existed on the live project before CLI migrations were adopted.
-- Combines the old root files supabase-schema.sql, supabase-schema-roles.sql and
-- supabase-schema-teams.sql (in that order; see git history before Dec 14, 2026).
-- The live database already has this; mark it applied with:
--   supabase migration repair --status applied 20260610000000

-- ===== supabase-schema.sql =====
-- Diamond IQ Database Schema
-- Run this in your Supabase SQL Editor: https://app.supabase.com/project/_/sql

-- Enable UUID extension (usually already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. PROFILES TABLE
-- Extends auth.users with app-specific fields
-- ============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create profile automatically when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', SPLIT_PART(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 2. DRILL_SESSIONS TABLE
-- Aggregated stats per user (one row per user)
-- ============================================
CREATE TABLE IF NOT EXISTS public.drill_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_attempts INTEGER DEFAULT 0 NOT NULL,
  total_correct INTEGER DEFAULT 0 NOT NULL,
  best_streak INTEGER DEFAULT 0 NOT NULL,
  scenarios_mastered INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  CONSTRAINT unique_user_session UNIQUE (user_id)
);

-- ============================================
-- 3. SCENARIO_PROGRESS TABLE
-- Per-scenario tracking with SM-2 algorithm fields
-- ============================================
CREATE TYPE answer_quality AS ENUM ('best', 'ok', 'bad', 'timeout');

CREATE TABLE IF NOT EXISTS public.scenario_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.drill_sessions(id) ON DELETE CASCADE,
  scenario_id TEXT NOT NULL,

  -- Counters
  correct INTEGER DEFAULT 0 NOT NULL,
  incorrect INTEGER DEFAULT 0 NOT NULL,
  partial INTEGER DEFAULT 0 NOT NULL,
  timeouts INTEGER DEFAULT 0 NOT NULL,
  repetitions INTEGER DEFAULT 0 NOT NULL,

  -- SM-2 algorithm fields
  interval_days REAL DEFAULT 1 NOT NULL,
  ease REAL DEFAULT 2.5 NOT NULL,
  next_due TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- Last attempt tracking
  last_shown TIMESTAMPTZ,
  last_answer answer_quality,

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  CONSTRAINT unique_user_scenario UNIQUE (user_id, scenario_id)
);

-- ============================================
-- 4. TRIGGER: Update session aggregates
-- ============================================
CREATE OR REPLACE FUNCTION public.update_session_aggregates()
RETURNS TRIGGER AS $$
DECLARE
  v_session_id UUID;
  v_total_attempts INTEGER;
  v_total_correct INTEGER;
  v_scenarios_mastered INTEGER;
BEGIN
  -- Get the session_id from the modified row
  v_session_id := COALESCE(NEW.session_id, OLD.session_id);

  -- Calculate aggregates
  SELECT
    COALESCE(SUM(correct + incorrect + partial + timeouts), 0),
    COALESCE(SUM(correct), 0),
    COALESCE(COUNT(*) FILTER (WHERE (correct::REAL / NULLIF(correct + incorrect + partial, 0)) >= 0.8 AND (correct + incorrect + partial) >= 3), 0)
  INTO v_total_attempts, v_total_correct, v_scenarios_mastered
  FROM public.scenario_progress
  WHERE session_id = v_session_id;

  -- Update the session
  UPDATE public.drill_sessions
  SET
    total_attempts = v_total_attempts,
    total_correct = v_total_correct,
    scenarios_mastered = v_scenarios_mastered,
    updated_at = NOW()
  WHERE id = v_session_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_scenario_progress_change ON public.scenario_progress;
CREATE TRIGGER on_scenario_progress_change
  AFTER INSERT OR UPDATE OR DELETE ON public.scenario_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_session_aggregates();

-- ============================================
-- 5. LEADERBOARD VIEW (Materialized for performance)
-- ============================================
CREATE MATERIALIZED VIEW IF NOT EXISTS public.leaderboard_stats AS
SELECT
  ds.user_id,
  p.display_name,
  CASE
    WHEN ds.total_attempts > 0
    THEN ROUND((ds.total_correct::NUMERIC / ds.total_attempts) * 100, 1)
    ELSE 0
  END AS accuracy_pct,
  ds.best_streak,
  ds.scenarios_mastered,
  ds.total_attempts
FROM public.drill_sessions ds
JOIN public.profiles p ON ds.user_id = p.id
WHERE ds.total_attempts >= 10  -- Minimum attempts to appear on leaderboard
ORDER BY accuracy_pct DESC, ds.best_streak DESC;

-- Index for faster queries
CREATE UNIQUE INDEX IF NOT EXISTS idx_leaderboard_user ON public.leaderboard_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_accuracy ON public.leaderboard_stats(accuracy_pct DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_streak ON public.leaderboard_stats(best_streak DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_mastered ON public.leaderboard_stats(scenarios_mastered DESC);

-- Function to refresh leaderboard
CREATE OR REPLACE FUNCTION public.refresh_leaderboard()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.leaderboard_stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drill_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenario_progress ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read/update their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Drill Sessions: Users can CRUD their own sessions
CREATE POLICY "Users can view own sessions" ON public.drill_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions" ON public.drill_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions" ON public.drill_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions" ON public.drill_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Scenario Progress: Users can CRUD their own progress
CREATE POLICY "Users can view own progress" ON public.scenario_progress
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress" ON public.scenario_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress" ON public.scenario_progress
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own progress" ON public.scenario_progress
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 7. INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_drill_sessions_user ON public.drill_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_scenario_progress_user ON public.scenario_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_scenario_progress_session ON public.scenario_progress(session_id);
CREATE INDEX IF NOT EXISTS idx_scenario_progress_scenario ON public.scenario_progress(scenario_id);
CREATE INDEX IF NOT EXISTS idx_scenario_progress_next_due ON public.scenario_progress(next_due);

-- ===== supabase-schema-roles.sql =====
-- Diamond IQ User Roles Schema Update
-- Run this AFTER the base schema (supabase-schema.sql)
-- This adds user role and profile completion tracking

-- ============================================
-- 1. USER ROLE ENUM
-- ============================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('player', 'coach', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ============================================
-- 2. ADD ROLE AND ONBOARDING FIELDS TO PROFILES
-- ============================================
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS role user_role DEFAULT NULL,
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN IF NOT EXISTS organization TEXT;

-- ============================================
-- 3. UPDATE PROFILE RLS TO ALLOW PROFILE COMPLETION
-- ============================================
-- Users need to be able to update their own profile during onboarding
-- (This should already exist from base schema, but ensure it's there)
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- ============================================
-- 4. FUNCTION: Check if profile is complete
-- ============================================
CREATE OR REPLACE FUNCTION public.is_profile_complete(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_user_id
    AND role IS NOT NULL
    AND display_name IS NOT NULL
    AND onboarding_completed = TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 5. COACH-SPECIFIC VIEWS (for future analytics)
-- ============================================
-- Coaches can view their team members' progress
-- This is handled by team membership, but we add a helper function

CREATE OR REPLACE FUNCTION public.get_coached_players(p_coach_id UUID)
RETURNS TABLE (
  player_id UUID,
  display_name TEXT,
  team_name TEXT,
  accuracy_pct NUMERIC,
  total_attempts INTEGER,
  scenarios_mastered INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    tm.user_id as player_id,
    p.display_name,
    t.name as team_name,
    CASE
      WHEN ds.total_attempts > 0
      THEN ROUND((ds.total_correct::NUMERIC / ds.total_attempts) * 100, 1)
      ELSE 0
    END AS accuracy_pct,
    ds.total_attempts,
    ds.scenarios_mastered
  FROM public.team_members tm
  JOIN public.teams t ON tm.team_id = t.id
  JOIN public.profiles p ON tm.user_id = p.id
  LEFT JOIN public.drill_sessions ds ON tm.user_id = ds.user_id
  WHERE EXISTS (
    -- Coach must be owner or admin of a team the player belongs to
    SELECT 1 FROM public.team_members coach_tm
    WHERE coach_tm.team_id = tm.team_id
    AND coach_tm.user_id = p_coach_id
    AND coach_tm.role IN ('owner', 'admin')
  )
  AND tm.user_id != p_coach_id
  ORDER BY p.display_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===== supabase-schema-teams.sql =====
-- Diamond IQ Teams Feature Schema
-- Run this AFTER the base schema (supabase-schema.sql)
-- This adds team functionality for premium users

-- ============================================
-- 1. ADD PREMIUM FIELD TO PROFILES
-- ============================================
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT FALSE NOT NULL;

-- ============================================
-- 2. TEAM ROLES ENUM
-- ============================================
DO $$ BEGIN
  CREATE TYPE team_role AS ENUM ('owner', 'admin', 'member');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ============================================
-- 3. TEAMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,  -- 8-char join code like "TIGERS24"
  description TEXT,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  max_members INTEGER DEFAULT 30 NOT NULL,
  require_approval BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================
-- 4. TEAM MEMBERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role team_role DEFAULT 'member' NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  CONSTRAINT unique_team_member UNIQUE (team_id, user_id)
);

-- ============================================
-- 5. TEAM JOIN REQUESTS TABLE (for approval mode)
-- ============================================
CREATE TABLE IF NOT EXISTS public.team_join_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  responded_at TIMESTAMPTZ,

  CONSTRAINT unique_join_request UNIQUE (team_id, user_id)
);

-- ============================================
-- 6. FUNCTION: Generate unique team code
-- ============================================
CREATE OR REPLACE FUNCTION public.generate_team_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- No I, O, 0, 1 to avoid confusion
  code TEXT := '';
  i INTEGER;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..8 LOOP
      code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    -- Check if code already exists
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.teams WHERE teams.code = code);
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 7. TRIGGER: Auto-generate team code on insert
-- ============================================
CREATE OR REPLACE FUNCTION public.set_team_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.code IS NULL OR NEW.code = '' THEN
    NEW.code := public.generate_team_code();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_team_insert_set_code ON public.teams;
CREATE TRIGGER on_team_insert_set_code
  BEFORE INSERT ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.set_team_code();

-- ============================================
-- 8. TRIGGER: Add owner as team member on create
-- ============================================
CREATE OR REPLACE FUNCTION public.add_owner_as_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.team_members (team_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_team_created_add_owner ON public.teams;
CREATE TRIGGER on_team_created_add_owner
  AFTER INSERT ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.add_owner_as_member();

-- ============================================
-- 9. TEAM LEADERBOARD VIEW (Materialized)
-- ============================================
CREATE MATERIALIZED VIEW IF NOT EXISTS public.team_leaderboard_stats AS
SELECT
  tm.team_id,
  ds.user_id,
  p.display_name,
  CASE
    WHEN ds.total_attempts > 0
    THEN ROUND((ds.total_correct::NUMERIC / ds.total_attempts) * 100, 1)
    ELSE 0
  END AS accuracy_pct,
  ds.best_streak,
  ds.scenarios_mastered,
  ds.total_attempts,
  tm.role,
  tm.joined_at
FROM public.team_members tm
JOIN public.drill_sessions ds ON tm.user_id = ds.user_id
JOIN public.profiles p ON tm.user_id = p.id
WHERE ds.total_attempts >= 5  -- Lower threshold for team leaderboards
ORDER BY accuracy_pct DESC, ds.best_streak DESC;

-- Indexes for team leaderboard
CREATE INDEX IF NOT EXISTS idx_team_leaderboard_team ON public.team_leaderboard_stats(team_id);
CREATE INDEX IF NOT EXISTS idx_team_leaderboard_user ON public.team_leaderboard_stats(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_team_leaderboard_team_user ON public.team_leaderboard_stats(team_id, user_id);

-- Function to refresh team leaderboard
CREATE OR REPLACE FUNCTION public.refresh_team_leaderboard()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.team_leaderboard_stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 10. ROW LEVEL SECURITY FOR TEAMS
-- ============================================

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_join_requests ENABLE ROW LEVEL SECURITY;

-- Teams: Anyone can view teams they're a member of
CREATE POLICY "Users can view teams they belong to" ON public.teams
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.team_members
      WHERE team_members.team_id = teams.id
      AND team_members.user_id = auth.uid()
    )
  );

-- Teams: Premium users can create teams
CREATE POLICY "Premium users can create teams" ON public.teams
  FOR INSERT WITH CHECK (
    auth.uid() = owner_id AND
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_premium = TRUE
    )
  );

-- Teams: Owners can update their teams
CREATE POLICY "Owners can update their teams" ON public.teams
  FOR UPDATE USING (auth.uid() = owner_id);

-- Teams: Owners can delete their teams
CREATE POLICY "Owners can delete their teams" ON public.teams
  FOR DELETE USING (auth.uid() = owner_id);

-- Team Members: Users can view members of teams they belong to
CREATE POLICY "Users can view team members" ON public.team_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.team_id = team_members.team_id
      AND tm.user_id = auth.uid()
    )
  );

-- Team Members: Admins/owners can add members
CREATE POLICY "Admins can add team members" ON public.team_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.team_id = team_members.team_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
    OR
    -- Or user is joining themselves (for direct join without approval)
    (
      auth.uid() = user_id AND
      EXISTS (
        SELECT 1 FROM public.teams t
        WHERE t.id = team_members.team_id
        AND t.require_approval = FALSE
      )
    )
  );

-- Team Members: Admins/owners can update roles
CREATE POLICY "Admins can update team members" ON public.team_members
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.team_id = team_members.team_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- Team Members: Admins can remove members, or users can remove themselves
CREATE POLICY "Admins can remove members or self-remove" ON public.team_members
  FOR DELETE USING (
    auth.uid() = user_id  -- Can always leave
    OR
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.team_id = team_members.team_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- Join Requests: Users can view their own requests
CREATE POLICY "Users can view own join requests" ON public.team_join_requests
  FOR SELECT USING (auth.uid() = user_id);

-- Join Requests: Admins can view team requests
CREATE POLICY "Admins can view team join requests" ON public.team_join_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.team_id = team_join_requests.team_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- Join Requests: Users can create requests
CREATE POLICY "Users can create join requests" ON public.team_join_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Join Requests: Admins can update (approve/reject)
CREATE POLICY "Admins can update join requests" ON public.team_join_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.team_id = team_join_requests.team_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- ============================================
-- 11. INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX IF NOT EXISTS idx_teams_owner ON public.teams(owner_id);
CREATE INDEX IF NOT EXISTS idx_teams_code ON public.teams(code);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON public.team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON public.team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_team_join_requests_team ON public.team_join_requests(team_id);
CREATE INDEX IF NOT EXISTS idx_team_join_requests_user ON public.team_join_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_team_join_requests_status ON public.team_join_requests(status);

-- ============================================
-- 12. HELPER FUNCTION: Get user's teams
-- ============================================
CREATE OR REPLACE FUNCTION public.get_user_teams(p_user_id UUID)
RETURNS TABLE (
  team_id UUID,
  team_name TEXT,
  team_code TEXT,
  user_role team_role,
  member_count BIGINT,
  owner_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id as team_id,
    t.name as team_name,
    t.code as team_code,
    tm.role as user_role,
    (SELECT COUNT(*) FROM public.team_members WHERE team_members.team_id = t.id) as member_count,
    p.display_name as owner_name
  FROM public.teams t
  JOIN public.team_members tm ON t.id = tm.team_id
  JOIN public.profiles p ON t.owner_id = p.id
  WHERE tm.user_id = p_user_id
  ORDER BY tm.joined_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 13. HELPER FUNCTION: Check team membership
-- ============================================
CREATE OR REPLACE FUNCTION public.is_team_member(p_team_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.team_members
    WHERE team_id = p_team_id AND user_id = p_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 14. POLICY: Allow viewing teams by code (for joining)
-- ============================================
CREATE POLICY "Anyone can view team by code" ON public.teams
  FOR SELECT USING (TRUE);
-- Note: This allows viewing basic team info for joining.
-- Sensitive data should not be in the teams table.


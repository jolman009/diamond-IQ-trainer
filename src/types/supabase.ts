/**
 * Supabase Database Types
 *
 * The `Database` type is generated from the real database schema
 * (see database.generated.ts; regenerate with `pnpm db:types`).
 * This file adds friendly aliases used around the app.
 */

import type { Database, Json } from './database.generated';

export type { Database, Json };

export type TeamRole = Database['public']['Enums']['team_role'];
export type JoinRequestStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = Database['public']['Enums']['user_role'];

// Helper types for easier usage
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export type DrillSessionRow = Database['public']['Tables']['drill_sessions']['Row'];
export type DrillSessionInsert = Database['public']['Tables']['drill_sessions']['Insert'];
export type DrillSessionUpdate = Database['public']['Tables']['drill_sessions']['Update'];

export type ScenarioProgressRow = Database['public']['Tables']['scenario_progress']['Row'];
export type ScenarioProgressInsert = Database['public']['Tables']['scenario_progress']['Insert'];
export type ScenarioProgressUpdate = Database['public']['Tables']['scenario_progress']['Update'];

// Postgres reports every materialized-view column as nullable, but these views
// only join NOT NULL columns, so only display_name can really be null.
type LeaderboardRow<T> = { [K in keyof T]-?: K extends 'display_name' ? T[K] : NonNullable<T[K]> };

export type LeaderboardEntry = LeaderboardRow<
  Database['public']['Views']['leaderboard_stats']['Row']
>;
export type TeamLeaderboardEntry = LeaderboardRow<
  Database['public']['Views']['team_leaderboard_stats']['Row']
>;

export type Team = Database['public']['Tables']['teams']['Row'];
export type TeamInsert = Database['public']['Tables']['teams']['Insert'];
export type TeamUpdate = Database['public']['Tables']['teams']['Update'];

export type TeamMember = Database['public']['Tables']['team_members']['Row'];
export type TeamMemberInsert = Database['public']['Tables']['team_members']['Insert'];
export type TeamMemberUpdate = Database['public']['Tables']['team_members']['Update'];

export type TeamJoinRequest = Database['public']['Tables']['team_join_requests']['Row'];
export type TeamJoinRequestInsert = Database['public']['Tables']['team_join_requests']['Insert'];
export type TeamJoinRequestUpdate = Database['public']['Tables']['team_join_requests']['Update'];

// Composite types for UI
export interface UserTeam {
  team_id: string;
  team_name: string;
  team_code: string;
  user_role: TeamRole;
  member_count: number;
  owner_name: string;
}

export interface TeamWithMembers extends Team {
  members: (TeamMember & { profile: Profile })[];
}

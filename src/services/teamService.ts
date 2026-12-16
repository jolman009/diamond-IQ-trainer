/**
 * Team Service
 *
 * Handles all team-related CRUD operations for the premium teams feature.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type {
  Database,
  Team,
  TeamInsert,
  TeamUpdate,
  TeamMember,
  TeamMemberInsert,
  TeamJoinRequest,
  TeamLeaderboardEntry,
  UserTeam,
  TeamRole,
} from '@/types/supabase';

// Cache for user teams (5 minute TTL)
let userTeamsCache: { data: UserTeam[]; timestamp: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000;

/**
 * Can the signed-in user create their own teams? True with a coach plan,
 * the premium flag (set by an admin) or the admin role. Checked by the
 * database (get_my_plan); `userId` must be the signed-in user.
 */
export async function checkPremiumStatus(_userId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { data, error } = await supabase.rpc('get_my_plan');
  if (error || !data?.[0]) return false;
  return data[0].coach_plan;
}

/**
 * Create a new team (premium users only)
 */
export async function createTeam(
  ownerId: string,
  name: string,
  description?: string,
  requireApproval = false
): Promise<{ team: Team | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { team: null, error: 'Supabase not configured' };
  }

  // Verify premium status
  const isPremium = await checkPremiumStatus(ownerId);
  if (!isPremium) {
    return { team: null, error: 'Creating a team needs a coach plan. Open Billing to pick one.' };
  }

  const teamData: TeamInsert = {
    name,
    // Left blank on purpose: a database trigger fills in a unique 8-character code.
    code: '',
    owner_id: ownerId,
    description: description || null,
    require_approval: requireApproval,
  };

  const { data, error } = await supabase.from('teams').insert(teamData).select().single();

  if (error) {
    console.error('Error creating team:', error);
    return { team: null, error: error.message };
  }

  // Invalidate cache
  userTeamsCache = null;

  return { team: data, error: null };
}

/**
 * Get team by ID
 */
export async function getTeamById(teamId: string): Promise<Team | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase.from('teams').select('*').eq('id', teamId).single();

  if (error) {
    console.error('Error fetching team:', error);
    return null;
  }

  return data;
}

/**
 * Get all teams the signed-in user belongs to
 * (uses get_my_teams, which always reads the caller's own id on the server).
 */
export async function getUserTeams(_userId: string, useCache = true): Promise<UserTeam[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  // Check cache
  if (useCache && userTeamsCache && Date.now() - userTeamsCache.timestamp < CACHE_TTL) {
    return userTeamsCache.data;
  }

  const { data, error } = await supabase.rpc('get_my_teams');

  if (error) {
    console.error('Error fetching user teams:', error);
    return [];
  }

  const teams: UserTeam[] = data ?? [];

  // Update cache
  userTeamsCache = { data: teams, timestamp: Date.now() };

  return teams;
}

type JoinTeamStatus =
  | 'joined'
  | 'requested'
  | 'already_member'
  | 'already_requested'
  | 'rejected'
  | 'team_full'
  | 'not_found';

const JOIN_ERROR_MESSAGES: Record<Exclude<JoinTeamStatus, 'joined' | 'requested'>, string> = {
  not_found: 'Team not found. Check the code and try again.',
  already_member: 'You are already a member of this team',
  already_requested: 'You already have a pending request to join this team',
  rejected: 'Your request to join this team was previously rejected',
  team_full: 'This team is full',
};

/**
 * Join a team by code.
 * All the checks (code, capacity, approval) happen on the server in
 * join_team_by_code, so players can't see or join teams any other way.
 */
export async function joinTeam(
  _userId: string,
  teamCode: string
): Promise<{ success: boolean; error: string | null; requiresApproval?: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  const { data, error } = await supabase.rpc('join_team_by_code', { p_code: teamCode });

  if (error) {
    console.error('Error joining team:', error);
    return { success: false, error: error.message };
  }

  const status = (data as { status?: JoinTeamStatus } | null)?.status;

  if (status === 'joined') {
    userTeamsCache = null;
    return { success: true, error: null };
  }
  if (status === 'requested') {
    return { success: true, error: null, requiresApproval: true };
  }

  return {
    success: false,
    error: status ? JOIN_ERROR_MESSAGES[status] : 'Could not join team. Please try again.',
  };
}

/**
 * Leave a team
 */
export async function leaveTeam(
  userId: string,
  teamId: string
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  // Check if user is the owner
  const team = await getTeamById(teamId);
  if (team && team.owner_id === userId) {
    return {
      success: false,
      error: 'Team owners cannot leave. Transfer ownership or delete the team.',
    };
  }

  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('team_id', teamId)
    .eq('user_id', userId);

  if (error) {
    console.error('Error leaving team:', error);
    return { success: false, error: error.message };
  }

  // Invalidate cache
  userTeamsCache = null;

  return { success: true, error: null };
}

/**
 * Update team details (owner/admin only)
 */
export async function updateTeam(
  teamId: string,
  updates: TeamUpdate
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  const { error } = await supabase
    .from('teams')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', teamId);

  if (error) {
    console.error('Error updating team:', error);
    return { success: false, error: error.message };
  }

  // Invalidate cache
  userTeamsCache = null;

  return { success: true, error: null };
}

/**
 * Delete a team (owner only)
 */
export async function deleteTeam(
  teamId: string
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  const { error } = await supabase.from('teams').delete().eq('id', teamId);

  if (error) {
    console.error('Error deleting team:', error);
    return { success: false, error: error.message };
  }

  // Invalidate cache
  userTeamsCache = null;

  return { success: true, error: null };
}

/**
 * Get team members with display names.
 * Emails are only returned to team owners/admins (enforced on the server).
 */
export async function getTeamMembers(
  teamId: string
): Promise<(TeamMember & { email?: string; display_name?: string })[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase.rpc('get_team_roster', { p_team_id: teamId });

  if (error) {
    console.error('Error fetching team members:', error);
    return [];
  }

  return (data ?? []).map((member) => ({
    ...member,
    email: member.email ?? undefined,
    display_name: member.display_name ?? undefined,
  }));
}

/**
 * Update member role (owner/admin only)
 */
export async function updateMemberRole(
  teamId: string,
  memberId: string,
  newRole: TeamRole
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  // Cannot change owner role
  if (newRole === 'owner') {
    return { success: false, error: 'Cannot assign owner role. Use transfer ownership instead.' };
  }

  const { error } = await supabase
    .from('team_members')
    .update({ role: newRole })
    .eq('team_id', teamId)
    .eq('user_id', memberId);

  if (error) {
    console.error('Error updating member role:', error);
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}

/**
 * Remove a member from team (admin/owner only)
 */
export async function removeMember(
  teamId: string,
  memberId: string
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  // Check if trying to remove owner
  const team = await getTeamById(teamId);
  if (team && team.owner_id === memberId) {
    return { success: false, error: 'Cannot remove the team owner' };
  }

  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('team_id', teamId)
    .eq('user_id', memberId);

  if (error) {
    console.error('Error removing member:', error);
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}

/**
 * Get pending join requests for a team (owner/admin only, enforced on the server)
 */
export async function getJoinRequests(
  teamId: string
): Promise<(TeamJoinRequest & { email?: string; display_name?: string })[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase.rpc('get_team_join_requests', { p_team_id: teamId });

  if (error) {
    console.error('Error fetching join requests:', error);
    return [];
  }

  return (data ?? []).map((request) => ({
    ...request,
    email: request.email ?? undefined,
    display_name: request.display_name ?? undefined,
  }));
}

/**
 * Approve or reject a join request (admin/owner only)
 */
export async function respondToJoinRequest(
  requestId: string,
  teamId: string,
  userId: string,
  approve: boolean
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  const status = approve ? 'approved' : 'rejected';

  // Update request status
  const { error: updateError } = await supabase
    .from('team_join_requests')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', requestId);

  if (updateError) {
    console.error('Error updating join request:', updateError);
    return { success: false, error: updateError.message };
  }

  // If approved, add member to team
  if (approve) {
    const memberData: TeamMemberInsert = {
      team_id: teamId,
      user_id: userId,
      role: 'member',
    };

    const { error: memberError } = await supabase.from('team_members').insert(memberData);

    if (memberError) {
      console.error('Error adding approved member:', memberError);
      return { success: false, error: memberError.message };
    }
  }

  return { success: true, error: null };
}

/**
 * Get team leaderboard (members of that team only, enforced on the server)
 */
export async function getTeamLeaderboard(teamId: string): Promise<TeamLeaderboardEntry[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase.rpc('get_team_leaderboard', { p_team_id: teamId });

  if (error) {
    console.error('Error fetching team leaderboard:', error);
    return [];
  }

  // See TeamLeaderboardEntry: only display_name can really be null.
  return (data ?? []) as TeamLeaderboardEntry[];
}

/**
 * Refresh team leaderboard materialized view
 */
export async function refreshTeamLeaderboard(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;

  const { error } = await supabase.rpc('refresh_team_leaderboard');

  if (error) {
    console.error('Error refreshing team leaderboard:', error);
  }
}

/**
 * Clear the teams cache
 */
export function clearTeamsCache(): void {
  userTeamsCache = null;
}

export type CoachedPlayer = Database['public']['Functions']['get_my_players']['Returns'][number];

/**
 * Progress for every player on the teams the signed-in user owns or helps run
 * (uses the caller's own id on the server).
 */
export async function getMyPlayers(): Promise<CoachedPlayer[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase.rpc('get_my_players');

  if (error) {
    console.error('Error fetching players:', error);
    return [];
  }

  return data ?? [];
}

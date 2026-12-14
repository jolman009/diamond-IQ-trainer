/**
 * Club Service
 *
 * Club accounts (a club holds several teams) and invites. Everything goes
 * through database functions that check permissions on every call:
 * club admins manage the whole club; team coaches can invite players to
 * their own team.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Database } from '@/types/supabase';

type Functions = Database['public']['Functions'];
export type ClubRole = Database['public']['Enums']['club_role'];
export type MyClub = Functions['get_my_clubs']['Returns'][number];
export type ClubTeam = Functions['get_club_teams']['Returns'][number];
export type ClubMember = Functions['get_club_members']['Returns'][number];
export type ClubInvite = Functions['list_club_invites']['Returns'][number];

type Result = { success: boolean; error: string | null };

const NOT_CONFIGURED = 'Supabase not configured';
const PENDING_INVITE_KEY = 'diamondiq-pending-invite';

export async function getMyClubs(): Promise<MyClub[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.rpc('get_my_clubs');
  if (error) {
    console.error('Error loading clubs:', error);
    return [];
  }
  return data ?? [];
}

export async function createClub(
  name: string,
  sport: 'baseball' | 'softball' | 'both'
): Promise<{ clubId: string | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { clubId: null, error: NOT_CONFIGURED };
  const { data, error } = await supabase.rpc('create_club', { p_name: name, p_sport: sport });
  if (error) return { clubId: null, error: error.message };
  return { clubId: data, error: null };
}

export async function getClubTeams(clubId: string): Promise<ClubTeam[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.rpc('get_club_teams', { p_org_id: clubId });
  if (error) {
    console.error('Error loading club teams:', error);
    return [];
  }
  return data ?? [];
}

export async function createClubTeam(
  clubId: string,
  name: string,
  season: string,
  level: string
): Promise<{ teamId: string | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { teamId: null, error: NOT_CONFIGURED };
  const { data, error } = await supabase.rpc('create_club_team', {
    p_org_id: clubId,
    p_name: name,
    p_season: season,
    p_level: level,
  });
  if (error) return { teamId: null, error: error.message };
  return { teamId: data, error: null };
}

export async function getClubMembers(clubId: string): Promise<ClubMember[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.rpc('get_club_members', { p_org_id: clubId });
  if (error) {
    console.error('Error loading club members:', error);
    return [];
  }
  return data ?? [];
}

export async function setClubMemberRole(
  clubId: string,
  userId: string,
  role: ClubRole
): Promise<Result> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: NOT_CONFIGURED };
  const { error } = await supabase.rpc('set_club_member_role', {
    p_org_id: clubId,
    p_user_id: userId,
    p_role: role,
  });
  return { success: !error, error: error?.message ?? null };
}

export async function removeClubMember(clubId: string, userId: string): Promise<Result> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: NOT_CONFIGURED };
  const { error } = await supabase.rpc('remove_club_member', {
    p_org_id: clubId,
    p_user_id: userId,
  });
  return { success: !error, error: error?.message ?? null };
}

// ---------------------------------------------------------------- invites

/** The full link a person opens to accept an invite. */
export function inviteLink(token: string): string {
  return `${window.location.origin}/join/${token}`;
}

/** A mailto: link that opens the sender's own email app with the invite ready to send. */
export function inviteMailto(opts: {
  email: string;
  token: string;
  clubName: string;
  teamName: string | null;
  role: ClubRole;
}): string {
  const where = opts.teamName ? `${opts.teamName} (${opts.clubName})` : opts.clubName;
  const as = opts.role === 'coach' ? 'a coach' : 'a player';
  const subject = `Join ${where} on Diamond IQ`;
  const body =
    `You're invited to join ${where} on Diamond IQ as ${as}.\n\n` +
    `Open this link to sign in or create your account and join:\n${inviteLink(opts.token)}\n\n` +
    `The link works for 14 days.`;
  return `mailto:${encodeURIComponent(opts.email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

export async function createInvite(opts: {
  clubId: string;
  teamId: string | null;
  role: ClubRole;
  email?: string;
}): Promise<{ token: string | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { token: null, error: NOT_CONFIGURED };
  const { data, error } = await supabase.rpc('create_invite', {
    p_org_id: opts.clubId,
    // The database accepts null for "whole club"; the generated type says string.
    p_team_id: opts.teamId as string,
    p_role: opts.role,
    p_email: opts.email?.trim() || undefined,
  });
  if (error) return { token: null, error: error.message };
  return { token: data?.[0]?.token ?? null, error: null };
}

export async function listClubInvites(clubId: string): Promise<ClubInvite[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.rpc('list_club_invites', { p_org_id: clubId });
  if (error) {
    console.error('Error loading invites:', error);
    return [];
  }
  return data ?? [];
}

export async function revokeInvite(inviteId: string): Promise<Result> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: NOT_CONFIGURED };
  const { error } = await supabase.rpc('revoke_invite', { p_invite_id: inviteId });
  return { success: !error, error: error?.message ?? null };
}

export type InviteStatus =
  | 'valid'
  | 'joined'
  | 'already_member'
  | 'not_found'
  | 'revoked'
  | 'used'
  | 'expired'
  | 'wrong_email'
  | 'team_full';

export interface InviteInfo {
  status: InviteStatus;
  club_name?: string;
  team_name?: string | null;
  role?: ClubRole;
  for_email?: boolean;
  invited_by?: string;
  club_id?: string;
  team_id?: string | null;
}

export async function getInvite(
  token: string
): Promise<{ info: InviteInfo | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { info: null, error: NOT_CONFIGURED };
  const { data, error } = await supabase.rpc('get_invite', { p_token: token });
  if (error) return { info: null, error: error.message };
  return { info: data as unknown as InviteInfo, error: null };
}

export async function acceptInvite(
  token: string
): Promise<{ info: InviteInfo | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { info: null, error: NOT_CONFIGURED };
  const { data, error } = await supabase.rpc('accept_invite', { p_token: token });
  if (error) return { info: null, error: error.message };
  return { info: data as unknown as InviteInfo, error: null };
}

export const INVITE_STATUS_MESSAGES: Record<InviteStatus, string> = {
  valid: 'This invite is ready to accept.',
  joined: "You're in!",
  already_member: "You're already on this team.",
  not_found: "We couldn't find this invite. Check the link, or ask for a new one.",
  revoked: 'This invite was cancelled. Ask your coach for a new one.',
  used: 'This invite has already been used.',
  expired: 'This invite has expired. Ask your coach for a new one.',
  wrong_email:
    'This invite was sent to a different email address. Sign in with that address, or ask for a link invite.',
  team_full: 'This team is full. Ask your coach to make room.',
};

// An invite link opened while signed out is remembered until after sign-in.
export function savePendingInvite(token: string): void {
  localStorage.setItem(PENDING_INVITE_KEY, token);
}

export function takePendingInvite(): string | null {
  const token = localStorage.getItem(PENDING_INVITE_KEY);
  if (token) localStorage.removeItem(PENDING_INVITE_KEY);
  return token;
}

export function peekPendingInvite(): string | null {
  return localStorage.getItem(PENDING_INVITE_KEY);
}

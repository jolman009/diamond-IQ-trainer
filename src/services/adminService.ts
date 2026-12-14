/**
 * Admin Service
 *
 * Calls the admin-only database functions. The database checks that the
 * signed-in user is an admin on every call, so these fail for anyone else.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Database } from '@/types/supabase';

type Functions = Database['public']['Functions'];
export type AdminUser = Functions['admin_list_users']['Returns'][number];
export type AdminTeam = Functions['admin_list_teams']['Returns'][number];
type UserRole = Database['public']['Enums']['user_role'];

type Result = { success: boolean; error: string | null };

export async function listUsers(): Promise<{ users: AdminUser[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { users: [], error: 'Supabase not configured' };

  const { data, error } = await supabase.rpc('admin_list_users');
  if (error) {
    console.error('Error listing users:', error);
    return { users: [], error: error.message };
  }
  return { users: data ?? [], error: null };
}

export async function listTeams(): Promise<{ teams: AdminTeam[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { teams: [], error: 'Supabase not configured' };

  const { data, error } = await supabase.rpc('admin_list_teams');
  if (error) {
    console.error('Error listing teams:', error);
    return { teams: [], error: error.message };
  }
  return { teams: data ?? [], error: null };
}

export async function setUserRole(userId: string, role: UserRole): Promise<Result> {
  if (!isSupabaseConfigured || !supabase)
    return { success: false, error: 'Supabase not configured' };

  const { error } = await supabase.rpc('admin_set_user_role', { p_user_id: userId, p_role: role });
  if (error) {
    console.error('Error setting role:', error);
    return { success: false, error: error.message };
  }
  return { success: true, error: null };
}

export async function setUserPremium(userId: string, isPremium: boolean): Promise<Result> {
  if (!isSupabaseConfigured || !supabase)
    return { success: false, error: 'Supabase not configured' };

  const { error } = await supabase.rpc('admin_set_user_premium', {
    p_user_id: userId,
    p_is_premium: isPremium,
  });
  if (error) {
    console.error('Error setting premium:', error);
    return { success: false, error: error.message };
  }
  return { success: true, error: null };
}

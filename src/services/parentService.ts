/**
 * Parent Service
 *
 * Parents follow their players read-only. A player makes a short code
 * (createParentCode) and gives it to their parent, who enters it (linkChild).
 * Everything goes through database functions that check who is asking.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Database } from '@/types/supabase';

type Functions = Database['public']['Functions'];
export type ChildSummary = Functions['get_my_children']['Returns'][number];
export type ChildCategoryStat = Functions['get_child_category_stats']['Returns'][number];
export type ChildAssignment = Functions['get_child_assignments']['Returns'][number];
export type LinkedParent = Functions['get_my_parents']['Returns'][number];

const notConfigured = 'The parent view needs an online account (Supabase is not configured).';

export async function createParentCode(): Promise<{
  code: string | null;
  expiresAt: string | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase)
    return { code: null, expiresAt: null, error: notConfigured };
  const { data, error } = await supabase.rpc('create_parent_code');
  const row = data?.[0];
  if (error || !row) {
    console.error('Error making a parent code:', error);
    return { code: null, expiresAt: null, error: error?.message ?? 'Could not make a code' };
  }
  return { code: row.code, expiresAt: row.expires_at, error: null };
}

export async function getMyParents(): Promise<{ parents: LinkedParent[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { parents: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_my_parents');
  if (error) {
    console.error('Error loading parents:', error);
    return { parents: [], error: error.message };
  }
  return { parents: data ?? [], error: null };
}

/** Ends a parent link. Works from either side (parent or player). */
export async function removeParentLink(otherId: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: notConfigured };
  const { error } = await supabase.rpc('remove_parent_link', { p_other_id: otherId });
  if (error) {
    console.error('Error removing parent link:', error);
    return { error: error.message };
  }
  return { error: null };
}

export async function linkChild(
  code: string
): Promise<{
  child: { child_id: string; display_name: string | null } | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) return { child: null, error: notConfigured };
  const { data, error } = await supabase.rpc('link_child', { p_code: code.trim() });
  if (error) {
    console.error('Error linking player:', error);
    return { child: null, error: error.message };
  }
  const row = data?.[0];
  if (!row) {
    return {
      child: null,
      error: 'That code is wrong or has expired. Ask your player for a new one.',
    };
  }
  return { child: row, error: null };
}

export async function getMyChildren(): Promise<{ children: ChildSummary[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { children: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_my_children');
  if (error) {
    console.error('Error loading players:', error);
    return { children: [], error: error.message };
  }
  return { children: data ?? [], error: null };
}

export async function getChildCategoryStats(
  childId: string,
  days = 30
): Promise<{ stats: ChildCategoryStat[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { stats: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_child_category_stats', {
    p_child_id: childId,
    p_days: days,
  });
  if (error) {
    console.error('Error loading player stats:', error);
    return { stats: [], error: error.message };
  }
  return { stats: data ?? [], error: null };
}

export async function getChildAssignments(
  childId: string
): Promise<{ assignments: ChildAssignment[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { assignments: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_child_assignments', { p_child_id: childId });
  if (error) {
    console.error('Error loading player assignments:', error);
    return { assignments: [], error: error.message };
  }
  return { assignments: data ?? [], error: null };
}

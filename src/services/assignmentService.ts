/**
 * Assignment Service
 *
 * Coach assignments: a list of scenarios a coach gives one team, as a timed
 * quiz or an untimed practice set, optionally built from a scouting report
 * on an opponent. Everything goes through database functions that check who
 * is asking (coaches of the team, or players on it).
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Database } from '@/types/supabase';

type Functions = Database['public']['Functions'];
/** Window event: the player finished an assignment, so counts and reminders are out of date. */
export const ASSIGNMENTS_CHANGED = 'diamondiq:assignments-changed';

export type TeamAssignment = Functions['get_team_assignments']['Returns'][number];
export type MyAssignment = Functions['get_my_assignments']['Returns'][number];
export type AssignmentResult = Functions['get_assignment_results']['Returns'][number];
export type AssignmentMode = 'quiz' | 'practice';

export interface NewAssignment {
  teamId: string;
  title: string;
  mode: AssignmentMode;
  scenarioIds: string[];
  dueAt?: string | null;
  opponent?: string;
  tendencies?: string[];
  note?: string;
}

const notConfigured = 'Assignments need an online account (Supabase is not configured).';

export async function createAssignment(
  input: NewAssignment
): Promise<{ id: string | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { id: null, error: notConfigured };
  const { data, error } = await supabase.rpc('create_assignment', {
    p_team_id: input.teamId,
    p_title: input.title,
    p_mode: input.mode,
    p_scenario_ids: input.scenarioIds,
    ...(input.dueAt ? { p_due_at: input.dueAt } : {}),
    ...(input.opponent ? { p_opponent: input.opponent } : {}),
    p_tendencies: input.tendencies ?? [],
    ...(input.note ? { p_note: input.note } : {}),
  });
  if (error) {
    console.error('Error creating assignment:', error);
    return { id: null, error: error.message };
  }
  return { id: data, error: null };
}

export async function archiveAssignment(assignmentId: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: notConfigured };
  const { error } = await supabase.rpc('archive_assignment', { p_assignment_id: assignmentId });
  if (error) {
    console.error('Error removing assignment:', error);
    return { error: error.message };
  }
  return { error: null };
}

export async function getTeamAssignments(
  teamId: string
): Promise<{ assignments: TeamAssignment[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { assignments: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_team_assignments', { p_team_id: teamId });
  if (error) {
    console.error('Error loading assignments:', error);
    return { assignments: [], error: error.message };
  }
  return { assignments: data ?? [], error: null };
}

export async function getAssignmentResults(
  assignmentId: string
): Promise<{ results: AssignmentResult[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { results: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_assignment_results', {
    p_assignment_id: assignmentId,
  });
  if (error) {
    console.error('Error loading assignment results:', error);
    return { results: [], error: error.message };
  }
  return { results: data ?? [], error: null };
}

export async function getMyAssignments(): Promise<{
  assignments: MyAssignment[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) return { assignments: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_my_assignments');
  if (error) {
    console.error('Error loading your assignments:', error);
    return { assignments: [], error: error.message };
  }
  return { assignments: data ?? [], error: null };
}

/** "Due Fri, Dec 19" / "Due today" / "Overdue" style label. */
export function dueLabel(dueAt: string | null | undefined, now = new Date()): string | null {
  if (!dueAt) return null;
  const due = new Date(dueAt);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const days = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86400000);
  if (days < 0) return 'Overdue';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due ${due.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`;
}

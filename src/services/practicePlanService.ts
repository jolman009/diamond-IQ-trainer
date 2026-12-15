/**
 * Practice Plan Service
 *
 * Coaches' practice plans for a team, and the answer data a suggested plan is
 * built from. Everything goes through database functions that check the
 * signed-in user coaches the team (team owner/admin or club admin).
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Database, Json } from '@/types/supabase';
import { parsePlanBlocks, type PlanBlock } from '@/types/practicePlan';
import type { ScenarioNeedRow } from '@/utils/practicePlanEngine';

type Functions = Database['public']['Functions'];
type PlanRow = Functions['get_practice_plan']['Returns'][number];
export type PracticePlanSummary = Functions['get_team_practice_plans']['Returns'][number];
export type PlanStatus = 'draft' | 'final';

export interface PracticePlan extends Omit<PlanRow, 'blocks'> {
  blocks: PlanBlock[];
}

export interface PracticePlanInput {
  /** Leave out to create a new plan. */
  id?: string | null;
  teamId: string;
  title: string;
  practiceDate?: string | null;
  durationMin: number;
  focus: string[];
  blocks: PlanBlock[];
  source?: 'suggested' | 'custom';
  status?: PlanStatus;
  note?: string | null;
  followupAssignmentId?: string | null;
}

const notConfigured = 'Practice plans need an online account (Supabase is not configured).';

export async function getPlanInputs(
  teamId: string,
  days: number
): Promise<{ rows: ScenarioNeedRow[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { rows: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_team_plan_inputs', { p_team_id: teamId, p_days: days });
  if (error) {
    console.error('Error loading team answers for practice plans:', error);
    return { rows: [], error: error.message };
  }
  return { rows: data ?? [], error: null };
}

export async function getTeamPracticePlans(
  teamId: string
): Promise<{ plans: PracticePlanSummary[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { plans: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_team_practice_plans', { p_team_id: teamId });
  if (error) {
    console.error('Error loading practice plans:', error);
    return { plans: [], error: error.message };
  }
  return { plans: data ?? [], error: null };
}

export async function getPracticePlan(
  planId: string
): Promise<{ plan: PracticePlan | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { plan: null, error: notConfigured };
  const { data, error } = await supabase.rpc('get_practice_plan', { p_plan_id: planId });
  if (error) {
    console.error('Error loading practice plan:', error);
    return { plan: null, error: error.message };
  }
  const row = data?.[0];
  if (!row) return { plan: null, error: 'That practice plan was not found.' };
  return { plan: { ...row, blocks: parsePlanBlocks(row.blocks) }, error: null };
}

export async function savePracticePlan(
  input: PracticePlanInput
): Promise<{ id: string | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { id: null, error: notConfigured };
  const { data, error } = await supabase.rpc('save_practice_plan', {
    p_team_id: input.teamId,
    p_title: input.title,
    p_duration_min: input.durationMin,
    p_focus: input.focus,
    p_blocks: input.blocks as unknown as Json,
    ...(input.id ? { p_plan_id: input.id } : {}),
    ...(input.practiceDate ? { p_practice_date: input.practiceDate } : {}),
    p_source: input.source ?? 'custom',
    p_status: input.status ?? 'draft',
    ...(input.note ? { p_note: input.note } : {}),
    ...(input.followupAssignmentId ? { p_followup_assignment_id: input.followupAssignmentId } : {}),
  });
  if (error) {
    console.error('Error saving practice plan:', error);
    return { id: null, error: error.message };
  }
  return { id: data, error: null };
}

export async function archivePracticePlan(planId: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: notConfigured };
  const { error } = await supabase.rpc('archive_practice_plan', { p_plan_id: planId });
  if (error) {
    console.error('Error removing practice plan:', error);
    return { error: error.message };
  }
  return { error: null };
}

/** "Tue, Dec 16" from a yyyy-mm-dd date, read as a local date. */
export function practiceDateLabel(date: string | null | undefined): string | null {
  if (!date) return null;
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** yyyy-mm-dd for a local date. */
export function toDateInput(date: Date): string {
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

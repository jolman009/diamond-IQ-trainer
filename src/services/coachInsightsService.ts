/**
 * Coach Insights Service
 *
 * Reads a team's answer history for the coach dashboard. The database checks
 * on every call that the signed-in user coaches the team (team owner/admin or
 * club admin), so these return an error for anyone else.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Database } from '@/types/supabase';

type Functions = Database['public']['Functions'];
export type PlayerAnswerSummary = Functions['get_team_answer_summary']['Returns'][number];
export type PlayerCategoryRow = Functions['get_team_category_stats']['Returns'][number];
export type PlayerAnswer = Functions['get_player_answers']['Returns'][number];

export interface TeamInsightsData {
  players: PlayerAnswerSummary[];
  categories: PlayerCategoryRow[];
}

export async function getTeamInsights(
  teamId: string,
  days: number
): Promise<{ data: TeamInsightsData | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { data: null, error: 'Supabase not configured' };

  const [summary, categories] = await Promise.all([
    supabase.rpc('get_team_answer_summary', { p_team_id: teamId, p_days: days }),
    supabase.rpc('get_team_category_stats', { p_team_id: teamId, p_days: days }),
  ]);

  const error = summary.error ?? categories.error;
  if (error) {
    console.error('Error loading team answers:', error);
    return { data: null, error: error.message };
  }
  return { data: { players: summary.data ?? [], categories: categories.data ?? [] }, error: null };
}

export async function getPlayerAnswers(
  teamId: string,
  userId: string,
  limit = 50
): Promise<{ answers: PlayerAnswer[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { answers: [], error: 'Supabase not configured' };

  const { data, error } = await supabase.rpc('get_player_answers', {
    p_team_id: teamId,
    p_user_id: userId,
    p_limit: limit,
  });
  if (error) {
    console.error('Error loading player answers:', error);
    return { answers: [], error: error.message };
  }
  return { answers: data ?? [], error: null };
}

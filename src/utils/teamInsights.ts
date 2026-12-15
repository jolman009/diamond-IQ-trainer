/**
 * Turns a team's saved answers (from the coach dashboard database functions)
 * into what the Coach page shows: situation totals, the weakest situations,
 * and a player × situation grid.
 */

export interface CategoryRow {
  user_id: string;
  category: string;
  answers: number;
  best: number;
  ok: number;
  bad: number;
  timeouts: number;
}

export interface SituationStats {
  category: string;
  answers: number;
  best: number;
  ok: number;
  bad: number;
  timeouts: number;
  /** Share of answers that were the best play, 0 to 1. */
  bestRate: number;
  /** Players with enough answers here who pick the best play less than half the time. */
  playersStruggling: number;
}

/** A player needs this many answers in a situation before we call them struggling. */
export const MIN_ANSWERS_PER_PLAYER = 3;
/** A situation needs this many team answers before it can be called weak. */
export const MIN_ANSWERS_PER_SITUATION = 5;
/** Below this best-play rate a player is struggling. */
export const STRUGGLING_BELOW = 0.5;

export function bestRate(best: number, answers: number): number {
  return answers > 0 ? best / answers : 0;
}

/** Team totals for each situation, most answered first. */
export function summarizeSituations(rows: CategoryRow[]): SituationStats[] {
  const byCategory = new Map<string, SituationStats>();
  for (const row of rows) {
    const stats = byCategory.get(row.category) ?? {
      category: row.category,
      answers: 0,
      best: 0,
      ok: 0,
      bad: 0,
      timeouts: 0,
      bestRate: 0,
      playersStruggling: 0,
    };
    stats.answers += row.answers;
    stats.best += row.best;
    stats.ok += row.ok;
    stats.bad += row.bad;
    stats.timeouts += row.timeouts;
    if (row.answers >= MIN_ANSWERS_PER_PLAYER && bestRate(row.best, row.answers) < STRUGGLING_BELOW) {
      stats.playersStruggling += 1;
    }
    byCategory.set(row.category, stats);
  }
  return [...byCategory.values()]
    .map((s) => ({ ...s, bestRate: bestRate(s.best, s.answers) }))
    .sort((a, b) => b.answers - a.answers || a.category.localeCompare(b.category));
}

/**
 * The situations the team handles worst: lowest best-play rate first, among
 * situations with enough answers to judge. Ties go to the one with more
 * struggling players.
 */
export function weakestSituations(situations: SituationStats[], count = 3): SituationStats[] {
  return situations
    .filter((s) => s.answers >= MIN_ANSWERS_PER_SITUATION)
    .sort((a, b) => a.bestRate - b.bestRate || b.playersStruggling - a.playersStruggling)
    .slice(0, count);
}

/** Look up a player's numbers in one situation: grid[userId][category]. */
export function buildHeatmap(rows: CategoryRow[]): Record<string, Record<string, CategoryRow>> {
  const grid: Record<string, Record<string, CategoryRow>> = {};
  for (const row of rows) {
    const playerRow = grid[row.user_id] ?? {};
    playerRow[row.category] = row;
    grid[row.user_id] = playerRow;
  }
  return grid;
}

/** "runners-1b-3b" -> "Runners 1B 3B", "pop-up-priority" -> "Pop Up Priority". */
export function situationLabel(category: string): string {
  return category
    .split('-')
    .map((word) => (/^\d[a-z]$/.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

/**
 * Practice plan engine
 *
 * Turns a team's saved answers into a suggested practice:
 *   1. For each situation (scenario category), work out a need score: the
 *      share of answers that weren't the best play, with newer answers
 *      counting more (the database does the weighting, see
 *      get_team_plan_inputs). Situations with too few answers are marked
 *      "not enough data".
 *   2. Do the same by position group (battery, infield, outfield), so the
 *      plan can say "infielders miss this most".
 *   3. Pick the top needs, choose drills that train them and suit the team's
 *      level and size, and fit everything into the practice length: warm-up,
 *      focus blocks, a live situational block, and a whiteboard review of the
 *      exact scenarios players missed.
 *   4. Suggest a follow-up quiz on the same situations.
 *
 * Pure functions only, so it is easy to test and predictable for coaches.
 */

import { PRACTICE_DRILLS, type PracticeDrill } from '@/data/practiceDrills';
import { STARTER_DATASET } from '@/data/starterDataset';
import type { Level, Position, ScenarioV2, Sport } from '@/types/scenario';
import type { PlanBlock } from '@/types/practicePlan';
import { situationLabel } from '@/utils/teamInsights';

/** One row of get_team_plan_inputs: the team's answers to one scenario. */
export interface ScenarioNeedRow {
  scenario_id: string;
  category: string;
  field_position: string | null;
  answers: number;
  best: number;
  ok: number;
  bad: number;
  timeouts: number;
  /** Sum of answer weights (newer answers weigh more). */
  weight: number;
  /** Weighted sum of misses: ok counts half, wrong or timed out counts fully. */
  weighted_miss: number;
  players: number;
  players_missed: number;
}

export type PositionGroup = 'battery' | 'infield' | 'outfield';

export const POSITION_GROUP_LABEL: Record<PositionGroup, string> = {
  battery: 'Pitchers and catchers',
  infield: 'Infielders',
  outfield: 'Outfielders',
};

const GROUP_POSITIONS: Record<PositionGroup, Position[]> = {
  battery: ['p', 'c'],
  infield: ['1b', '2b', '3b', 'ss'],
  outfield: ['lf', 'cf', 'rf'],
};

export function positionGroup(position: string | null | undefined): PositionGroup | null {
  if (!position) return null;
  for (const [group, positions] of Object.entries(GROUP_POSITIONS) as [PositionGroup, Position[]][]) {
    if ((positions as string[]).includes(position)) return group;
  }
  return null;
}

/** A situation needs this many answers before we judge it. */
export const MIN_ANSWERS_FOR_NEED = 5;
/** A position group needs this many answers in a situation before we single it out. */
export const MIN_ANSWERS_FOR_GROUP = 3;
/** Need scores at or above this are worth a practice block. */
export const WORTH_WORKING_ON = 0.15;

export interface SituationNeed {
  category: string;
  answers: number;
  best: number;
  timeouts: number;
  /** Share of answers that were the best play, 0 to 1 (not weighted). */
  bestRate: number;
  /** Weighted share of answers that missed the best play, 0 to 1. */
  needScore: number;
  enoughData: boolean;
  /** The position group that misses it most, if one stands out. */
  weakestGroup: { group: PositionGroup; needScore: number; answers: number } | null;
  /** Scenarios players missed, worst first. */
  missedScenarioIds: string[];
}

function sum(rows: ScenarioNeedRow[], pick: (r: ScenarioNeedRow) => number): number {
  return rows.reduce((total, r) => total + pick(r), 0);
}

/**
 * Need per situation: situations with enough answers first, highest need
 * first; then the ones without enough answers, most answered first.
 */
export function computeNeeds(rows: ScenarioNeedRow[]): SituationNeed[] {
  const byCategory = new Map<string, ScenarioNeedRow[]>();
  for (const row of rows) {
    const list = byCategory.get(row.category) ?? [];
    list.push(row);
    byCategory.set(row.category, list);
  }

  const needs: SituationNeed[] = [];
  for (const [category, list] of byCategory) {
    const answers = sum(list, (r) => r.answers);
    const weight = sum(list, (r) => r.weight);
    const best = sum(list, (r) => r.best);

    const groups = new Map<PositionGroup, ScenarioNeedRow[]>();
    for (const row of list) {
      const group = positionGroup(row.field_position);
      if (!group) continue;
      groups.set(group, [...(groups.get(group) ?? []), row]);
    }
    let weakestGroup: SituationNeed['weakestGroup'] = null;
    for (const [group, groupRows] of groups) {
      const groupAnswers = sum(groupRows, (r) => r.answers);
      const groupWeight = sum(groupRows, (r) => r.weight);
      if (groupAnswers < MIN_ANSWERS_FOR_GROUP || groupWeight <= 0) continue;
      const groupNeed = sum(groupRows, (r) => r.weighted_miss) / groupWeight;
      if (groupNeed < WORTH_WORKING_ON) continue;
      if (!weakestGroup || groupNeed > weakestGroup.needScore) {
        weakestGroup = { group, needScore: groupNeed, answers: groupAnswers };
      }
    }

    needs.push({
      category,
      answers,
      best,
      timeouts: sum(list, (r) => r.timeouts),
      bestRate: answers > 0 ? best / answers : 0,
      needScore: weight > 0 ? sum(list, (r) => r.weighted_miss) / weight : 0,
      enoughData: answers >= MIN_ANSWERS_FOR_NEED,
      weakestGroup,
      missedScenarioIds: list
        .filter((r) => r.weighted_miss > 0)
        .sort((a, b) => b.weighted_miss - a.weighted_miss || a.scenario_id.localeCompare(b.scenario_id))
        .map((r) => r.scenario_id),
    });
  }

  return needs.sort((a, b) => {
    if (a.enoughData !== b.enoughData) return a.enoughData ? -1 : 1;
    if (a.enoughData) return b.needScore - a.needScore || b.answers - a.answers || a.category.localeCompare(b.category);
    return b.answers - a.answers || a.category.localeCompare(b.category);
  });
}

/** Used when the team has no answers to go on yet. */
export const DEFAULT_FOCUS = ['cutoff-relay', 'bunt-defense', 'situational-awareness'];

/**
 * The situations a plan should work on: the top needs worth working on. If
 * the team is doing well everywhere, the weakest one or two anyway.
 */
export function pickFocus(needs: SituationNeed[], max: number): string[] {
  const judged = needs.filter((n) => n.enoughData);
  const worth = judged.filter((n) => n.needScore >= WORTH_WORKING_ON);
  const chosen = worth.length > 0 ? worth.slice(0, max) : judged.slice(0, Math.min(2, max));
  return chosen.map((n) => n.category);
}

const roundTo5 = (n: number) => Math.round(n / 5) * 5;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export interface TimeBudget {
  warmup: number;
  focus: number[];
  live: number;
  review: number;
}

/**
 * Splits the practice into warm-up, focus blocks, live block and review.
 * Focus time is shared by need (weights), in 5-minute steps, at least 10
 * minutes each; focus blocks that don't fit are dropped. The parts always add
 * up to the practice length.
 */
export function budgetMinutes(durationMin: number, weights: number[]): TimeBudget {
  const duration = Math.max(15, Math.round(durationMin));
  const review = duration >= 60 ? 10 : 5;
  const warmup = clamp(roundTo5(duration * 0.15), 5, 20);
  const live = duration >= 60 ? clamp(roundTo5(duration * 0.25), 10, 30) : 0;
  let remaining = duration - warmup - live - review;

  const count = Math.max(1, Math.min(weights.length, Math.floor(remaining / 10)));
  const used = weights.slice(0, count).map((w) => (w > 0 ? w : 0.01));

  const focus: number[] = [];
  for (let i = 0; i < count; i++) {
    const left = count - i - 1;
    if (left === 0) {
      focus.push(remaining);
      break;
    }
    const weightLeft = used.slice(i).reduce((a, b) => a + b, 0);
    const share = roundTo5((remaining * (used[i] ?? 0)) / weightLeft);
    const minutes = clamp(share, 10, remaining - left * 10);
    focus.push(minutes);
    remaining -= minutes;
  }
  return { warmup, focus, live, review };
}

export interface PlanOptions {
  durationMin: number;
  /** Situations the coach picked. Left out: worked out from the answers. */
  focus?: string[];
  /** Most focus situations to pick automatically. Default: 2 under an hour, else 3. */
  maxFocus?: number;
  level?: Level | null;
  sport?: Sport | null;
  playerCount?: number | null;
  title?: string;
}

export interface SuggestedPlan {
  title: string;
  durationMin: number;
  focus: string[];
  /** False when there weren't enough answers and default situations were used. */
  basedOnData: boolean;
  answersUsed: number;
  needs: SituationNeed[];
  blocks: PlanBlock[];
  /** Scenarios for a follow-up quiz on the same situations. */
  followupScenarioIds: string[];
}

export interface EngineDeps {
  drills: PracticeDrill[];
  scenarios: ScenarioV2[];
  makeId: (index: number) => string;
}

const defaultDeps: EngineDeps = {
  drills: PRACTICE_DRILLS,
  scenarios: STARTER_DATASET.scenarios,
  makeId: (index) => `b-${Date.now().toString(36)}-${index}`,
};

function drillFits(drill: PracticeDrill, options: PlanOptions): boolean {
  const levelOk = !options.level || !drill.levels || drill.levels.includes(options.level);
  const sizeOk = !options.playerCount || drill.minPlayers <= options.playerCount;
  return levelOk && sizeOk;
}

/** Best drill of a phase for some situations; prefers drills that fit the team. */
function chooseDrill(
  drills: PracticeDrill[],
  phase: PracticeDrill['phase'],
  options: PlanOptions,
  score: (d: PracticeDrill) => number,
  used: Set<string>
): PracticeDrill | undefined {
  const ofPhase = drills.filter((d) => d.phase === phase);
  const tiers = [
    ofPhase.filter((d) => drillFits(d, options) && !used.has(d.id)),
    ofPhase.filter((d) => !used.has(d.id)),
    ofPhase,
  ];
  for (const tier of tiers) {
    let best: PracticeDrill | undefined;
    let bestScore = 0;
    for (const drill of tier) {
      const s = score(drill);
      if (s > bestScore) {
        best = drill;
        bestScore = s;
      }
    }
    if (best) return best;
  }
  return undefined;
}

function scenariosFor(category: string, scenarios: ScenarioV2[], sport?: Sport | null): ScenarioV2[] {
  const inCategory = scenarios.filter((s) => s.category === category);
  const sameSport = sport ? inCategory.filter((s) => s.sport === sport) : inCategory;
  return sameSport.length > 0 ? sameSport : inCategory;
}

/**
 * Scenarios for a quiz on the given situations: the ones players missed
 * first, then the rest of each situation, taking turns between situations.
 */
export function followupScenarios(
  focus: string[],
  needs: SituationNeed[],
  scenarios: ScenarioV2[] = STARTER_DATASET.scenarios,
  sport?: Sport | null,
  limit = 10
): string[] {
  const queues = focus.map((category) => {
    const missed = needs.find((n) => n.category === category)?.missedScenarioIds ?? [];
    const rest = scenariosFor(category, scenarios, sport)
      .map((s) => s.id)
      .filter((id) => !missed.includes(id));
    return [...missed, ...rest];
  });
  const picked: string[] = [];
  const known = new Set(scenarios.map((s) => s.id));
  while (picked.length < limit && queues.some((q) => q.length > 0)) {
    for (const queue of queues) {
      const id = queue.shift();
      if (id && known.has(id) && !picked.includes(id)) picked.push(id);
      if (picked.length >= limit) break;
    }
  }
  return picked;
}

function whyNote(need: SituationNeed | undefined): string | undefined {
  if (!need || !need.enoughData) return undefined;
  const pct = Math.round(need.bestRate * 100);
  const parts = [`Players picked the best play ${pct}% of the time here (${need.answers} answers).`];
  if (need.timeouts > 0) {
    parts.push(`${need.timeouts} ran out of time.`);
  }
  if (need.weakestGroup) {
    parts.push(`${POSITION_GROUP_LABEL[need.weakestGroup.group]} miss it most.`);
  }
  return parts.join(' ');
}

/** Builds a suggested practice plan from the team's answers. */
export function suggestPracticePlan(
  rows: ScenarioNeedRow[],
  options: PlanOptions,
  deps: Partial<EngineDeps> = {}
): SuggestedPlan {
  const { drills, scenarios, makeId } = { ...defaultDeps, ...deps };
  const needs = computeNeeds(rows);
  const durationMin = Math.max(15, Math.round(options.durationMin));
  const maxFocus = options.maxFocus ?? (durationMin < 60 ? 2 : 3);

  let focus = (options.focus ?? []).filter((c, i, all) => all.indexOf(c) === i);
  let basedOnData = true;
  if (focus.length === 0) {
    focus = pickFocus(needs, maxFocus);
    if (focus.length === 0) {
      focus = DEFAULT_FOCUS.slice(0, maxFocus);
      basedOnData = false;
    }
  } else {
    basedOnData = focus.some((c) => needs.find((n) => n.category === c)?.enoughData);
  }

  const needOf = (category: string) => needs.find((n) => n.category === category);
  const weights = focus.map((c) => {
    const need = needOf(c);
    return need?.enoughData ? Math.max(need.needScore, 0.1) : 0.3;
  });
  const budget = budgetMinutes(durationMin, weights);
  const used = new Set<string>();
  const blocks: PlanBlock[] = [];
  let index = 0;
  const nextId = () => makeId(index++);

  // Warm-up: the warm-up that trains the most focus situations.
  const warmup = chooseDrill(
    drills,
    'warmup',
    options,
    (d) => 1 + d.categories.filter((c) => focus.includes(c)).length,
    used
  );
  if (warmup) used.add(warmup.id);
  blocks.push({
    id: nextId(),
    kind: 'warmup',
    title: warmup?.name ?? 'Warm-up and throwing',
    minutes: budget.warmup,
    ...(warmup ? { drillId: warmup.id } : {}),
  });

  // Focus blocks: one per situation that fits in the time.
  budget.focus.forEach((minutes, i) => {
    const category = focus[i];
    if (!category) return;
    const need = needOf(category);
    const group = need?.weakestGroup?.group;
    const drill = chooseDrill(
      drills,
      'focus',
      options,
      (d) => {
        if (!d.categories.includes(category as PracticeDrill['categories'][number])) return 0;
        let s = 3;
        if (d.categories[0] === category) s += 2;
        if (group && d.positions.some((p) => GROUP_POSITIONS[group].includes(p))) s += 2;
        if (d.positions.length === 0) s += 0.5;
        return s;
      },
      used
    );
    if (drill) used.add(drill.id);
    const note = whyNote(need);
    blocks.push({
      id: nextId(),
      kind: 'focus',
      title: drill?.name ?? `Work on ${situationLabel(category)}`,
      minutes,
      category,
      ...(drill ? { drillId: drill.id } : {}),
      ...(note ? { notes: note } : {}),
    });
  });

  // Live block: game-speed reps of the focus situations.
  if (budget.live > 0) {
    const live = chooseDrill(
      drills,
      'live',
      options,
      // Count focus situations covered; the first focus situation counts double.
      (d) => 1 + d.categories.filter((c) => focus.includes(c)).length + (d.categories.includes(focus[0] as never) ? 1 : 0),
      used
    );
    if (live) used.add(live.id);
    blocks.push({
      id: nextId(),
      kind: 'live',
      title: live?.name ?? 'Live situations',
      minutes: budget.live,
      ...(live ? { drillId: live.id } : {}),
      notes: `Keep coming back to ${focus.map((c) => situationLabel(c)).join(', ')}.`,
    });
  }

  // Whiteboard review: the exact scenarios players missed.
  const missed = needs
    .filter((n) => focus.includes(n.category))
    .flatMap((n) => n.missedScenarioIds.map((id) => ({ id, miss: rows.find((r) => r.scenario_id === id)?.weighted_miss ?? 0 })))
    .sort((a, b) => b.miss - a.miss)
    .map((m) => m.id);
  const reviewIds = (missed.length > 0 ? missed : followupScenarios(focus, [], scenarios, options.sport, 3)).slice(0, 4);
  blocks.push({
    id: nextId(),
    kind: 'review',
    title: 'Whiteboard review',
    minutes: budget.review,
    scenarioIds: reviewIds,
    notes:
      missed.length > 0
        ? 'Talk through the scenarios players missed most. Ask players what they would do before showing the answer.'
        : 'Talk through these scenarios. Ask players what they would do before showing the answer.',
  });

  const title = (options.title?.trim() || `Practice: ${focus.map(situationLabel).join(' & ')}`).slice(0, 80);

  return {
    title,
    durationMin,
    focus,
    basedOnData,
    answersUsed: rows.reduce((total, r) => total + r.answers, 0),
    needs,
    blocks,
    followupScenarioIds: followupScenarios(focus, needs, scenarios, options.sport),
  };
}

/** Total minutes of a list of blocks. */
export function totalMinutes(blocks: Pick<PlanBlock, 'minutes'>[]): number {
  return blocks.reduce((total, b) => total + (Number.isFinite(b.minutes) ? b.minutes : 0), 0);
}

/** "0:00", "1:05" from minutes into practice. */
export function clockLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}:${m.toString().padStart(2, '0')}`;
}

/** Start minute of each block. */
export function blockStarts(blocks: Pick<PlanBlock, 'minutes'>[]): number[] {
  const starts: number[] = [];
  let at = 0;
  for (const block of blocks) {
    starts.push(at);
    at += block.minutes;
  }
  return starts;
}

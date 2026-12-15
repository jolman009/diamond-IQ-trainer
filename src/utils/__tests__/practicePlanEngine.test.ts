import {
  budgetMinutes,
  computeNeeds,
  DEFAULT_FOCUS,
  followupScenarios,
  pickFocus,
  suggestPracticePlan,
  totalMinutes,
  type ScenarioNeedRow,
} from '../practicePlanEngine';
import { PRACTICE_DRILLS } from '@/data/practiceDrills';
import { STARTER_DATASET } from '@/data/starterDataset';
import { CategoryEnum } from '@/types/scenario';
import { PlanBlocksSchema } from '@/types/practicePlan';

/** A row as get_team_plan_inputs returns it; misses weigh 1 each, no ageing. */
function row(
  scenario_id: string,
  category: string,
  field_position: string | null,
  counts: { best?: number; ok?: number; bad?: number; timeouts?: number }
): ScenarioNeedRow {
  const best = counts.best ?? 0;
  const ok = counts.ok ?? 0;
  const bad = counts.bad ?? 0;
  const timeouts = counts.timeouts ?? 0;
  const answers = best + ok + bad + timeouts;
  return {
    scenario_id,
    category,
    field_position,
    answers,
    best,
    ok,
    bad,
    timeouts,
    weight: answers,
    weighted_miss: ok * 0.5 + bad + timeouts,
    players: 1,
    players_missed: answers > best ? 1 : 0,
  };
}

const ids = (n: number) => () => `id-${n}`;

describe('computeNeeds', () => {
  it('scores each situation by weighted misses and ranks the worst first', () => {
    const needs = computeNeeds([
      row('bunt-r1-3b-0out', 'bunt-defense', '3b', { best: 1, bad: 3, timeouts: 1 }),
      row('bunt-r1-p-0out', 'bunt-defense', 'p', { best: 2, ok: 2 }),
      row('baseball-009', 'cutoff-relay', 'c', { best: 5, ok: 1 }),
    ]);
    expect(needs.map((n) => n.category)).toEqual(['bunt-defense', 'cutoff-relay']);
    const bunt = needs[0]!;
    expect(bunt.answers).toBe(9);
    expect(bunt.needScore).toBeCloseTo((3 + 1 + 1) / 9);
    expect(bunt.bestRate).toBeCloseTo(3 / 9);
    expect(bunt.timeouts).toBe(1);
    expect(bunt.missedScenarioIds).toEqual(['bunt-r1-3b-0out', 'bunt-r1-p-0out']);
  });

  it('marks situations with too few answers and sorts them last', () => {
    const needs = computeNeeds([
      row('baseball-009', 'cutoff-relay', 'c', { bad: 3 }),
      row('baseball-001', 'bases-empty', 'ss', { best: 4, ok: 2 }),
    ]);
    expect(needs[0]?.category).toBe('bases-empty');
    expect(needs[1]).toMatchObject({ category: 'cutoff-relay', enoughData: false });
  });

  it('names the position group that misses a situation most', () => {
    const needs = computeNeeds([
      row('baseball-003', 'runner-1b', 'ss', { best: 1, bad: 3 }),
      row('baseball-004', 'runner-1b', 'lf', { best: 3, ok: 1 }),
    ]);
    expect(needs[0]?.weakestGroup?.group).toBe('infield');
  });

  it('weights newer answers more (weights come from the database)', () => {
    const old = { ...row('a', 'bunt-defense', '3b', { bad: 5 }), weight: 1, weighted_miss: 1 };
    const recent = { ...row('b', 'bunt-defense', '3b', { best: 5 }), weight: 5, weighted_miss: 0 };
    expect(computeNeeds([old, recent])[0]?.needScore).toBeCloseTo(1 / 6);
  });
});

describe('pickFocus', () => {
  const needs = computeNeeds([
    row('a', 'bunt-defense', '3b', { best: 1, bad: 5 }),
    row('b', 'cutoff-relay', 'c', { best: 3, bad: 3 }),
    row('c', 'runners-1b-3b', 'ss', { best: 4, ok: 2 }),
    row('d', 'bases-empty', 'ss', { best: 10 }),
    row('e', 'pop-up-priority', 'ss', { bad: 2 }),
  ]);

  it('takes the top needs worth working on, skipping thin data', () => {
    expect(pickFocus(needs, 3)).toEqual(['bunt-defense', 'cutoff-relay', 'runners-1b-3b']);
    expect(pickFocus(needs, 2)).toEqual(['bunt-defense', 'cutoff-relay']);
  });

  it('still picks something when the team is doing well everywhere', () => {
    const good = computeNeeds([
      row('a', 'bunt-defense', '3b', { best: 9, ok: 1 }),
      row('b', 'cutoff-relay', 'c', { best: 10 }),
    ]);
    expect(pickFocus(good, 3)).toEqual(['bunt-defense', 'cutoff-relay']);
  });

  it('picks nothing when there is no data', () => {
    expect(pickFocus([], 3)).toEqual([]);
  });
});

describe('budgetMinutes', () => {
  it.each([30, 45, 60, 75, 90, 120, 150, 180])('adds up to a %i-minute practice', (duration) => {
    const b = budgetMinutes(duration, [0.6, 0.4, 0.2]);
    const total = b.warmup + b.live + b.review + b.focus.reduce((a, c) => a + c, 0);
    expect(total).toBe(duration);
    b.focus.forEach((m) => expect(m).toBeGreaterThanOrEqual(10));
  });

  it('gives the bigger need more time', () => {
    const b = budgetMinutes(120, [0.8, 0.2]);
    expect(b.focus[0]).toBeGreaterThan(b.focus[1]!);
  });

  it('drops focus blocks that do not fit a short practice', () => {
    const b = budgetMinutes(20, [0.5, 0.4, 0.3]);
    expect(b.focus.length).toBe(1);
    expect(b.live).toBe(0);
  });
});

describe('suggestPracticePlan', () => {
  const rows = [
    row('bunt-r1-3b-0out', 'bunt-defense', '3b', { best: 1, bad: 4, timeouts: 1 }),
    row('bunt-r1-p-1out', 'bunt-defense', 'p', { best: 1, ok: 2 }),
    row('baseball-009', 'cutoff-relay', 'c', { best: 2, bad: 3 }),
    row('baseball-001', 'bases-empty', 'ss', { best: 8 }),
  ];

  it('builds warm-up, focus blocks, live block and review that fill the practice', () => {
    const plan = suggestPracticePlan(rows, { durationMin: 90 }, { makeId: (i) => `b${i}` });
    expect(plan.basedOnData).toBe(true);
    expect(plan.focus).toEqual(['bunt-defense', 'cutoff-relay']);
    expect(plan.blocks.map((b) => b.kind)).toEqual(['warmup', 'focus', 'focus', 'live', 'review']);
    expect(totalMinutes(plan.blocks)).toBe(90);
    expect(new Set(plan.blocks.map((b) => b.id)).size).toBe(plan.blocks.length);
    expect(PlanBlocksSchema.safeParse(plan.blocks).success).toBe(true);
  });

  it('chooses drills that train each focus situation', () => {
    const plan = suggestPracticePlan(rows, { durationMin: 90 });
    for (const block of plan.blocks.filter((b) => b.kind === 'focus')) {
      const drill = PRACTICE_DRILLS.find((d) => d.id === block.drillId);
      expect(drill?.categories).toContain(block.category);
    }
    const live = plan.blocks.find((b) => b.kind === 'live');
    expect(live?.drillId).toBe('live-bunt-game');
  });

  it('puts the missed scenarios in the review and the follow-up quiz', () => {
    const plan = suggestPracticePlan(rows, { durationMin: 90 });
    const review = plan.blocks.find((b) => b.kind === 'review');
    expect(review?.scenarioIds?.[0]).toBe('bunt-r1-3b-0out');
    expect(review?.scenarioIds).toContain('baseball-009');
    expect(plan.followupScenarioIds.slice(0, 2)).toEqual(['bunt-r1-3b-0out', 'baseball-009']);
    expect(plan.followupScenarioIds.length).toBeLessThanOrEqual(10);
  });

  it('explains why a block is there', () => {
    const plan = suggestPracticePlan(rows, { durationMin: 90 });
    const bunt = plan.blocks.find((b) => b.category === 'bunt-defense');
    expect(bunt?.notes).toMatch(/best play 22% of the time here \(9 answers\)/);
    expect(bunt?.notes).toMatch(/1 ran out of time/);
  });

  it('respects the level and team size when choosing drills', () => {
    const plan = suggestPracticePlan(
      [row('baseball-005', 'runners-1b-3b', 'ss', { bad: 6 })],
      { durationMin: 60, level: '10u', playerCount: 6 }
    );
    for (const block of plan.blocks) {
      const drill = PRACTICE_DRILLS.find((d) => d.id === block.drillId);
      if (!drill) continue;
      if (drill.levels) expect(drill.levels).toContain('10u');
    }
  });

  it('uses the situations the coach picked', () => {
    const plan = suggestPracticePlan(rows, { durationMin: 60, focus: ['pop-up-priority'] });
    expect(plan.focus).toEqual(['pop-up-priority']);
    expect(plan.blocks.find((b) => b.kind === 'focus')?.drillId).toBe('pop-up-priority-ladder');
  });

  it('falls back to default situations with no answers', () => {
    const plan = suggestPracticePlan([], { durationMin: 90 });
    expect(plan.basedOnData).toBe(false);
    expect(plan.focus).toEqual(DEFAULT_FOCUS);
    expect(totalMinutes(plan.blocks)).toBe(90);
    expect(plan.blocks.find((b) => b.kind === 'review')?.scenarioIds?.length).toBeGreaterThan(0);
  });

  it('makes a short plan without a live block', () => {
    const plan = suggestPracticePlan(rows, { durationMin: 30 }, { makeId: ids(0) });
    expect(plan.blocks.some((b) => b.kind === 'live')).toBe(false);
    expect(totalMinutes(plan.blocks)).toBe(30);
  });
});

describe('followupScenarios', () => {
  it('only returns scenarios that exist, missed ones first', () => {
    const needs = computeNeeds([row('baseball-009', 'cutoff-relay', 'c', { bad: 5 })]);
    const picked = followupScenarios(['cutoff-relay', 'bunt-defense'], needs);
    expect(picked[0]).toBe('baseball-009');
    const known = new Set(STARTER_DATASET.scenarios.map((s) => s.id));
    picked.forEach((id) => expect(known.has(id)).toBe(true));
  });
});

describe('drill library', () => {
  it('has unique ids and covers every situation', () => {
    const drillIds = PRACTICE_DRILLS.map((d) => d.id);
    expect(new Set(drillIds).size).toBe(drillIds.length);
    for (const category of CategoryEnum.options) {
      expect(PRACTICE_DRILLS.some((d) => d.phase === 'focus' && d.categories.includes(category))).toBe(true);
    }
  });
});

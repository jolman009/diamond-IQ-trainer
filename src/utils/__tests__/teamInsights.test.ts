/**
 * Unit tests for the coach dashboard numbers (teamInsights.ts).
 */
import {
  buildHeatmap,
  situationLabel,
  summarizeSituations,
  weakestSituations,
  type CategoryRow,
} from '../teamInsights';

const row = (user_id: string, category: string, best: number, ok: number, bad: number, timeouts = 0): CategoryRow => ({
  user_id,
  category,
  answers: best + ok + bad + timeouts,
  best,
  ok,
  bad,
  timeouts,
});

const rows: CategoryRow[] = [
  row('a', 'bunt-defense', 1, 1, 2), // 4 answers, 25% best: struggling
  row('b', 'bunt-defense', 1, 0, 1), // 2 answers: too few to judge
  row('a', 'bases-empty', 5, 0, 0),
  row('b', 'bases-empty', 3, 1, 0),
  row('a', 'cutoff-relay', 0, 1, 1, 1), // 3 answers but team total below 5
];

describe('summarizeSituations', () => {
  it('adds up each situation across players', () => {
    const bunt = summarizeSituations(rows).find((s) => s.category === 'bunt-defense');
    expect(bunt).toMatchObject({ answers: 6, best: 2, ok: 1, bad: 3, playersStruggling: 1 });
    expect(bunt?.bestRate).toBeCloseTo(2 / 6);
  });

  it('lists the most answered situation first', () => {
    expect(summarizeSituations(rows)[0]?.category).toBe('bases-empty');
  });
});

describe('weakestSituations', () => {
  it('ranks by lowest best-play rate and skips situations with too few answers', () => {
    const weakest = weakestSituations(summarizeSituations(rows));
    expect(weakest.map((s) => s.category)).toEqual(['bunt-defense', 'bases-empty']);
  });
});

describe('buildHeatmap', () => {
  it('indexes rows by player then situation', () => {
    expect(buildHeatmap(rows)['b']?.['bases-empty']?.best).toBe(3);
  });
});

describe('situationLabel', () => {
  it('turns a category into words', () => {
    expect(situationLabel('runners-1b-3b')).toBe('Runners 1B 3B');
    expect(situationLabel('pop-up-priority')).toBe('Pop Up Priority');
  });
});

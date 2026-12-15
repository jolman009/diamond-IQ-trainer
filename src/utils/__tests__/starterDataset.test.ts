/**
 * Checks on the scenario data itself: it must pass the schema the app
 * validates at startup, and ids must be unique because answers are saved
 * and graded by id.
 */
import { STARTER_DATASET } from '@/data/starterDataset';
import { ScenarioPackSchema } from '@/types/scenario';

const answers = STARTER_DATASET.scenarios.flatMap((s) => [s.best, s.ok, s.bad]);

describe('starter dataset', () => {
  it('passes the scenario schema', () => {
    const result = ScenarioPackSchema.safeParse(STARTER_DATASET);
    expect(result.success ? [] : result.error.issues).toEqual([]);
  });

  it('has unique scenario and answer ids', () => {
    const scenarioIds = STARTER_DATASET.scenarios.map((s) => s.id);
    expect(new Set(scenarioIds).size).toBe(scenarioIds.length);
    const answerIds = answers.map((a) => a.id);
    expect(new Set(answerIds).size).toBe(answerIds.length);
  });

  it('never moves the same player twice in one animation', () => {
    answers.forEach((a) => {
      const moved = (a.animation?.playerMovements ?? []).map((m) => m.position);
      expect({ id: a.id, moved: new Set(moved).size }).toEqual({ id: a.id, moved: moved.length });
    });
  });

  it('shows the whole team moving on the best answer of team defense scenarios', () => {
    const teamDefense = STARTER_DATASET.scenarios.filter((s) => s.ballLocation !== undefined);
    expect(teamDefense.length).toBeGreaterThan(0);
    teamDefense.forEach((s) => {
      const moved = s.best.animation?.playerMovements ?? [];
      // The pitcher holds the mound on pop flies and throws on the pick-off.
      expect({ id: s.id, enough: moved.length >= 8 }).toEqual({ id: s.id, enough: true });
    });
  });
});

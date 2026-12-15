import type { ScenarioV2 } from '@/types/scenario';

/**
 * Scouting tendencies
 *
 * A coach scouts an opponent and ticks what that team likes to do
 * ("bunts a lot", "steals a lot"...). Each tendency below says which
 * scenarios practise the defense against it, so the app can build a quiz
 * for that opponent.
 *
 * Matching uses the scenario's category plus words in its title, description
 * and question, so new scenarios are picked up without editing this file.
 * The ids are saved with each assignment, so keep them stable.
 */

export interface ScoutingTendency {
  id: string;
  /** Short label for the chip the coach taps. */
  label: string;
  /** One line explaining what players will practise. */
  hint: string;
  matches: (scenario: ScenarioV2) => boolean;
}

const text = (s: ScenarioV2) => `${s.title} ${s.description} ${s.question}`.toLowerCase();
/** Title and question only: descriptions sometimes mention a play in passing. */
const headline = (s: ScenarioV2) => `${s.title} ${s.question}`.toLowerCase();
const hasRunnerOn = (s: ScenarioV2, base: '1b' | '2b' | '3b') => s.runners.includes(base);

export const SCOUTING_TENDENCIES: ScoutingTendency[] = [
  {
    id: 'bunts',
    label: 'Bunts a lot',
    hint: 'Bunt coverage: who fields it, who covers, where the throw goes.',
    matches: (s) => s.category === 'bunt-defense' || /\bbunt/.test(headline(s)),
  },
  {
    id: 'squeeze',
    label: 'Squeezes / runs on contact',
    hint: 'Runner on third with less than two outs: squeezes and contact plays at home.',
    matches: (s) =>
      /squeeze/.test(text(s)) ||
      (hasRunnerOn(s, '3b') && s.outs < 2 && /grounder|bunt|fly ball|passed ball/.test(text(s))),
  },
  {
    id: 'steals',
    label: 'Steals a lot',
    hint: 'Steals, double steals with runners on first and third, passed balls.',
    matches: (s) =>
      /steal|passed ball|wild pitch|pickoff|pick-off/.test(text(s)) || s.category === 'runners-1b-3b',
  },
  {
    id: 'extra-bases',
    label: 'Takes extra bases',
    hint: 'Hits to the outfield with runners on: hit the cutoff, throw ahead of the runner.',
    matches: (s) =>
      s.category === 'cutoff-relay' ||
      s.category === 'throwing-accuracy' ||
      (s.runners.length > 0 && /single|gap|\bdouble\b(?! play)|line drive to (left|right|center)/.test(text(s))) ||
      /gap shot/.test(text(s)),
  },
  {
    id: 'tags-up',
    label: 'Tags up on fly balls',
    hint: 'Fly balls with runners on: where to throw when they tag.',
    matches: (s) => s.runners.length > 0 && /fly ball|pop-up|pop up/.test(text(s)),
  },
  {
    id: 'ground-balls',
    label: 'Puts the ball on the ground',
    hint: 'Grounders and double-play balls: get the sure out, turn two when you can.',
    matches: (s) =>
      s.category === 'double-play-ball' || /grounder|ground ball|double play|slow roller|comebacker/.test(text(s)),
  },
];

// "Aggressive on the bases" covers the three base-running tendencies at once.
const byId = (id: string) => SCOUTING_TENDENCIES.find((t) => t.id === id);
SCOUTING_TENDENCIES.splice(1, 0, {
  id: 'aggressive-bases',
  label: 'Aggressive on the bases',
  hint: 'Everything a running team tries: steals, extra bases on hits, tagging up.',
  matches: (s) => ['steals', 'extra-bases', 'tags-up'].some((id) => byId(id)?.matches(s) ?? false),
});

export function tendencyLabel(id: string): string {
  return SCOUTING_TENDENCIES.find((t) => t.id === id)?.label ?? id;
}

/** Scenarios that match at least one of the tendencies. */
export function scenariosForTendencies(scenarios: ScenarioV2[], tendencyIds: string[]): ScenarioV2[] {
  const picked = SCOUTING_TENDENCIES.filter((t) => tendencyIds.includes(t.id));
  if (picked.length === 0) return [];
  return scenarios.filter((s) => picked.some((t) => t.matches(s)));
}

/**
 * Pick `count` scenarios for a scouting quiz, spread evenly across the chosen
 * tendencies (so one big group, like bunts, doesn't crowd out the rest).
 * `random` is injectable for tests.
 */
export function buildScoutingQuiz(
  scenarios: ScenarioV2[],
  tendencyIds: string[],
  count: number,
  random: () => number = Math.random
): ScenarioV2[] {
  const groups = SCOUTING_TENDENCIES.filter((t) => tendencyIds.includes(t.id)).map((t) =>
    shuffle(
      scenarios.filter((s) => t.matches(s)),
      random
    )
  );
  const chosen: ScenarioV2[] = [];
  const seen = new Set<string>();
  // Take one from each group in turn until we have enough or run out.
  let added = true;
  while (chosen.length < count && added) {
    added = false;
    for (const group of groups) {
      if (chosen.length >= count) break;
      const next = group.find((s) => !seen.has(s.id));
      if (next) {
        seen.add(next.id);
        chosen.push(next);
        added = true;
      }
    }
  }
  return shuffle(chosen, random);
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
}

import type { PlayerMovement, Position, ScenarioPack } from '@/types/scenario';

/**
 * Everyone's job on a play, with some players' jobs changed or left out.
 * The wrong answers use it to show what one mistake does to the rest of
 * the defense.
 */
const teamMoves = (
  team: PlayerMovement[],
  changes: PlayerMovement[] = [],
  staysPut: Position[] = []
): PlayerMovement[] => [
  ...team.filter(
    (m) => !staysPut.includes(m.position) && !changes.some((c) => c.position === m.position)
  ),
  ...changes,
];

// ========== TEAM DEFENSE: where all nine players go ==========
// Used by the team defense scenarios at the end of the dataset.

// Single to left, bases empty
const SINGLE_LF_EMPTY: PlayerMovement[] = [
  { position: 'lf', target: 'lf-front' },
  { position: 'cf', target: 'lf' },
  { position: 'rf', target: 'backup-2b-right' },
  { position: 'ss', target: 'cutoff-lf-2b' },
  { position: '2b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: '1b', target: '1base' },
  { position: 'p', target: 'mound-2b-mid' },
  { position: 'c', target: 'trail-1b' },
];

// Single to center, bases empty
const SINGLE_CF_EMPTY: PlayerMovement[] = [
  { position: 'cf', target: 'cf-front' },
  { position: 'lf', target: 'backup-cf-left' },
  { position: 'rf', target: 'backup-cf-right' },
  { position: 'ss', target: 'cutoff-cf-2b' },
  { position: '2b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: '1b', target: '1base' },
  { position: 'p', target: 'mound-2b-mid' },
  { position: 'c', target: 'home' },
];

// Single to right, bases empty
const SINGLE_RF_EMPTY: PlayerMovement[] = [
  { position: 'rf', target: 'rf-front' },
  { position: 'cf', target: 'rf' },
  { position: 'lf', target: 'backup-2b-left' },
  { position: '2b', target: 'cutoff-rf-2b' },
  { position: 'ss', target: '2base' },
  { position: '3b', target: '3base' },
  { position: '1b', target: '1base' },
  { position: 'p', target: 'mound-2b-mid' },
  { position: 'c', target: 'trail-1b' },
];

// Single to center, runner on first: the play is at third
const SINGLE_CF_R1: PlayerMovement[] = [
  { position: 'cf', target: 'cf-front' },
  { position: 'lf', target: 'backup-cf-left' },
  { position: 'rf', target: 'backup-cf-right' },
  { position: 'ss', target: 'cutoff-cf-3b' },
  { position: '2b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: '1b', target: '1base' },
  { position: 'p', target: 'backup-3b' },
  { position: 'c', target: 'home' },
];

// Single to right, runner on first: the play is at third
const SINGLE_RF_R1: PlayerMovement[] = [
  { position: 'rf', target: 'rf-front' },
  { position: 'cf', target: 'rf' },
  { position: 'lf', target: 'backup-3b-deep' },
  { position: 'ss', target: 'cutoff-rf-3b' },
  { position: '2b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: '1b', target: '1base' },
  { position: 'p', target: 'backup-3b' },
  { position: 'c', target: 'home' },
];

// Single to left, runner on second: the play is at home
const SINGLE_LF_R2: PlayerMovement[] = [
  { position: 'lf', target: 'lf-front' },
  { position: 'cf', target: 'lf' },
  { position: 'rf', target: 'backup-2b-right' },
  { position: '3b', target: 'cutoff-lf-home' },
  { position: 'ss', target: '3base' },
  { position: '2b', target: '2base' },
  { position: '1b', target: '1base' },
  { position: 'p', target: 'backup-home' },
  { position: 'c', target: 'home' },
];

// Single to center, runner on second: the play is at home
const SINGLE_CF_R2: PlayerMovement[] = [
  { position: 'cf', target: 'cf-front' },
  { position: 'lf', target: 'backup-cf-left' },
  { position: 'rf', target: 'backup-cf-right' },
  { position: '1b', target: 'cutoff-cf-home' },
  { position: 'ss', target: 'cutoff-cf-3b' },
  { position: '2b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-home' },
  { position: 'c', target: 'home' },
];

// Single to right, runner on second: the play is at home
const SINGLE_RF_R2: PlayerMovement[] = [
  { position: 'rf', target: 'rf-front' },
  { position: 'cf', target: 'rf' },
  { position: 'lf', target: 'backup-3b-deep' },
  { position: '1b', target: 'cutoff-rf-home' },
  { position: 'ss', target: 'cutoff-rf-3b' },
  { position: '2b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-home' },
  { position: 'c', target: 'home' },
];

// Double down the left field line, bases empty: the play is at third
const DOUBLE_LF_LINE_EMPTY: PlayerMovement[] = [
  { position: 'lf', target: 'lf-corner' },
  { position: 'cf', target: 'lf' },
  { position: 'rf', target: 'backup-2b-right' },
  { position: 'ss', target: 'relay-lf-line' },
  { position: '2b', target: 'trail-lf-line' },
  { position: '1b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-3b' },
  { position: 'c', target: 'home' },
];

// Double down the right field line, bases empty: the play is at third
const DOUBLE_RF_LINE_EMPTY: PlayerMovement[] = [
  { position: 'rf', target: 'rf-corner' },
  { position: 'cf', target: 'rf' },
  { position: 'lf', target: 'backup-3b-deep' },
  { position: '2b', target: 'relay-rf-line' },
  { position: 'ss', target: 'trail-rf-line' },
  { position: '1b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-3b' },
  { position: 'c', target: 'home' },
];

// Double down the left field line, runner on first: the play is at third or home
const DOUBLE_LF_LINE_RUNNERS: PlayerMovement[] = [
  { position: 'lf', target: 'lf-corner' },
  { position: 'cf', target: 'lf' },
  { position: 'rf', target: 'backup-2b-right' },
  { position: 'ss', target: 'relay-lf-line' },
  { position: '2b', target: 'trail-lf-line' },
  { position: '1b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-3b-home' },
  { position: 'c', target: 'home' },
];

// Double to the left-center gap, runner on first
const DOUBLE_LC_GAP_RUNNERS: PlayerMovement[] = [
  { position: 'cf', target: 'lc-gap' },
  { position: 'lf', target: 'backup-lc' },
  { position: 'rf', target: '2base' },
  { position: 'ss', target: 'relay-lc' },
  { position: '2b', target: 'trail-lc' },
  { position: '1b', target: 'cutoff-cf-home' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-3b-home' },
  { position: 'c', target: 'home' },
];

// Double to the right-center gap, runner on first
const DOUBLE_RC_GAP_RUNNERS: PlayerMovement[] = [
  { position: 'cf', target: 'rc-gap' },
  { position: 'rf', target: 'backup-rc' },
  { position: 'lf', target: 'backup-3b-deep' },
  { position: '2b', target: 'relay-rc' },
  { position: 'ss', target: 'trail-rc' },
  { position: '1b', target: 'cutoff-rf-home' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-3b-home' },
  { position: 'c', target: 'home' },
];

// Double down the right field line, runner on first
const DOUBLE_RF_LINE_RUNNERS: PlayerMovement[] = [
  { position: 'rf', target: 'rf-corner' },
  { position: 'cf', target: 'rf' },
  { position: 'lf', target: 'backup-3b-deep' },
  { position: '2b', target: 'relay-rf-line' },
  { position: 'ss', target: 'trail-rf-line' },
  { position: '1b', target: 'cutoff-rf-home' },
  { position: '3b', target: '3base' },
  { position: 'p', target: 'backup-3b-home' },
  { position: 'c', target: 'home' },
];

// Fly ball to left, runner on third tagging up
const FLY_LF_R3: PlayerMovement[] = [
  { position: 'lf', target: 'lf-front' },
  { position: 'cf', target: 'lf' },
  { position: 'rf', target: 'backup-2b-right' },
  { position: '3b', target: 'cutoff-lf-home' },
  { position: 'ss', target: '3base' },
  { position: '2b', target: '2base' },
  { position: '1b', target: '1base' },
  { position: 'p', target: 'backup-home' },
  { position: 'c', target: 'home' },
];

// Pop fly to shallow right: the right fielder has priority (pitcher directs from the mound)
const POP_SHALLOW_RF: PlayerMovement[] = [
  { position: 'rf', target: 'shallow-rf' },
  { position: '2b', target: 'cutoff-rf-2b' },
  { position: 'cf', target: 'rf' },
  { position: 'ss', target: '2base' },
  { position: '1b', target: '1base' },
  { position: '3b', target: '3base' },
  { position: 'lf', target: 'backup-lf-foul' },
  { position: 'c', target: 'home' },
];

// Pop fly to shallow left: the left fielder has priority (pitcher directs from the mound)
const POP_SHALLOW_LF: PlayerMovement[] = [
  { position: 'lf', target: 'shallow-lf' },
  { position: 'ss', target: 'cutoff-lf-2b' },
  { position: 'cf', target: 'lf' },
  { position: '2b', target: '2base' },
  { position: '3b', target: '3base' },
  { position: '1b', target: '1base' },
  { position: 'rf', target: 'backup-2b-right' },
  { position: 'c', target: 'home' },
];

// Pop fly to shallow center: the center fielder has priority (pitcher directs from the mound)
const POP_SHALLOW_CF: PlayerMovement[] = [
  { position: 'cf', target: 'shallow-cf' },
  { position: 'ss', target: '2base' },
  { position: '2b', target: 'cutoff-rf-2b' },
  { position: 'lf', target: 'backup-cf-left' },
  { position: 'rf', target: 'backup-cf-right' },
  { position: '1b', target: '1base' },
  { position: '3b', target: '3base' },
  { position: 'c', target: 'home' },
];

// Wheel play: shortstop covers third, center fielder covers second
const WHEEL_PLAY: PlayerMovement[] = [
  { position: '3b', target: 'bunt-3b' },
  { position: '1b', target: 'bunt-1b-inside' },
  { position: 'p', target: 'bunt-3b-inside' },
  { position: 'ss', target: '3base' },
  { position: '2b', target: '1base' },
  { position: 'c', target: 'home' },
  { position: 'cf', target: '2base' },
  { position: 'lf', target: 'backup-lf-foul' },
  { position: 'rf', target: 'backup-rf-foul' },
];

// Wheel play fake: everyone moves as if the wheel is on, the pitcher throws to second
const WHEEL_FAKE: PlayerMovement[] = [
  { position: '2b', target: '2base' },
  { position: 'ss', target: '3base' },
  { position: '3b', target: 'bunt-3b' },
  { position: '1b', target: 'bunt-1b' },
  { position: 'c', target: 'home' },
  { position: 'cf', target: 'cf-front' },
  { position: 'lf', target: 'backup-cf-left' },
  { position: 'rf', target: 'backup-cf-right' },
];

/**
 * Starter dataset: 60 carefully curated baseball/softball scenarios
 * covering common high-school and college situational decisions.
 * 
 * Focus: Fielding decisions, base running awareness, cutoff/relay assignments.
 * Both sports, mixed difficulty levels.
 */
export const STARTER_DATASET: ScenarioPack = {
  version: 2,
  scenarios: [
    // ========== BASEBALL: Bases Empty ==========
    {
      id: 'baseball-001',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'bases-empty',
      title: 'Grounder to Shortstop, Bases Empty',
      description:
        'Runners on base are empty. Batter hits a hard grounder to the shortstop. The batter is running hard down the line.',
      outs: 1,
      runners: [],
      question: 'Where should the shortstop throw the ball?',
      best: {
        id: 'baseball-001-best',
        label: 'Throw to first base for the out',
        description: 'Quick throw to first base records the out cleanly.',
        coaching_cue:
          'With bases empty, the standard play is a routine ground out at first. Fast, efficient.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'baseball-001-ok',
        label: 'Throw to second base if needed',
        description: 'Relay to second if the first baseman is out of position.',
        coaching_cue: 'Only if first baseman is pulled off the bag or moved away.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      bad: {
        id: 'baseball-001-bad',
        label: 'Throw to home plate',
        description: 'No runners on base, this makes no sense.',
        coaching_cue: 'Always identify runners first. Home plate is empty—no play there.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
        },
      },
      difficulty: 'easy',
    },

    {
      id: 'baseball-002',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'cf',
      category: 'bases-empty',
      title: 'Fly Ball to Center Field, Bases Empty',
      description:
        'Fly ball to center field, shallow enough to be catchable. No runners on base. Two outs.',
      outs: 2,
      runners: [],
      question: 'What is the priority after the catch?',
      best: {
        id: 'baseball-002-best',
        label: 'Make the catch, game over',
        description: 'Catch the ball for the third out and the inning is done.',
        coaching_cue: 'With two outs and bases empty, this is your job: get the out.',
        animation: {
          ballStart: 'home',
          ballEnd: 'cf',
        },
      },
      ok: {
        id: 'baseball-002-ok',
        label: 'Make the catch, then throw to second',
        description: 'Not necessary, but safe.',
        coaching_cue:
          'Extra throw is not wrong, just unnecessary when the inning is already over.',
        animation: {
          ballStart: 'cf',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      bad: {
        id: 'baseball-002-bad',
        label: 'Let it fall, try to get a double play',
        description: 'No runners on—impossible to double anyone up.',
        coaching_cue: 'Always evaluate runners. No runners = no double play. Make the catch.',
        animation: {
          ballStart: 'home',
          ballEnd: 'cf',
        },
      },
      difficulty: 'easy',
    },

    // ========== BASEBALL: Runner on 1st ==========
    {
      id: 'baseball-003',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'runner-1b',
      title: 'Double Play Ball, Runner on First',
      description:
        'Runner on first base, one out. Batter hits a ground ball to the shortstop. Classic double play opportunity.',
      outs: 1,
      runners: ['1b'],
      question: 'Where is your first throw?',
      best: {
        id: 'baseball-003-best',
        label: 'Throw to second base for the force out',
        description: 'Get the lead runner, then second baseman throws to first for the double.',
        coaching_cue:
          'Force play at second. Quick feet, accurate throw. Let the relay complete the DP.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      ok: {
        id: 'baseball-003-ok',
        label: 'Throw directly to first base',
        description: 'Gets one out but misses the double play.',
        coaching_cue:
          'Acceptable if you cannot reach second cleanly. But always try for the DP.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'baseball-003-bad',
        label: 'Throw to home plate',
        description: 'Wrong—the runner is not advancing toward home.',
        coaching_cue: 'Bases occupied rule: force play is at the base the runner must vacate.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'baseball-004',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'lf',
      category: 'runner-1b',
      title: 'Fly Ball to Left Field, Runner on First',
      description:
        'Runner on first, one out. Fly ball to left field. It is a deep fly, but catchable. Runner cannot advance far.',
      outs: 1,
      runners: ['1b'],
      question: 'After you catch the ball, where do you throw?',
      best: {
        id: 'baseball-004-best',
        label: 'Throw to second base',
        description:
          'Prevents the runner from advancing. Gets the second out if he tries to tag up.',
        coaching_cue:
          'Deep fly = runner tags up and advances. Throw to the base he is advancing to.',
        animation: {
          ballStart: 'lf',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      ok: {
        id: 'baseball-004-ok',
        label: 'Throw to the cutoff man',
        description: 'Relay to a cutoff man is also acceptable.',
        coaching_cue: 'If you do not have a clear line to second, use the cutoff.',
        animation: {
          ballStart: 'lf',
          ballEnd: 'ss',
        },
      },
      bad: {
        id: 'baseball-004-bad',
        label: 'Throw directly to home plate',
        description: 'Runner is on first, not trying to score on this fly ball.',
        coaching_cue: 'Identify the runner advance path. He is going to second, not home.',
        animation: {
          ballStart: 'lf',
          ballEnd: 'home',
        },
      },
      difficulty: 'medium',
    },

    // ========== BASEBALL: Runners on 1st & 3rd ==========
    {
      id: 'baseball-005',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'ss',
      category: 'runners-1b-3b',
      title: 'Grounder to Shortstop, Runners on 1st & 3rd, Two Outs',
      description:
        'Runners on first and third, two outs. Grounder to the shortstop. Force play at home plate.',
      outs: 2,
      runners: ['1b', '3b'],
      question: 'Where is the priority throw?',
      best: {
        id: 'baseball-005-best',
        label: 'Throw to first base for the force out and end the inning',
        description: 'With two outs, the third out anywhere ends the inning. First is easiest.',
        coaching_cue:
          'Two outs: any force out wins. Runner on third cannot score on a force at first.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'baseball-005-ok',
        label: 'Throw to home plate to try to get the runner',
        description: 'Gets the run, but riskier if the throw is not perfect.',
        coaching_cue:
          'Home play works if you have a clear throw. But with two outs, first is safer.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
        },
      },
      bad: {
        id: 'baseball-005-bad',
        label: 'Throw to second base',
        description: 'No force play at second with a runner already on first. Bad decision.',
        coaching_cue:
          'Runner on first means no force at second. Runner must be tagged. Avoid this.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      difficulty: 'hard',
    },

    {
      id: 'baseball-006',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'cf',
      category: 'runners-1b-3b',
      title: 'Fly Ball to Center, Runners on 1st & 3rd',
      description:
        'Runners on first and third, one out. Fly ball to center field (deep). Runner on third tags up.',
      outs: 1,
      runners: ['1b', '3b'],
      question: 'After the catch, where do you throw?',
      best: {
        id: 'baseball-006-best',
        label: 'Throw to home plate',
        description: 'Runner on third tags and scores. Throw to catcher or cutoff for home.',
        coaching_cue: 'Sac fly: runner on third scores on the out. Prevent the run with a strong throw.',
        animation: {
          ballStart: 'cf',
          ballEnd: 'home',
          playerMovements: [{ position: 'ss', target: 'p' }],
        },
      },
      ok: {
        id: 'baseball-006-ok',
        label: 'Throw to second base',
        description: 'Stops the runner on first from advancing, but allows run to score.',
        coaching_cue:
          'Acceptable if you cannot reach home safely. But prioritize home with a runner there.',
        animation: {
          ballStart: 'cf',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      bad: {
        id: 'baseball-006-bad',
        label: 'Throw to third base (no one is there)',
        description: 'Illogical throw. No runner is going to third.',
        coaching_cue: 'Base awareness: identify occupied bases and likely advance routes.',
        animation: {
          ballStart: 'cf',
          ballEnd: '3base',
        },
      },
      difficulty: 'medium',
    },

    // ========== BASEBALL: Bases Loaded ==========
    {
      id: 'baseball-007',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'c',
      category: 'bases-loaded',
      title: 'Pop-up Behind Home Plate, Bases Loaded',
      description:
        'Bases loaded, one out. Pop-up behind home plate, catchable by the catcher. This is a fair ball.',
      outs: 1,
      runners: ['1b', '2b', '3b'],
      question: 'What is the catcher\'s play?',
      best: {
        id: 'baseball-007-best',
        label: 'Catch the pop-up for the out',
        description: 'Pop-up is an out. All runners can tag up and potentially score.',
        coaching_cue: 'Catch the ball. Let runners tag and advance. Do not throw for a tag-up.',
        animation: {
          ballStart: 'home',
          ballEnd: 'c',
        },
      },
      ok: {
        id: 'baseball-007-ok',
        label: 'Catch the ball and throw to first for a double play',
        description: 'Possible if runners do not advance.',
        coaching_cue:
          'Only if infielder is in position for a relay. Not ideal, but not wrong.',
        animation: {
          ballStart: 'c',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'baseball-007-bad',
        label: 'Let it drop, try to get a force play',
        description: 'Infield fly rule: must be called. You cannot intentionally drop it.',
        coaching_cue:
          'Infield fly is called by the umpire. You must make the effort to catch it.',
        animation: {
          ballStart: 'home',
          ballEnd: 'home',
        },
      },
      difficulty: 'hard',
    },

    // ========== SOFTBALL: Runner on 2nd ==========
    {
      id: 'softball-001',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'ss',
      category: 'runner-2b',
      title: 'Grounder to Shortstop, Runner on Second',
      description:
        'Runner on second base, no outs. Grounder to the shortstop. First base is unoccupied.',
      outs: 0,
      runners: ['2b'],
      question: 'What is the best play?',
      best: {
        id: 'softball-001-best',
        label: 'Throw to first base for the out',
        description: 'Get the sure out on the batter. The only force play available.',
        coaching_cue:
          'With no runner on first, there is no force at third. The batter running to first is your only force play.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'softball-001-ok',
        label: 'Look the runner back, then throw to first',
        description: 'Freeze the runner at second, then get the out at first.',
        coaching_cue: 'Good awareness. Keep the runner at second and take the sure out.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'softball-001-bad',
        label: 'Throw to third base for a force out',
        description: 'There is no force at third. Runner would need to be tagged.',
        coaching_cue: 'No force exists at third when first base is empty. Runner on second is not forced to advance.',
        animation: {
          ballStart: 'ss',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'softball-002',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'p',
      category: 'runners-1b-2b',
      title: 'Bunted Ball, Runners on 1st & 2nd',
      description:
        'Runners on first and second (no outs). Excellent bunt down the first base line. Pitcher fields it with body facing first base.',
      outs: 0,
      runners: ['1b', '2b'],
      question: 'What is the best play?',
      best: {
        id: 'softball-002-best',
        label: 'Throw to first base for the sure out',
        description: 'Get the guaranteed out. No runs scored, runners advance to 2nd and 3rd.',
        coaching_cue:
          'Take what the offense gives you. Body facing 1st, ball bunted away from 3rd - the sure out at first is the smart play. Don\'t risk bases loaded with no outs.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '1base',
          playerMovements: [
            { position: 'p', target: 'bunt-1b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
          ],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      ok: {
        id: 'softball-002-ok',
        label: 'Throw to third base for the lead runner',
        description: 'Aggressive play, but low percentage. Requires perfect throw with body turned away.',
        coaching_cue: 'Only attempt if you have exceptional time and 3B is covering. High risk of everyone being safe.',
        animation: {
          ballStart: 'p',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
        },
      },
      bad: {
        id: 'softball-002-bad',
        label: 'Hesitate and hold the ball',
        description: 'Everyone is safe. The bunt worked perfectly.',
        coaching_cue: 'Make a decision and execute. Hesitation gives the offense exactly what they wanted - runners advancing with no outs.',
        animation: {
          ballStart: 'p',
          ballEnd: 'p',
        },
      },
      difficulty: 'hard',
    },

    // ========== SOFTBALL: Bases Empty ==========
    {
      id: 'softball-003',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'lf',
      category: 'bases-empty',
      title: 'Line Drive to Left Field, Bases Empty',
      description:
        'Line drive to left field, bases empty, two outs. Clean line drive, catchable for an out.',
      outs: 2,
      runners: [],
      question: 'What is the left fielder\'s priority?',
      best: {
        id: 'softball-003-best',
        label: 'Catch the ball for the third out',
        description: 'Make the catch and the inning is over.',
        coaching_cue: 'Two outs, bases empty: the only play that matters is the catch.',
        animation: {
          ballStart: 'home',
          ballEnd: 'lf',
        },
      },
      ok: {
        id: 'softball-003-ok',
        label: 'Catch the ball and relay to second',
        description: 'Unnecessary, but safe.',
        coaching_cue: 'Extra throw is not harmful. But not needed when the inning is already over.',
        animation: {
          ballStart: 'lf',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      bad: {
        id: 'softball-003-bad',
        label: 'Let it bounce, try to get a force out',
        description: 'Bases are empty. No force play is possible.',
        coaching_cue: 'No runners on base = no force play. Catch the line drive.',
        animation: {
          ballStart: 'home',
          ballEnd: 'lf',
        },
      },
      difficulty: 'easy',
    },

    {
      id: 'softball-004',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: '3b',
      category: 'double-play-ball',
      title: 'Grounder to Third, Runner on First (Potential DP)',
      description:
        'Runner on first, one out. Hard grounder to third base. This is a classic double play ball.',
      outs: 1,
      runners: ['1b'],
      question: 'Where is the first throw?',
      best: {
        id: 'softball-004-best',
        label: 'Throw to second base for the force',
        description: 'Get the lead runner at second, allow the relay for a double play.',
        coaching_cue:
          'Quick throw to second baseman covering the bag. SS backs up behind third in case the ball gets by.',
        animation: {
          ballStart: '3b',
          ballEnd: '2base',
          playerMovements: [
            { position: '2b', target: '2base' },
            { position: 'ss', target: 'backup-3b' },
          ],
        },
      },
      ok: {
        id: 'softball-004-ok',
        label: 'Throw to first base for the out',
        description: 'Gets one out, no DP, but safe.',
        coaching_cue: 'If the double play is not available, first is acceptable.',
        animation: {
          ballStart: '3b',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'softball-004-bad',
        label: 'Throw to home plate',
        description: 'No runner is advancing toward home. Wrong read.',
        coaching_cue: 'Identify runners and their advance paths. Runner on first goes to second.',
        animation: {
          ballStart: '3b',
          ballEnd: 'home',
        },
      },
      difficulty: 'hard',
    },

    // ========== ADDITIONAL SCENARIOS (to reach ~50) ==========
    {
      id: 'baseball-008',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'rf',
      category: 'throwing-accuracy',
      title: 'Single to Right Field, Runner on First',
      description:
        'Runner on first, one out. Single to right field. The runner is rounding second and trying for third. The shortstop is your cutoff, lined up between you and third base.',
      outs: 1,
      runners: ['1b'],
      ballLocation: 'rf-front',
      question: 'Where do you throw the ball?',
      best: {
        id: 'baseball-008-best',
        label: 'Throw toward third base, low and through the shortstop (your cutoff)',
        description:
          'The lead runner is the one to stop. A low throw on line with third gives the team a play there.',
        coaching_cue:
          'Runner on first and a single to right: the throw goes toward third. Hit the cutoff in the chest. He lets it go for the play at third, or cuts it to hold the batter at first.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: '3base',
          playerMovements: SINGLE_RF_R1,
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'baseball-008-ok',
        label: 'Throw to second base',
        description:
          'Keeps the batter at first, but the lead runner takes third without a throw.',
        coaching_cue:
          'Second base is the right throw only when you have no chance at third. Throw ahead of the lead runner first.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: '2base',
          playerMovements: SINGLE_RF_R1,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'baseball-008-bad',
        label: 'Hold the ball and make no throw',
        description: 'The lead runner takes third, and the batter may take second behind him.',
        coaching_cue:
          'Get the ball in fast. Field it, set your feet, and throw to the cutoff lined up with third.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: 'rf-front',
          playerMovements: SINGLE_RF_R1,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'baseball-009',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'c',
      category: 'cutoff-relay',
      title: 'Cutoff Assignment on a Single to Right',
      description:
        'Runner on second base, one out. Single to right field and the runner is trying to score. You are the catcher.',
      outs: 1,
      runners: ['2b'],
      ballLocation: 'rf-front',
      question: 'Where should the catcher position himself?',
      best: {
        id: 'baseball-009-best',
        label: 'Stay at home plate and direct the first baseman, who is the cutoff',
        description:
          'Home plate is never left open with a runner coming home. The first baseman lines up between right field and the plate.',
        coaching_cue:
          'Line up the cutoff with your voice ("left", "right"). Then call "Cut!" or say nothing and let the throw come through to you.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: 'home',
          playerMovements: SINGLE_RF_R2,
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      ok: {
        id: 'baseball-009-ok',
        label: 'Stay at home plate, but leave the cutoff calls to the infielders',
        description:
          'Right spot, but the first baseman cannot see the runner. Without your call he has to guess whether to cut the throw.',
        coaching_cue:
          'The catcher sees the whole play. Home plate is yours, and so are the calls.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: 'home',
          playerMovements: SINGLE_RF_R2,
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      bad: {
        id: 'baseball-009-bad',
        label: 'Move up toward the pitcher\'s mound to be the cutoff yourself',
        description:
          'Home plate is left open and the runner scores without a play. The cutoff on this throw is the first baseman.',
        coaching_cue:
          'The catcher is never the cutoff. Stay home and let the first baseman line up the throw.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: 'p',
          playerMovements: teamMoves(SINGLE_RF_R2, [{ position: 'c', target: 'p' }]),
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      difficulty: 'hard',
    },

    {
      id: 'softball-005',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'ss',
      category: 'situational-awareness',
      title: 'Infield Pop-up Between Short and Second, Runners on 1st & 2nd',
      description:
        'Runners on first and second (one out). Pop-up in the infield between short and second. Who calls for the ball?',
      outs: 1,
      runners: ['1b', '2b'],
      question: 'Who should call for and catch this ball?',
      best: {
        id: 'softball-005-best',
        label: 'The second baseman calls and catches it',
        description:
          'Second baseman has the best angle and can make the throw for a double play.',
        coaching_cue:
          'Second baseman backs up the middle. Call early, call loud. Take the infield fly out.',
        animation: {
          ballStart: 'home',
          ballEnd: '2b',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      ok: {
        id: 'softball-005-ok',
        label: 'Shortstop calls for it',
        description: 'Shortstop can make the play, but second has the better angle.',
        coaching_cue: 'If second does not call, shortstop should. But defer to second.',
        animation: {
          ballStart: 'home',
          ballEnd: 'ss',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      bad: {
        id: 'softball-005-bad',
        label: 'No one calls for it and it drops',
        description: 'Miscommunication results in runners advancing.',
        coaching_cue:
          'Communication is key. A loud call prevents collisions and errors. Own the pop-up.',
        animation: {
          ballStart: 'home',
          ballEnd: '2base',
        },
      },
      difficulty: 'hard',
    },

    {
      id: 'baseball-010',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: '2b',
      category: 'bases-empty',
      title: 'Slow Roller to Second Base, Bases Empty',
      description:
        'Slow roller to second base, bases empty, no outs. You are the second baseman. Clean up the play.',
      outs: 0,
      runners: [],
      question: 'What is the best play?',
      best: {
        id: 'baseball-010-best',
        label: 'Charge and field it, throw to first for the out',
        description: 'Quick feet, fast to the ball, accurate throw to first.',
        coaching_cue:
          'Charge the roller. Get in front of it. Make the throw cleanly. Routine ground out.',
        animation: {
          ballStart: '2b',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'baseball-010-ok',
        label: 'Let it roll, hope it goes foul',
        description: 'Passive approach, hoping the ball rolls out of play.',
        coaching_cue: 'Do not rely on luck. Be aggressive and make the play yourself.',
        animation: {
          ballStart: 'home',
          ballEnd: '2b',
        },
      },
      bad: {
        id: 'baseball-010-bad',
        label: 'Throw to second base (no one there)',
        description: 'Irrational throw. The batter is running to first.',
        coaching_cue: 'Bases occupied: identify where the runner must go. First base is the play.',
        animation: {
          ballStart: '2b',
          ballEnd: '2base',
        },
      },
      difficulty: 'easy',
    },

    // ========== NEW SCENARIOS: Runner on Third ==========
    {
      id: 'baseball-011',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'runner-3b',
      title: 'Grounder to Short, Runner on Third, Less Than Two Outs',
      description:
        'Runner on third base only, one out. Ground ball hit to the shortstop. Runner is holding at third.',
      outs: 1,
      runners: ['3b'],
      question: 'Where should the shortstop throw?',
      best: {
        id: 'baseball-011-best',
        label: 'Throw to first base for the out',
        description: 'Get the sure out at first. Runner on third cannot score on this play.',
        coaching_cue:
          'With runner on third holding, take the guaranteed out at first. Do not force a play at home.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'baseball-011-ok',
        label: 'Check the runner, then throw to first',
        description: 'Quick glance keeps runner honest, still get the out.',
        coaching_cue: 'Good awareness to check the runner, but do not hesitate too long.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'baseball-011-bad',
        label: 'Throw home immediately',
        description: 'Runner is not advancing. No play at home.',
        coaching_cue: 'Read the runner. If he is holding, there is no play at home. Take the out at first.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'baseball-012',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: '3b',
      category: 'runner-3b',
      title: 'Squeeze Bunt, Runner on Third',
      description:
        'Runner on third, one out. Batter squares to bunt. The ball is bunted toward third base. Runner breaks for home.',
      outs: 1,
      runners: ['3b'],
      question: 'What is the third baseman\'s play?',
      best: {
        id: 'baseball-012-best',
        label: 'Field and throw home to get the runner',
        description: 'Stop the run from scoring. This is a suicide squeeze.',
        coaching_cue:
          'On a squeeze, the priority is preventing the run. Quick throw home if you have a play.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: 'home',
          playerMovements: [{ position: '3b', target: 'bunt-3b' }],
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      ok: {
        id: 'baseball-012-ok',
        label: 'Field and throw to first for the out',
        description: 'Get the sure out, but the run scores.',
        coaching_cue: 'If the throw home is not clean, take the out at first. One run is better than bases loaded.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [{ position: '3b', target: 'bunt-3b' }],
        },
      },
      bad: {
        id: 'baseball-012-bad',
        label: 'Hold the ball and watch',
        description: 'Both runner scores and batter reaches safely.',
        coaching_cue: 'Never freeze on a squeeze. Make a decision and execute.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '3b',
        },
      },
      difficulty: 'hard',
    },

    // ========== NEW SCENARIOS: Runners on Second and Third ==========
    {
      id: 'baseball-013',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'runners-2b-3b',
      title: 'Grounder to Short, Runners on 2nd & 3rd, One Out',
      description:
        'Runners on second and third, one out. Ground ball to the shortstop. Infield is playing in to cut off the run.',
      outs: 1,
      runners: ['2b', '3b'],
      question: 'Where is the priority throw?',
      best: {
        id: 'baseball-013-best',
        label: 'Throw home to cut off the run',
        description: 'With infield in, the priority is preventing the run from scoring.',
        coaching_cue:
          'Infield in means run prevention is the priority. Quick throw home if you have a play on the runner.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      ok: {
        id: 'baseball-013-ok',
        label: 'Throw to first for the sure out',
        description: 'Gets an out but allows the run to score.',
        coaching_cue: 'Acceptable if the throw home is not clean. But understand a run will score.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'baseball-013-bad',
        label: 'Throw to third base',
        description: 'Runner has already left third. No play there.',
        coaching_cue: 'Third base is empty once the runner breaks. Read the play correctly.',
        animation: {
          ballStart: 'ss',
          ballEnd: '3base',
        },
      },
      difficulty: 'hard',
    },

    {
      id: 'baseball-014',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'cf',
      category: 'runners-2b-3b',
      title: 'Fly Ball to Center, Runners on 2nd & 3rd, One Out',
      description:
        'Runners on second and third, one out. Deep fly ball to center field. Both runners tag up.',
      outs: 1,
      runners: ['2b', '3b'],
      question: 'After the catch, where do you throw?',
      best: {
        id: 'baseball-014-best',
        label: 'Throw to home plate',
        description: 'Try to get the runner tagging from third.',
        coaching_cue:
          'Runner on third is the lead runner and will score if you do not throw home. Make a strong, accurate throw.',
        animation: {
          ballStart: 'cf',
          ballEnd: 'home',
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      ok: {
        id: 'baseball-014-ok',
        label: 'Throw to third base',
        description: 'Try to get the runner advancing from second.',
        coaching_cue: 'If the run is conceded, you can try for the out at third on the trailing runner.',
        animation: {
          ballStart: 'cf',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
          runnerMovements: [{ from: '2b', to: '3b' }],
        },
      },
      bad: {
        id: 'baseball-014-bad',
        label: 'Throw to second base',
        description: 'No runner is going to second. Wasted throw.',
        coaching_cue: 'Read the runners. Both are advancing toward home, not retreating.',
        animation: {
          ballStart: 'cf',
          ballEnd: '2base',
        },
      },
      difficulty: 'medium',
    },

    // ========== NEW SCENARIOS: Runners on First and Second ==========
    {
      id: 'baseball-015',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: '3b',
      category: 'runners-1b-2b',
      title: 'Grounder to Third, Runners on 1st & 2nd, No Outs',
      description:
        'Runners on first and second, no outs. Sharp grounder to third base. Classic bunt/DP situation.',
      outs: 0,
      runners: ['1b', '2b'],
      question: 'Where is the best throw?',
      best: {
        id: 'baseball-015-best',
        label: 'Step on third and throw to first for double play',
        description: 'Force at third, then relay to first for the double play.',
        coaching_cue:
          'With runners on first and second, you have a force at third. Step on the bag and complete the DP.',
        animation: {
          ballStart: '3b',
          ballEnd: '3base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'baseball-015-ok',
        label: 'Throw to second base for the force',
        description: 'Gets one out and starts a potential DP through second.',
        coaching_cue: 'Alternative DP route. Works but stepping on third is more direct.',
        animation: {
          ballStart: '3b',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      bad: {
        id: 'baseball-015-bad',
        label: 'Throw directly to first',
        description: 'Only gets one out, runners advance to second and third.',
        coaching_cue: 'With force plays available at multiple bases, maximize outs. Do not settle for one.',
        animation: {
          ballStart: '3b',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      difficulty: 'medium',
    },

    // ========== NEW SCENARIOS: Bases Loaded Additional ==========
    {
      id: 'baseball-016',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'ss',
      category: 'bases-loaded',
      title: 'Grounder to Short, Bases Loaded, Two Outs',
      description:
        'Bases loaded, two outs. Ground ball to the shortstop. Any force out ends the inning.',
      outs: 2,
      runners: ['1b', '2b', '3b'],
      question: 'Where should you throw?',
      best: {
        id: 'baseball-016-best',
        label: 'Throw to second base for the force',
        description: 'Shortest throw, highest percentage. Ends the inning.',
        coaching_cue:
          'With two outs and bases loaded, any force ends it. Second base is the closest and safest throw.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      ok: {
        id: 'baseball-016-ok',
        label: 'Throw to third base for the force',
        description: 'Gets the out, but longer throw than second.',
        coaching_cue: 'Still ends the inning, just a slightly longer throw. Acceptable.',
        animation: {
          ballStart: 'ss',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
        },
      },
      bad: {
        id: 'baseball-016-bad',
        label: 'Throw home',
        description: 'Longest throw with highest risk of error.',
        coaching_cue: 'Home is the longest throw. Why risk it when second is so close?',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'baseball-017',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: '1b',
      category: 'bases-loaded',
      title: 'Grounder to First, Bases Loaded, No Outs',
      description:
        'Bases loaded, no outs. Sharp grounder hit directly to the first baseman. Multiple force plays available.',
      outs: 0,
      runners: ['1b', '2b', '3b'],
      question: 'What is the first baseman\'s best play?',
      best: {
        id: 'baseball-017-best',
        label: 'Step on first, then throw home for double play',
        description: 'Remove the force at home, then tag the runner trying to score.',
        coaching_cue:
          'Step on first for the force, eliminating the runner behind you. Then throw home where catcher can tag the runner.',
        animation: {
          ballStart: '1b',
          ballEnd: '1base',
          playerMovements: [{ position: 'c', target: 'home' }],
        },
      },
      ok: {
        id: 'baseball-017-ok',
        label: 'Throw home for the force, then back to first',
        description: 'Gets the home-to-first double play.',
        coaching_cue: 'Works, but stepping on first yourself is more reliable.',
        animation: {
          ballStart: '1b',
          ballEnd: 'home',
        },
      },
      bad: {
        id: 'baseball-017-bad',
        label: 'Throw to second for the 3-6-3 double play',
        description: 'Overly complicated. Allows runner on third to score.',
        coaching_cue: 'Do not ignore the run. First-to-home DP prevents the run and gets two outs.',
        animation: {
          ballStart: '1b',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      difficulty: 'hard',
    },

    // ========== NEW SOFTBALL SCENARIOS ==========
    {
      id: 'softball-006',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'rf',
      category: 'runner-3b',
      title: 'Fly Ball to Right, Runner on Third, Less Than Two Outs',
      description:
        'Runner on third, one out. Fly ball to right field. The runner will tag up and try to score.',
      outs: 1,
      runners: ['3b'],
      question: 'After catching the ball, where do you throw?',
      best: {
        id: 'softball-006-best',
        label: 'Throw home to get the tagging runner',
        description: 'Strong throw to home plate to beat the runner.',
        coaching_cue:
          'Sac fly situation. Runner tags and goes. Your job is to make an accurate throw home.',
        animation: {
          ballStart: 'rf',
          ballEnd: 'home',
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      ok: {
        id: 'softball-006-ok',
        label: 'Throw to the cutoff (second baseman)',
        description: 'Use the cutoff if you cannot make a direct throw home.',
        coaching_cue: 'If arm strength is not there, hit the cutoff and let them relay.',
        animation: {
          ballStart: 'rf',
          ballEnd: '2b',
          playerMovements: [{ position: '2b', target: 'p' }],
        },
      },
      bad: {
        id: 'softball-006-bad',
        label: 'Hold the ball',
        description: 'Runner scores easily with no challenge.',
        coaching_cue: 'Always challenge the runner. Make them prove they can beat your throw.',
        animation: {
          ballStart: 'rf',
          ballEnd: 'rf',
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'softball-007',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'c',
      category: 'runners-2b-3b',
      title: 'Passed Ball, Runners on 2nd & 3rd',
      description:
        'Runners on second and third, one out. Pitch gets past the catcher. Both runners advance.',
      outs: 1,
      runners: ['2b', '3b'],
      question: 'What is the catcher\'s priority?',
      best: {
        id: 'softball-007-best',
        label: 'Retrieve ball, throw to pitcher covering home',
        description: 'Try to get the runner from third if there is a play.',
        coaching_cue:
          'On a passed ball, retrieve quickly. If you have a play at home, take it. Pitcher should cover.',
        animation: {
          ballStart: 'c',
          ballEnd: 'home',
          playerMovements: [{ position: 'p', target: 'home' }],
        },
      },
      ok: {
        id: 'softball-007-ok',
        label: 'Retrieve ball and hold',
        description: 'Concede the run if no play is available.',
        coaching_cue: 'If the throw is not there, eat the ball. Do not compound the error.',
        animation: {
          ballStart: 'c',
          ballEnd: 'c',
        },
      },
      bad: {
        id: 'softball-007-bad',
        label: 'Throw to third base',
        description: 'Runner from third is going home, not back to third.',
        coaching_cue: 'Read the runners. Third is vacated—no play there.',
        animation: {
          ballStart: 'c',
          ballEnd: '3base',
        },
      },
      difficulty: 'hard',
    },

    {
      id: 'softball-008',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'ss',
      category: 'bases-loaded',
      title: 'Line Drive to Short, Bases Loaded, One Out',
      description:
        'Bases loaded, one out. Line drive caught by the shortstop. Runners frozen on bases.',
      outs: 1,
      runners: ['1b', '2b', '3b'],
      question: 'After catching the line drive, what do you do?',
      best: {
        id: 'softball-008-best',
        label: 'Step on second base for the unassisted double play',
        description: 'Runner on second cannot get back. Easy double play.',
        coaching_cue:
          'Line drive freezes runners. Step on second to double off the runner who left early.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
        },
      },
      ok: {
        id: 'softball-008-ok',
        label: 'Throw to third base to double off the runner',
        description: 'Gets the double play, but requires a throw.',
        coaching_cue: 'Works, but stepping on second is easier if you are closer.',
        animation: {
          ballStart: 'ss',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
        },
      },
      bad: {
        id: 'softball-008-bad',
        label: 'Throw home',
        description: 'Runner on third was frozen and is safe. No play there.',
        coaching_cue: 'Runners freeze on line drives. Look for the double play, not the tag.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'softball-009',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '2b',
      category: 'runner-1b',
      title: 'Steal Attempt, Runner on First',
      description:
        'Runner on first, one out. The runner breaks for second on the pitch. Catcher throws to second.',
      outs: 1,
      runners: ['1b'],
      question: 'As the second baseman, what is your responsibility?',
      best: {
        id: 'softball-009-best',
        label: 'Cover second base and receive the throw',
        description: 'Standard coverage. Second baseman takes the throw on a steal.',
        coaching_cue:
          'On a steal to second from the right side, 2B typically covers. Get to the bag and make the tag.',
        animation: {
          ballStart: 'c',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      ok: {
        id: 'softball-009-ok',
        label: 'Let the shortstop cover while you back up',
        description: 'Coverage by SS works, but 2B should be primary.',
        coaching_cue: 'Communication is key. If SS calls it, back them up. But default is 2B covers.',
        animation: {
          ballStart: 'c',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      bad: {
        id: 'softball-009-bad',
        label: 'Stay in position, let the ball go through',
        description: 'No one covers. Runner takes the base easily.',
        coaching_cue: 'Someone must cover on a steal. Never let a base go undefended.',
        animation: {
          ballStart: 'c',
          ballEnd: 'cf',
        },
      },
      difficulty: 'easy',
    },

    {
      id: 'softball-010',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'lf',
      category: 'runners-1b-3b',
      title: 'Single to Left, Runners on 1st & 3rd',
      description:
        'Runners on first and third, one out. Clean single to left field. Runner on third scores easily.',
      outs: 1,
      runners: ['1b', '3b'],
      question: 'Where should the left fielder throw?',
      best: {
        id: 'softball-010-best',
        label: 'Throw to second base through the cutoff',
        description: 'Keep the trailing runner at first from taking second.',
        coaching_cue:
          'Run from third scores. Focus on the runner from first—do not let them take an extra base.',
        animation: {
          ballStart: 'lf',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      ok: {
        id: 'softball-010-ok',
        label: 'Throw home (even though runner scored)',
        description: 'Cut the ball home in case of a play on trailing runners.',
        coaching_cue: 'If another runner tries to advance home, be ready. But primary play is second.',
        animation: {
          ballStart: 'lf',
          ballEnd: 'home',
        },
      },
      bad: {
        id: 'softball-010-bad',
        label: 'Hold the ball in the outfield',
        description: 'Allows runners to take extra bases without challenge.',
        coaching_cue: 'Always get the ball back to the infield. Challenge every runner.',
        animation: {
          ballStart: 'lf',
          ballEnd: 'lf',
        },
      },
      difficulty: 'medium',
    },

    // ========== More Bases Empty Scenarios ==========
    {
      id: 'baseball-018',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: '3b',
      category: 'bases-empty',
      title: 'Bunt Down Third Base Line, Bases Empty',
      description:
        'Bases empty, no outs. Batter bunts the ball down the third base line. Ball is rolling fair.',
      outs: 0,
      runners: [],
      question: 'What is the third baseman\'s play?',
      best: {
        id: 'baseball-018-best',
        label: 'Field and throw to first for the out',
        description: 'Routine bunt fielding. Get the out at first.',
        coaching_cue:
          'Charge the bunt, field cleanly, and make an accurate throw to first. Routine play.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [{ position: '3b', target: 'bunt-3b' }],
        },
      },
      ok: {
        id: 'baseball-018-ok',
        label: 'Let the pitcher field it',
        description: 'Pitcher can make the play if closer.',
        coaching_cue: 'Communication matters. If pitcher has a better angle, let them take it.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [{ position: 'p', target: 'bunt-3b' }],
        },
      },
      bad: {
        id: 'baseball-018-bad',
        label: 'Let it roll hoping it goes foul',
        description: 'Ball may stay fair, batter reaches safely.',
        coaching_cue: 'Never gamble on foul balls. Field the ball and make the play.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: 'bunt-3b',
        },
      },
      difficulty: 'easy',
    },

    {
      id: 'baseball-019',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'cf',
      category: 'bases-empty',
      title: 'Gap Shot to Center, Bases Empty, Two Outs',
      description:
        'Bases empty, two outs. Ball hit in the gap between center and left field. Batter-runner rounding first hard.',
      outs: 2,
      runners: [],
      question: 'As the center fielder, what is your play?',
      best: {
        id: 'baseball-019-best',
        label: 'Field and throw to second through the cutoff',
        description: 'Hold the runner to a single if possible.',
        coaching_cue:
          'Get to the ball quickly, hit your cutoff man aligned to second. Keep it a single.',
        animation: {
          ballStart: 'cf',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      ok: {
        id: 'baseball-019-ok',
        label: 'Field and throw directly to second',
        description: 'Skip the cutoff if you have a strong, accurate arm.',
        coaching_cue: 'Direct throw works with a strong arm, but cutoff is safer.',
        animation: {
          ballStart: 'cf',
          ballEnd: '2base',
        },
      },
      bad: {
        id: 'baseball-019-bad',
        label: 'Lob the ball back to the infield',
        description: 'Runner takes second easily, maybe third.',
        coaching_cue: 'Urgency matters. Two outs means get outs, not allow extra bases.',
        animation: {
          ballStart: 'cf',
          ballEnd: 'ss',
        },
      },
      difficulty: 'medium',
    },

    {
      id: 'baseball-020',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'p',
      category: 'runner-2b',
      title: 'Comebacker to Pitcher, Runner on Second',
      description:
        'Runner on second, one out. Ground ball hit back to the pitcher. Runner holds at second.',
      outs: 1,
      runners: ['2b'],
      question: 'Where should the pitcher throw?',
      best: {
        id: 'baseball-020-best',
        label: 'Throw to first base for the out',
        description: 'Get the sure out. Runner is not advancing.',
        coaching_cue:
          'With runner holding at second, take the guaranteed out at first. Simple play.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'baseball-020-ok',
        label: 'Check the runner then throw to first',
        description: 'Quick glance keeps runner honest.',
        coaching_cue: 'Good awareness, but do not waste time. Get the out.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'baseball-020-bad',
        label: 'Throw to third base',
        description: 'No force at third. Runner would need to be tagged.',
        coaching_cue: 'No force exists at third with only a runner on second. Take the out at first.',
        animation: {
          ballStart: 'p',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
        },
      },
      difficulty: 'easy',
    },

    // ========== BUNT DEFENSE: Runner on 1st Base ==========
    // Full defensive coverage: 1B/3B/P/C crash, 2B covers 1st, SS covers 2nd,
    // RF backs up 1st (foul line), CF backs up 2B area, LF backs up 3rd (foul line)

    // Bunt to Third Base Side - 0 Outs
    {
      id: 'bunt-r1-3b-0out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '3b',
      category: 'bunt-defense',
      title: 'Bunt to 3B Side, Runner on 1st, No Outs',
      description:
        'Runner on first base, no outs. Sacrifice bunt is placed down the third base line. You are the third baseman charging the ball. 2B is covering first base.',
      outs: 0,
      runners: ['1b'],
      question: 'Where do you throw the ball?',
      best: {
        id: 'bunt-r1-3b-0out-best',
        label: 'Throw to first base for the out',
        description: 'Get the sure out at first. Runner advances to second.',
        coaching_cue:
          'TAKE THE OUT AT 1ST BASE! Going for the lead runner at second is fool\'s gold - you\'d be lucky to make that play 10% of the time. The 2B is covering first.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-3b-0out-ok',
        label: 'Let pitcher or catcher field it',
        description: 'If they have a better angle, defer to them.',
        coaching_cue:
          'As the 3B, you are the "General" on bunt plays. Call out who should field it based on who has the best play.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [
            { position: 'p', target: 'bunt-3b' },
            { position: '3b', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'bunt-r1-3b-0out-bad',
        label: 'Throw to second base for the lead runner',
        description: 'Extremely low percentage play. Both runners likely safe.',
        coaching_cue:
          'Don\'t even consider going for the lead runner at 2nd - it\'s fool\'s gold. You\'d be lucky to make that play 10% of the time. Take the sure out.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '2base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'medium',
    },

    // Bunt to Third Base Side - 1 Out
    {
      id: 'bunt-r1-3b-1out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '3b',
      category: 'bunt-defense',
      title: 'Bunt to 3B Side, Runner on 1st, One Out',
      description:
        'Runner on first base, one out. Sacrifice bunt down the third base line. You are the third baseman charging. Getting an out here is critical.',
      outs: 1,
      runners: ['1b'],
      question: 'Where do you throw?',
      best: {
        id: 'bunt-r1-3b-1out-best',
        label: 'Throw to first base for the out',
        description: 'Get the sure out. Now there are two outs with runner on second.',
        coaching_cue:
          'With one out, the sure out at first is even more valuable. Two outs changes everything - next batter must get a hit to score the runner.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-3b-1out-ok',
        label: 'Check runner then throw to first',
        description: 'Quick glance to freeze the runner, then get the out.',
        coaching_cue:
          'A quick look can keep the runner honest, but don\'t hesitate. Get the ball to first quickly.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'bunt-r1-3b-1out-bad',
        label: 'Throw to second for the force',
        description: 'Low percentage throw. Risk having everyone safe.',
        coaching_cue:
          'The throw to second is away from your momentum and difficult to execute. Take the sure out at first.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '2base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'medium',
    },

    // Bunt to Third Base Side - 2 Outs
    {
      id: 'bunt-r1-3b-2out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '3b',
      category: 'bunt-defense',
      title: 'Bunt to 3B Side, Runner on 1st, Two Outs',
      description:
        'Runner on first base, two outs. Batter bunts down the third base line (likely bunting for a hit). You charge and field cleanly.',
      outs: 2,
      runners: ['1b'],
      question: 'Where do you throw?',
      best: {
        id: 'bunt-r1-3b-2out-best',
        label: 'Throw to first for the third out',
        description: 'Get the out, inning over. Runner advancement doesn\'t matter.',
        coaching_cue:
          'With two outs, only the out matters. Get the batter at first and the inning is over. Don\'t overthink it.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      ok: {
        id: 'bunt-r1-3b-2out-ok',
        label: 'Throw to second for the force',
        description: 'Still ends the inning, but longer throw.',
        coaching_cue:
          'Either force out ends the inning. First is shorter and easier, but second works too.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '2base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      bad: {
        id: 'bunt-r1-3b-2out-bad',
        label: 'Hold the ball',
        description: 'Everyone is safe. Bunt succeeds.',
        coaching_cue:
          'With two outs you must get an out. Any hesitation lets the batter reach safely.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '3b',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-3b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'easy',
    },

    // Bunt to First Base Side - 0 Outs
    {
      id: 'bunt-r1-1b-0out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '1b',
      category: 'bunt-defense',
      title: 'Bunt to 1B Side, Runner on 1st, No Outs',
      description:
        'Runner on first base, no outs. Bunt is placed down the first base line. You are the first baseman charging. The second baseman is covering first base behind you.',
      outs: 0,
      runners: ['1b'],
      question: 'Where do you throw after fielding?',
      best: {
        id: 'bunt-r1-1b-0out-best',
        label: 'Throw to second baseman covering first',
        description: 'Get the sure out. Your momentum carries you toward home, so throw back to 1B.',
        coaching_cue:
          'The 2B has responsibility to cover 1st base on bunts. Field the ball and throw to the bag where 2B is waiting. Take the sure out!',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-1b-0out-ok',
        label: 'Let pitcher field it if he has better angle',
        description: 'Pitcher may have momentum toward first.',
        coaching_cue:
          'The 3B is the General and makes the call. If pitcher is in better position, let them take it.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '1base',
          playerMovements: [
            { position: 'p', target: 'bunt-1b' },
            { position: '1b', target: 'bunt-1b-inside' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'bunt-r1-1b-0out-bad',
        label: 'Throw to second base for the lead runner',
        description: 'Difficult throw against your momentum. High risk of error.',
        coaching_cue:
          'Your momentum is toward home plate, throwing to second is against your body. Take the sure out at first.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '2base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'medium',
    },

    // Bunt to First Base Side - 1 Out
    {
      id: 'bunt-r1-1b-1out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '1b',
      category: 'bunt-defense',
      title: 'Bunt to 1B Side, Runner on 1st, One Out',
      description:
        'Runner on first base, one out. Sacrifice bunt down the first base line. You are the first baseman. Getting an out puts you in great position.',
      outs: 1,
      runners: ['1b'],
      question: 'What is your play?',
      best: {
        id: 'bunt-r1-1b-1out-best',
        label: 'Field and throw to 2B covering first',
        description: 'Get the out at first. Two outs with runner on second.',
        coaching_cue:
          'With one out, the sure out is critical. Two outs means the runner on second must get a hit to score. Take the guaranteed out.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-1b-1out-ok',
        label: 'Flip to pitcher covering first',
        description: 'If pitcher beats you to the bag, give them the ball.',
        coaching_cue:
          'Communication is key. If pitcher is closer to the bag, a soft flip works. Either way, get the out at first.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: 'p', target: '1base' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: 'backup-1b' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'bunt-r1-1b-1out-bad',
        label: 'Throw to second for the force out',
        description: 'Risky throw. Miss it and both runners are safe.',
        coaching_cue:
          'Throwing to second against your momentum is high risk. If you miss, you have runners on first and second with still only one out.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '2base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'medium',
    },

    // Bunt to First Base Side - 2 Outs
    {
      id: 'bunt-r1-1b-2out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '1b',
      category: 'bunt-defense',
      title: 'Bunt to 1B Side, Runner on 1st, Two Outs',
      description:
        'Runner on first base, two outs. Batter bunts down the first base line (bunting for a hit). You charge and field the ball.',
      outs: 2,
      runners: ['1b'],
      question: 'What do you do?',
      best: {
        id: 'bunt-r1-1b-2out-best',
        label: 'Throw to 2B covering first for the out',
        description: 'Third out ends the inning.',
        coaching_cue:
          'With two outs, just get the out. Throw to whoever is covering first - typically the 2B. Inning over.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      ok: {
        id: 'bunt-r1-1b-2out-ok',
        label: 'Throw to second for the force',
        description: 'Still gets the third out.',
        coaching_cue:
          'Any force out ends it. Second is farther but still works if you have a clean throw.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '2base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      bad: {
        id: 'bunt-r1-1b-2out-bad',
        label: 'Hesitate and hold the ball',
        description: 'Batter reaches safely. Bunt for a hit succeeds.',
        coaching_cue:
          'Two outs - you must make a play. Any hesitation lets the batter reach. Be decisive.',
        animation: {
          ballStart: 'bunt-1b',
          ballEnd: '1b',
          playerMovements: [
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'easy',
    },

    // Bunt to Pitcher - 0 Outs
    {
      id: 'bunt-r1-p-0out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'p',
      category: 'bunt-defense',
      title: 'Bunt to Pitcher, Runner on 1st, No Outs',
      description:
        'Runner on first base, no outs. Bunt is placed directly in front of the mound. You are the pitcher and have the best angle on the ball.',
      outs: 0,
      runners: ['1b'],
      question: 'Where do you throw after fielding?',
      best: {
        id: 'bunt-r1-p-0out-best',
        label: 'Throw to first base for the out',
        description: 'Get the sure out. 2B is covering the bag.',
        coaching_cue:
          'As the pitcher, you likely have momentum toward first base. Take the sure out - don\'t try to be a hero and get the lead runner.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-p-0out-ok',
        label: 'Let catcher or 3B field if they call it',
        description: 'Defer if someone else has a better play.',
        coaching_cue:
          'Listen for the call from the 3B (the General). If catcher or corner infielder has it, clear out.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [
            { position: 'c', target: 'bunt-3b-inside' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'bunt-r1-p-0out-bad',
        label: 'Throw to second for the lead runner',
        description: 'Low percentage play. Risk both runners being safe.',
        coaching_cue:
          'Trying for the lead runner is fool\'s gold - 10% success rate. Take the guaranteed out at first every time.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'medium',
    },

    // Bunt to Pitcher - 1 Out
    {
      id: 'bunt-r1-p-1out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'p',
      category: 'bunt-defense',
      title: 'Bunt to Pitcher, Runner on 1st, One Out',
      description:
        'Runner on first base, one out. Sacrifice bunt placed in front of the mound. You field it cleanly as the pitcher.',
      outs: 1,
      runners: ['1b'],
      question: 'What is your throw?',
      best: {
        id: 'bunt-r1-p-1out-best',
        label: 'Throw to first base',
        description: 'Sure out at first. Two down with runner on second.',
        coaching_cue:
          'One out already - get the second. Two outs with runner on second is a much better situation than one out with runners on first and second.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-p-1out-ok',
        label: 'Flip to catcher if you\'re off balance',
        description: 'Catcher can relay to first if you can\'t make the throw.',
        coaching_cue:
          'If fielding puts you off balance toward home, a flip to the catcher who relays to first is acceptable.',
        animation: {
          ballStart: 'p',
          ballEnd: 'c',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      bad: {
        id: 'bunt-r1-p-1out-bad',
        label: 'Throw to second base',
        description: 'Risky throw that often results in no outs.',
        coaching_cue:
          'The throw to second is difficult and often rushed. Miss it and you get no outs. Take the sure thing.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'medium',
    },

    // Bunt to Pitcher - 2 Outs
    {
      id: 'bunt-r1-p-2out',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'p',
      category: 'bunt-defense',
      title: 'Bunt to Pitcher, Runner on 1st, Two Outs',
      description:
        'Runner on first base, two outs. Batter bunts for a base hit. Ball is in front of the mound. You field it as the pitcher.',
      outs: 2,
      runners: ['1b'],
      question: 'Where do you throw?',
      best: {
        id: 'bunt-r1-p-2out-best',
        label: 'Throw to first for the third out',
        description: 'End the inning with the out at first.',
        coaching_cue:
          'Two outs - just end it. Get the ball to first and the inning is over. Don\'t complicate it.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      ok: {
        id: 'bunt-r1-p-2out-ok',
        label: 'Throw to second for the force',
        description: 'Also ends the inning.',
        coaching_cue:
          'Either out ends it. Second is a longer throw but works if first isn\'t an option.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      bad: {
        id: 'bunt-r1-p-2out-bad',
        label: 'Pump fake and hold',
        description: 'Batter reaches. Runners now on first and second.',
        coaching_cue:
          'No time to hesitate with two outs. Make the play - any out ends the inning.',
        animation: {
          ballStart: 'p',
          ballEnd: 'p',
          playerMovements: [
            { position: 'p', target: 'bunt-3b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'easy',
    },

    // Catcher Fielding Bunt - 0 Outs
    {
      id: 'bunt-r1-c-0out',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'c',
      category: 'bunt-defense',
      title: 'Catcher Fields Bunt, Runner on 1st, No Outs',
      description:
        'Runner on first base, no outs. Bunt is placed about 6 feet in front of home plate down the first base line. You are the catcher with momentum toward first base.',
      outs: 0,
      runners: ['1b'],
      question: 'Where do you throw?',
      best: {
        id: 'bunt-r1-c-0out-best',
        label: 'Throw to first base',
        description: 'Your momentum is toward first. Take the sure out.',
        coaching_cue:
          'This bunt placement is the hardest to field, but your momentum is toward first. The catcher is often the preferred choice since momentum is headed toward 1st base.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: '1base',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-c-0out-ok',
        label: 'Let 1B or P field if they have it',
        description: 'Defer if another fielder calls for it.',
        coaching_cue:
          'Team chemistry matters here. The 3B makes the call on who fields. If 1B or pitcher is in better position, let them take it.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: 'bunt-1b-inside' },
            { position: 'c', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'bunt-r1-c-0out-bad',
        label: 'Throw to second for the lead runner',
        description: 'Difficult throw with low success rate.',
        coaching_cue:
          'The throw to second is against your momentum and low percentage. Take the out your momentum gives you.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: '2base',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'hard',
    },

    // Catcher Fielding Bunt - 1 Out
    {
      id: 'bunt-r1-c-1out',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'c',
      category: 'bunt-defense',
      title: 'Catcher Fields Bunt, Runner on 1st, One Out',
      description:
        'Runner on first base, one out. Well-placed bunt in front of home plate. Catcher pops out quickly and fields the ball.',
      outs: 1,
      runners: ['1b'],
      question: 'What is your play?',
      best: {
        id: 'bunt-r1-c-1out-best',
        label: 'Throw to first for the out',
        description: 'Two outs now with runner on second. Great situation.',
        coaching_cue:
          'Getting to two outs is huge. Take the sure out - the batter sacrificed themselves to move the runner. Make them pay by recording the out.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: '1base',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'bunt-r1-c-1out-ok',
        label: 'Flip to pitcher covering the line',
        description: 'Quick exchange if pitcher is there.',
        coaching_cue:
          'If pitcher beats you to the first base line, a quick flip works. Communication is essential.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: 'p',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: 'p', target: 'bunt-1b' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      bad: {
        id: 'bunt-r1-c-1out-bad',
        label: 'Try for the out at second',
        description: 'Low percentage. Likely no out recorded.',
        coaching_cue:
          'With one out already, you need the second out. Don\'t risk it all for a low-percentage play at second.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: '2base',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'hard',
    },

    // Catcher Fielding Bunt - 2 Outs
    {
      id: 'bunt-r1-c-2out',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'c',
      category: 'bunt-defense',
      title: 'Catcher Fields Bunt, Runner on 1st, Two Outs',
      description:
        'Runner on first base, two outs. Batter drops a bunt trying to get on base. Catcher springs out and fields it cleanly.',
      outs: 2,
      runners: ['1b'],
      question: 'What do you do?',
      best: {
        id: 'bunt-r1-c-2out-best',
        label: 'Throw to first for the third out',
        description: 'Inning over. Simple play.',
        coaching_cue:
          'Two outs - end the inning. Throw to first (2B covering) and walk off the field.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: '1base',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      ok: {
        id: 'bunt-r1-c-2out-ok',
        label: 'Throw to second for the force',
        description: 'Still ends the inning.',
        coaching_cue:
          'Either out works. First is easier, but second gets it done too.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: '2base',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      bad: {
        id: 'bunt-r1-c-2out-bad',
        label: 'Double clutch and hold',
        description: 'Batter reaches safely. Rally continues.',
        coaching_cue:
          'No time to think with two outs. Field and throw. End the inning.',
        animation: {
          ballStart: 'bunt-1b-inside',
          ballEnd: 'c',
          playerMovements: [
            { position: 'c', target: 'bunt-1b-inside' },
            { position: '1b', target: 'bunt-1b' },
            { position: '3b', target: 'bunt-3b' },
            { position: 'p', target: 'bunt-1b-inside' },
            { position: '2b', target: '1base' },
            { position: 'ss', target: '2base' },
            { position: 'rf', target: 'backup-rf-foul' },
            { position: 'cf', target: 'backup-cf-shallow' },
            { position: 'lf', target: 'backup-lf-foul' },
          ],
        },
      },
      difficulty: 'medium',
    },

    // ========== TEAM DEFENSE: singles, extra-base hits, pop flies, wheel play ==========
    // Each answer animates all nine players (see the team movement lists at
    // the top of this file). The question is about one player's job.

    // Single to left, bases empty
    {
      id: 'single-lf-empty',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'rf',
      category: 'cutoff-relay',
      title: 'Single to Left, Bases Empty',
      description:
        'Bases empty, no outs. The batter lines a clean single to left field. The left fielder fields it and throws to second base to keep the batter at first. You are the right fielder.',
      outs: 0,
      runners: [],
      ballLocation: 'lf-front',
      question: 'The ball is not hit to you. Where do you go?',
      best: {
        id: 'single-lf-empty-best',
        label: 'Run in behind second base, in line with the throw',
        description:
          'Back up the throw from left field to second base.',
        coaching_cue:
          'No one stands still on a base hit. A throw from left that gets past second base comes straight at you. Get in line with it, deep enough to keep a bad throw in front of you.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: '2base',
          playerMovements: SINGLE_LF_EMPTY,
        },
      },
      ok: {
        id: 'single-lf-empty-ok',
        label: 'Run toward center field to back up the center fielder',
        description:
          'You are moving, but the center fielder is the one backing up left field. Nobody is behind second base.',
        coaching_cue:
          'Good hustle, wrong spot. The center fielder backs up the left fielder. Your job is the throw: get behind second base on the right field side.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: '2base',
          playerMovements: teamMoves(SINGLE_LF_EMPTY, [{ position: 'rf', target: 'cf' }]),
        },
      },
      bad: {
        id: 'single-lf-empty-bad',
        label: 'Stay in right field',
        description:
          'A throw that gets past second base rolls into right field and the batter takes an extra base.',
        coaching_cue:
          'Every player has a job on every ball. If you stand and watch, one bad throw turns a single into a double.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: '2base',
          playerMovements: teamMoves(SINGLE_LF_EMPTY, [], ['rf']),
        },
      },
      difficulty: 'easy',
    },

    // Single to center, bases empty
    {
      id: 'single-cf-empty',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'p',
      category: 'cutoff-relay',
      title: 'Single to Center, Bases Empty',
      description:
        'Bases empty, one out. The batter grounds a single up the middle into center field. The center fielder fields it and throws to second base. You are the pitcher.',
      outs: 1,
      runners: [],
      ballLocation: 'cf-front',
      question: 'Where do you go after the ball gets past you?',
      best: {
        id: 'single-cf-empty-best',
        label: 'Move halfway between the mound and second base',
        description:
          'Back up the throw coming in to second base.',
        coaching_cue:
          'A throw from center that gets by second base keeps rolling toward the mound. Get in line with it, about halfway to the bag, and keep the batter at first.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: '2base',
          playerMovements: SINGLE_CF_EMPTY,
        },
      },
      ok: {
        id: 'single-cf-empty-ok',
        label: 'Run to back up third base',
        description:
          'A good habit on extra-base hits, but there is no play at third here.',
        coaching_cue:
          'Backing up third is right when a runner can reach third. With the bases empty the only throw is to second, so back up that one.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: '2base',
          playerMovements: teamMoves(SINGLE_CF_EMPTY, [{ position: 'p', target: 'backup-3b' }]),
        },
      },
      bad: {
        id: 'single-cf-empty-bad',
        label: 'Stay on the mound and wait for the ball',
        description:
          'Nobody is behind the throw to second base.',
        coaching_cue:
          'Pitchers are fielders too. Once the ball is in the outfield, find the throw and get behind it.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: '2base',
          playerMovements: teamMoves(SINGLE_CF_EMPTY, [], ['p']),
        },
      },
      difficulty: 'easy',
    },

    // Single to right, bases empty
    {
      id: 'single-rf-empty',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '2b',
      category: 'cutoff-relay',
      title: 'Single to Right, Bases Empty',
      description:
        'Bases empty, no outs. The batter hits a single to right field. The shortstop is covering second base. You are the second baseman.',
      outs: 0,
      runners: [],
      ballLocation: 'rf-front',
      question: 'What is your job on this play?',
      best: {
        id: 'single-rf-empty-best',
        label: 'Go out and line up between the right fielder and second base',
        description:
          'You are the cutoff. Give the right fielder a close, chest-high target.',
        coaching_cue:
          'On a single to right the second baseman is the cutoff and the shortstop covers the bag. Get out there fast, hands up, in a straight line with second base.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: 'cutoff-rf-2b',
          playerMovements: SINGLE_RF_EMPTY,
        },
      },
      ok: {
        id: 'single-rf-empty-ok',
        label: 'Cover second base yourself',
        description:
          'The base is covered, but the right fielder has no cutoff and must make the long throw.',
        coaching_cue:
          'The shortstop already has the bag. With two players at second and no cutoff, a wide throw gets away. Go out toward the ball instead.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: '2base',
          playerMovements: teamMoves(
            SINGLE_RF_EMPTY,
            [
              { position: '2b', target: '2base' },
            ],
            ['ss']
          ),
        },
      },
      bad: {
        id: 'single-rf-empty-bad',
        label: 'Run to first base to cover the bag',
        description:
          'The first baseman is already there. Now there is no cutoff and the middle of the field is open.',
        coaching_cue:
          'First base belongs to the first baseman. Your job is the ball: go out and be the cutoff.',
        animation: {
          ballStart: 'rf-front',
          ballEnd: '2base',
          playerMovements: teamMoves(
            SINGLE_RF_EMPTY,
            [
              { position: '2b', target: '1base' },
            ],
            ['1b']
          ),
        },
      },
      difficulty: 'easy',
    },

    // Single to center, runner on first
    {
      id: 'single-cf-r1',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'cf',
      category: 'cutoff-relay',
      title: 'Single to Center, Runner on First',
      description:
        'Runner on first, one out. The batter hits a single to center field. The runner from first is rounding second and thinking about third. The shortstop is your cutoff, lined up between you and third base. You are the center fielder.',
      outs: 1,
      runners: ['1b'],
      ballLocation: 'cf-front',
      question: 'Where do you throw the ball?',
      best: {
        id: 'single-cf-r1-best',
        label: 'Throw to the shortstop, your cutoff, lined up to third base',
        description:
          'A low, quick throw to the cutoff stops the lead runner from taking third.',
        coaching_cue:
          'With a runner on first, the throw goes toward third. Hit the cutoff in the chest. She can relay to third, or cut it and hold the batter at first.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'cutoff-cf-3b',
          playerMovements: SINGLE_CF_R1,
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'single-cf-r1-ok',
        label: 'Throw to second base',
        description:
          'Keeps the batter at first, but the lead runner takes third without a throw.',
        coaching_cue:
          'Throw ahead of the lead runner. The play is at third, so the ball goes to the cutoff lined up with third.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: '2base',
          playerMovements: SINGLE_CF_R1,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'single-cf-r1-bad',
        label: 'Throw all the way to home plate',
        description:
          'Nobody is trying to score. Both runners move up a base on the long throw.',
        coaching_cue:
          'Never throw to a base nobody is running to. A long throw home gives away two bases.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'home',
          playerMovements: SINGLE_CF_R1,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'medium',
    },

    // Single to left, runner on second
    {
      id: 'single-lf-r2',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'lf',
      category: 'cutoff-relay',
      title: 'Single to Left, Runner on Second',
      description:
        'Runner on second, one out. The batter hits a single to left field and the runner is being waved home. The third baseman has moved in as your cutoff, lined up between you and home plate. You are the left fielder.',
      outs: 1,
      runners: ['2b'],
      ballLocation: 'lf-front',
      question: 'Where do you throw the ball?',
      best: {
        id: 'single-lf-r2-best',
        label: 'Throw low to the third baseman, your cutoff, lined up to home',
        description:
          'A low throw through the cutoff can go on to the plate or be cut to get the batter.',
        coaching_cue:
          'Throw through the cutoff\'s chest. If the throw is on line he lets it go home. If it is late or wide he cuts it and keeps the batter at first.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'cutoff-lf-home',
          playerMovements: SINGLE_LF_R2,
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      ok: {
        id: 'single-lf-r2-ok',
        label: 'Throw to second base to keep the batter at first',
        description:
          'Gives up the run without a throw, but keeps the double play in order.',
        coaching_cue:
          'Smart when the runner will score easily. With a play at the plate, throw home through the cutoff and let him decide.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: '2base',
          playerMovements: SINGLE_LF_R2,
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      bad: {
        id: 'single-lf-r2-bad',
        label: 'Throw high, all the way to the plate in the air',
        description:
          'A high throw cannot be cut. The batter takes second base on the throw.',
        coaching_cue:
          'A rainbow throw is slow and nobody can cut it. Keep it low enough for the cutoff to catch.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'home',
          playerMovements: SINGLE_LF_R2,
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      difficulty: 'medium',
    },

    // Single to center, runner on second
    {
      id: 'single-cf-r2',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '1b',
      category: 'cutoff-relay',
      title: 'Single to Center, Runner on Second',
      description:
        'Runner on second, one out. The batter hits a single to center field and the runner is heading home. The pitcher is going to back up home plate. You are the first baseman.',
      outs: 1,
      runners: ['2b'],
      ballLocation: 'cf-front',
      question: 'Where do you go?',
      best: {
        id: 'single-cf-r2-best',
        label: 'Go to the middle of the infield as the cutoff for the throw home',
        description:
          'Line up between the center fielder and home plate, near the pitching circle.',
        coaching_cue:
          'On a single to center with a runner on second, the first baseman is the cutoff to the plate. Listen to the catcher: "Cut!" means catch it, no call means let it go.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'cutoff-cf-home',
          playerMovements: SINGLE_CF_R2,
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      ok: {
        id: 'single-cf-r2-ok',
        label: 'Stay and cover first base',
        description:
          'The batter cannot round first too far, but the throw home has no cutoff.',
        coaching_cue:
          'With no cutoff the batter runs to second as soon as the throw goes home. Leave the bag and get to the middle of the infield.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'home',
          playerMovements: teamMoves(SINGLE_CF_R2, [{ position: '1b', target: '1base' }]),
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      bad: {
        id: 'single-cf-r2-bad',
        label: 'Run toward second base to back up the throw',
        description:
          'The throw is going home, not to second. Nobody is in place to cut it.',
        coaching_cue:
          'Read the runners. A runner on second scores on a single, so the throw goes home and you are the cutoff.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'home',
          playerMovements: teamMoves(SINGLE_CF_R2, [{ position: '1b', target: 'backup-2b-right' }]),
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      difficulty: 'medium',
    },

    // Double down the left field line, bases empty
    {
      id: 'double-lf-line-empty',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'cutoff-relay',
      title: 'Double Down the Left Field Line, Bases Empty',
      description:
        'Bases empty, no outs. The batter drives the ball down the left field line and it rolls into the corner. It is a sure double and he may try for third. You are the shortstop.',
      outs: 0,
      runners: [],
      ballLocation: 'lf-corner',
      question: 'What is your job on this play?',
      best: {
        id: 'double-lf-line-empty-best',
        label: 'Go out toward the left field line as the relay, lined up with third',
        description:
          'You are the relay. The second baseman trails behind you.',
        coaching_cue:
          'On a ball in the left field corner the shortstop goes out. Line up between the left fielder and third base, hands up. The second baseman backs you up about 30 feet behind.',
        animation: {
          ballStart: 'lf-corner',
          ballEnd: 'relay-lf-line',
          playerMovements: DOUBLE_LF_LINE_EMPTY,
        },
      },
      ok: {
        id: 'double-lf-line-empty-ok',
        label: 'Cover second base',
        description:
          'The bag is covered, but now the second baseman has the long run out to be the relay.',
        coaching_cue:
          'The first baseman trails the batter and covers second. You are closest to the ball, so you go out.',
        animation: {
          ballStart: 'lf-corner',
          ballEnd: 'relay-lf-line',
          playerMovements: teamMoves(
            DOUBLE_LF_LINE_EMPTY,
            [
              { position: 'ss', target: '2base' },
              { position: '2b', target: 'relay-lf-line' },
              { position: '1b', target: '1base' },
            ]
          ),
        },
      },
      bad: {
        id: 'double-lf-line-empty-bad',
        label: 'Stay at shortstop and wait for the throw',
        description:
          'The left fielder has no relay and must throw all the way across the field.',
        coaching_cue:
          'A throw from the corner will not reach third base on its own. Someone has to go out and get it. That is you.',
        animation: {
          ballStart: 'lf-corner',
          ballEnd: '3base',
          playerMovements: teamMoves(DOUBLE_LF_LINE_EMPTY, [], ['ss', '2b']),
        },
      },
      difficulty: 'medium',
    },

    // Double down the right field line, bases empty
    {
      id: 'double-rf-line-empty',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '1b',
      category: 'cutoff-relay',
      title: 'Double Down the Right Field Line, Bases Empty',
      description:
        'Bases empty, one out. The batter hits the ball down the right field line into the corner. The second baseman goes out as the relay and the shortstop trails behind her. You are the first baseman.',
      outs: 1,
      runners: [],
      ballLocation: 'rf-corner',
      question: 'What do you do after the ball goes by?',
      best: {
        id: 'double-rf-line-empty-best',
        label: 'Watch the batter touch first, then follow her to second and cover the bag',
        description:
          'Both middle infielders are out for the relay, so second base is yours.',
        coaching_cue:
          'Check that she touches first base, then trail her to second. If she rounds the bag too far you are there for the throw behind her.',
        animation: {
          ballStart: 'rf-corner',
          ballEnd: 'relay-rf-line',
          playerMovements: DOUBLE_RF_LINE_EMPTY,
        },
      },
      ok: {
        id: 'double-rf-line-empty-ok',
        label: 'Stay at first base',
        description:
          'You see the touch, but second base is left open.',
        coaching_cue:
          'The batter is not coming back to first on a ball in the corner. Follow her to second. That is the base that needs covering.',
        animation: {
          ballStart: 'rf-corner',
          ballEnd: 'relay-rf-line',
          playerMovements: teamMoves(DOUBLE_RF_LINE_EMPTY, [{ position: '1b', target: '1base' }]),
        },
      },
      bad: {
        id: 'double-rf-line-empty-bad',
        label: 'Go to the cutoff spot in front of home plate',
        description:
          'No runner is trying to score. Second base is open and the batter can round it freely.',
        coaching_cue:
          'With the bases empty the play is at second or third, never home. Being the cutoff to the plate is your job only with runners on.',
        animation: {
          ballStart: 'rf-corner',
          ballEnd: 'relay-rf-line',
          playerMovements: teamMoves(
            DOUBLE_RF_LINE_EMPTY,
            [
              { position: '1b', target: 'cutoff-rf-home' },
            ]
          ),
        },
      },
      difficulty: 'medium',
    },

    // Double down the left field line, runner on first
    {
      id: 'double-lf-line-runners',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'p',
      category: 'cutoff-relay',
      title: 'Double Down the Left Field Line, Runner on First',
      description:
        'Runner on first, one out. The batter doubles down the left field line. The runner from first is trying to score and the batter is heading for second. The throw could go to third base or to home plate. You are the pitcher.',
      outs: 1,
      runners: ['1b'],
      ballLocation: 'lf-corner',
      question: 'Where do you go?',
      best: {
        id: 'double-lf-line-runners-best',
        label: 'Go to foul ground between third and home, then back up the base the throw goes to',
        description:
          'Read the play from halfway, then get behind third or home.',
        coaching_cue:
          'You do not know yet where the throw is going. Get into foul ground between third and home, closer to home, watch the relay, then sprint to back up that base.',
        animation: {
          ballStart: 'lf-corner',
          ballEnd: 'relay-lf-line',
          playerMovements: DOUBLE_LF_LINE_RUNNERS,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      ok: {
        id: 'double-lf-line-runners-ok',
        label: 'Run straight to back up third base',
        description:
          'Third is backed up, but nobody is behind the catcher if the throw goes home.',
        coaching_cue:
          'Do not commit too early. Start between the two bases so you can back up either one.',
        animation: {
          ballStart: 'lf-corner',
          ballEnd: 'relay-lf-line',
          playerMovements: teamMoves(
            DOUBLE_LF_LINE_RUNNERS,
            [
              { position: 'p', target: 'backup-3b' },
            ]
          ),
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'double-lf-line-runners-bad',
        label: 'Stay near the mound to cut off the throw',
        description:
          'The shortstop and second baseman handle the relay. Now nobody backs up third or home.',
        coaching_cue:
          'The pitcher is never the cutoff. Get off the mound and behind a base.',
        animation: {
          ballStart: 'lf-corner',
          ballEnd: 'relay-lf-line',
          playerMovements: teamMoves(DOUBLE_LF_LINE_RUNNERS, [], ['p']),
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'hard',
    },

    // Double to the left-center gap, runner on first
    {
      id: 'double-lc-gap-runners',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: '2b',
      category: 'cutoff-relay',
      title: 'Double to the Left-Center Gap, Runner on First',
      description:
        'Runner on first, no outs. The batter drives the ball into the left-center gap. The runner from first may try to score. The shortstop goes out as the relay. You are the second baseman.',
      outs: 0,
      runners: ['1b'],
      ballLocation: 'lc-gap',
      question: 'What is your job on this play?',
      best: {
        id: 'double-lc-gap-runners-best',
        label: 'Trail about 30 feet behind the shortstop and tell her where to throw',
        description:
          'You are the second relay player. You can see the runners and she cannot.',
        coaching_cue:
          'This is the tandem relay. Stay in line behind the shortstop to catch a throw that is too high or too low, and call the base: "Home!" or "Three!"',
        animation: {
          ballStart: 'lc-gap',
          ballEnd: 'relay-lc',
          playerMovements: DOUBLE_LC_GAP_RUNNERS,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      ok: {
        id: 'double-lc-gap-runners-ok',
        label: 'Cover second base',
        description:
          'The base is covered, but an overthrown relay rolls free and nobody is calling the throw.',
        coaching_cue:
          'The right fielder comes in to cover second on this play. Your job is behind the shortstop.',
        animation: {
          ballStart: 'lc-gap',
          ballEnd: 'relay-lc',
          playerMovements: teamMoves(
            DOUBLE_LC_GAP_RUNNERS,
            [
              { position: '2b', target: '2base' },
              { position: 'rf', target: 'backup-2b-right' },
            ]
          ),
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'double-lc-gap-runners-bad',
        label: 'Run to first base to cover the bag',
        description:
          'The batter is already past first. The relay has no backup and nobody is calling the throw.',
        coaching_cue:
          'Nothing is happening at first base. Follow the ball and get behind the shortstop.',
        animation: {
          ballStart: 'lc-gap',
          ballEnd: 'relay-lc',
          playerMovements: teamMoves(DOUBLE_LC_GAP_RUNNERS, [{ position: '2b', target: '1base' }]),
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'hard',
    },

    // Double to the right-center gap, runner on first
    {
      id: 'double-rc-gap-runners',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'lf',
      category: 'cutoff-relay',
      title: 'Double to the Right-Center Gap, Runner on First',
      description:
        'Runner on first, one out. The batter hits the ball into the right-center gap, as far from you as it can be. The runner from first is heading for third and may try to score. You are the left fielder.',
      outs: 1,
      runners: ['1b'],
      ballLocation: 'rc-gap',
      question: 'Where do you go?',
      best: {
        id: 'double-rc-gap-runners-best',
        label: 'Sprint in to back up third base',
        description:
          'Get into foul ground behind third, in line with the throw from right-center.',
        coaching_cue:
          'A long relay throw to third is easy to miss. If it gets by, you keep the runner from scoring and the batter from taking third.',
        animation: {
          ballStart: 'rc-gap',
          ballEnd: 'relay-rc',
          playerMovements: DOUBLE_RC_GAP_RUNNERS,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      ok: {
        id: 'double-rc-gap-runners-ok',
        label: 'Run toward the gap to help chase the ball',
        description:
          'The right fielder is already backing up the center fielder. You arrive too late to help.',
        coaching_cue:
          'Two outfielders are enough at the ball. The third one goes to a base the throw may reach.',
        animation: {
          ballStart: 'rc-gap',
          ballEnd: 'relay-rc',
          playerMovements: teamMoves(DOUBLE_RC_GAP_RUNNERS, [{ position: 'lf', target: 'cf' }]),
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'double-rc-gap-runners-bad',
        label: 'Stay in left field',
        description:
          'An overthrow at third rolls to the fence and both runners score.',
        coaching_cue:
          'The ball was not hit to you, so think one throw ahead. Where will it end up? Be behind that base.',
        animation: {
          ballStart: 'rc-gap',
          ballEnd: 'relay-rc',
          playerMovements: teamMoves(DOUBLE_RC_GAP_RUNNERS, [], ['lf']),
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'medium',
    },

    // Double down the right field line, runner on first
    {
      id: 'double-rf-line-runners',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'rf',
      category: 'cutoff-relay',
      title: 'Double Down the Right Field Line, Runner on First',
      description:
        'Runner on first, one out. The batter doubles into the right field corner. The runner from first is trying to score. The second baseman is out as your relay with the shortstop trailing behind her. You are the right fielder, at the fence with the ball.',
      outs: 1,
      runners: ['1b'],
      ballLocation: 'rf-corner',
      question: 'Where do you throw the ball?',
      best: {
        id: 'double-rf-line-runners-best',
        label: 'Throw to the second baseman, your relay',
        description:
          'A quick, chest-high throw to the first relay player.',
        coaching_cue:
          'Two short throws beat one long one. Hit the relay on her glove side so she can turn and throw home in one motion.',
        animation: {
          ballStart: 'rf-corner',
          ballEnd: 'relay-rf-line',
          playerMovements: DOUBLE_RF_LINE_RUNNERS,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      ok: {
        id: 'double-rf-line-runners-ok',
        label: 'Throw over her to the shortstop, the trail player',
        description:
          'The ball still gets to a relay player, but the longer throw is slower and harder to control.',
        coaching_cue:
          'The trail player is there for bad throws, not as your target. Aim at the first relay.',
        animation: {
          ballStart: 'rf-corner',
          ballEnd: 'trail-rf-line',
          playerMovements: DOUBLE_RF_LINE_RUNNERS,
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'double-rf-line-runners-bad',
        label: 'Throw all the way to home plate yourself',
        description:
          'The throw takes several bounces, arrives late, and the batter takes third.',
        coaching_cue:
          'Nobody throws out a runner at home from the fence. Trust the relay.',
        animation: {
          ballStart: 'rf-corner',
          ballEnd: 'home',
          playerMovements: DOUBLE_RF_LINE_RUNNERS,
          runnerMovements: [{ from: '1b', to: 'home' }],
        },
      },
      difficulty: 'medium',
    },

    // Fly ball to left, runner on third, fewer than two outs
    {
      id: 'fly-lf-r3',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '3b',
      category: 'runner-3b',
      title: 'Fly Ball to Left, Runner on Third, Less Than Two Outs',
      description:
        'Runner on third, one out. The batter hits a fly ball to medium left field. The runner goes back to tag up and will try to score after the catch. The shortstop is moving to cover third base. You are the third baseman.',
      outs: 1,
      runners: ['3b'],
      ballLocation: 'lf-front',
      question: 'Where do you go?',
      best: {
        id: 'fly-lf-r3-best',
        label: 'Move to the cutoff spot between the left fielder and home plate',
        description:
          'You are the cutoff for the throw home. The shortstop takes third base.',
        coaching_cue:
          'On a fly ball to left with a runner on third, the third baseman is the cutoff. Line up with home plate and listen to the catcher.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'cutoff-lf-home',
          playerMovements: FLY_LF_R3,
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      ok: {
        id: 'fly-lf-r3-ok',
        label: 'Stay on third base and watch the runner tag',
        description:
          'You can check that she leaves on time, but the throw home has no cutoff.',
        coaching_cue:
          'The shortstop covers third and watches the tag. You are needed in the cutoff spot.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'home',
          playerMovements: teamMoves(FLY_LF_R3, [{ position: '3b', target: '3base' }], ['ss']),
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      bad: {
        id: 'fly-lf-r3-bad',
        label: 'Run out toward left field to help with the catch',
        description:
          'The left fielder has it easily. Now there is no cutoff for the throw home.',
        coaching_cue:
          'Do not chase a ball an outfielder can catch standing still. Get to your cutoff spot.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'home',
          playerMovements: teamMoves(FLY_LF_R3, [{ position: '3b', target: 'shallow-lf' }]),
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      difficulty: 'medium',
    },

    // Pop fly to shallow right field
    {
      id: 'pop-shallow-rf',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '2b',
      category: 'pop-up-priority',
      title: 'Pop Fly to Shallow Right, Runner on First',
      description:
        'Runner on first, one out. A pop fly drifts into shallow right field. You are the second baseman going back on the ball and you have called for it. Then the right fielder, coming in, calls "Mine! Mine!"',
      outs: 1,
      runners: ['1b'],
      ballLocation: 'shallow-rf',
      question: 'What do you do?',
      best: {
        id: 'pop-shallow-rf-best',
        label: 'Give way to the right fielder, but stay close',
        description:
          'The outfielder has priority. Peel off to the side and watch the catch.',
        coaching_cue:
          'An outfielder coming in has an easier catch than an infielder going back, so she has the right of way. Stay alert: if she bobbles it you may still glove it for the out.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-rf',
          playerMovements: POP_SHALLOW_RF,
        },
      },
      ok: {
        id: 'pop-shallow-rf-ok',
        label: 'Give way and run back to cover second base',
        description:
          'You let her take it, but the shortstop already has second base.',
        coaching_cue:
          'Right idea to give way. The shortstop covers the bag, so stay near the ball in case it pops loose.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-rf',
          playerMovements: teamMoves(
            POP_SHALLOW_RF,
            [
              { position: '2b', target: '2base' },
              { position: 'ss', target: 'cutoff-cf-2b' },
            ]
          ),
        },
      },
      bad: {
        id: 'pop-shallow-rf-bad',
        label: 'Keep going and catch it yourself because you called it first',
        description:
          'Two players running at the same ball. This is how collisions and dropped balls happen.',
        coaching_cue:
          'First call does not win. Priority wins: outfielders over infielders. When she calls you off, get out of the way.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-rf',
          playerMovements: teamMoves(
            POP_SHALLOW_RF,
            [
              { position: '2b', target: 'shallow-rf' },
              { position: 'rf', target: 'rf-front' },
            ]
          ),
        },
      },
      difficulty: 'medium',
    },

    // Pop fly to shallow left field
    {
      id: 'pop-shallow-lf',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'lf',
      category: 'pop-up-priority',
      title: 'Pop Fly to Shallow Left, Bases Empty',
      description:
        'Bases empty, no outs. A pop fly is dropping into shallow left field. The shortstop is running back with his back to the infield and calling for it. You are the left fielder, charging in, and you can get there easily.',
      outs: 0,
      runners: [],
      ballLocation: 'shallow-lf',
      question: 'What do you do?',
      best: {
        id: 'pop-shallow-lf-best',
        label: 'Call "Mine!" loudly and make the catch',
        description:
          'You have the easier play and the right of way.',
        coaching_cue:
          'The ball is in front of you and behind him. Call it early, call it three times, and take it. Every other fielder must give way to you.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-lf',
          playerMovements: POP_SHALLOW_LF,
        },
      },
      ok: {
        id: 'pop-shallow-lf-ok',
        label: 'Let the shortstop take it because he called first',
        description:
          'He may catch it, but an over-the-shoulder catch is much harder than yours.',
        coaching_cue:
          'If you can get there, it is your ball. Outfielders have priority over infielders on every pop fly between them.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-lf',
          playerMovements: teamMoves(
            POP_SHALLOW_LF,
            [
              { position: 'ss', target: 'shallow-lf' },
              { position: 'lf', target: 'lf-front' },
            ]
          ),
        },
      },
      bad: {
        id: 'pop-shallow-lf-bad',
        label: 'Slow down and wait to see who gets there',
        description:
          'Both players pull up and the ball drops between them.',
        coaching_cue:
          'Silence drops more pop flies than bad hands. Somebody has to call it, and you are the one with priority.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-lf',
          playerMovements: teamMoves(POP_SHALLOW_LF, [{ position: 'lf', target: 'lf-front' }]),
        },
      },
      difficulty: 'easy',
    },

    // Pop fly to shallow center field
    {
      id: 'pop-shallow-cf',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'pop-up-priority',
      title: 'Pop Fly to Shallow Center, Runner on First',
      description:
        'Runner on first, one out. A pop fly goes up behind second base. You and the second baseman are both going back for it when the center fielder calls "Mine!" You are the shortstop.',
      outs: 1,
      runners: ['1b'],
      ballLocation: 'shallow-cf',
      question: 'What do you do?',
      best: {
        id: 'pop-shallow-cf-best',
        label: 'Give way and get back to cover second base',
        description:
          'The center fielder makes the catch and second base is covered for a throw.',
        coaching_cue:
          'The center fielder has priority over everyone. When both middle infielders go out, one of them has to get back to second. Make it you.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-cf',
          playerMovements: POP_SHALLOW_CF,
        },
      },
      ok: {
        id: 'pop-shallow-cf-ok',
        label: 'Give way and stay nearby to back up the catch',
        description:
          'Fine only if the second baseman gets back to the bag.',
        coaching_cue:
          'Backing up the catch is useful, but someone must cover second base. Talk to your second baseman so one of you goes back.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-cf',
          playerMovements: teamMoves(
            POP_SHALLOW_CF,
            [
              { position: 'ss', target: 'cutoff-cf-2b' },
              { position: '2b', target: '2base' },
            ]
          ),
        },
      },
      bad: {
        id: 'pop-shallow-cf-bad',
        label: 'Keep going and catch it yourself',
        description:
          'You and the center fielder are headed for the same spot, and second base is empty.',
        coaching_cue:
          'When the center fielder calls it, you are off the ball. No exceptions.',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-cf',
          playerMovements: teamMoves(
            POP_SHALLOW_CF,
            [
              { position: 'ss', target: 'shallow-cf' },
            ],
            ['cf']
          ),
        },
      },
      difficulty: 'medium',
    },

    // Wheel play: bunt with runners on first and second, force out at third
    {
      id: 'wheel-play',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: '3b',
      category: 'bunt-defense',
      title: 'Wheel Play: Bunt with Runners on 1st & 2nd',
      description:
        'Runners on first and second, no outs, late in a close game. The wheel play is on: the shortstop broke for third base as the pitcher delivered, and you charged. The bunt is firm and comes right at you. The catcher yells "Three! Three!" You are the third baseman.',
      outs: 0,
      runners: ['1b', '2b'],
      ballLocation: 'bunt-3b',
      question: 'Where do you throw the ball?',
      best: {
        id: 'wheel-play-best',
        label: 'Throw to third base, where the shortstop is covering, for the force out',
        description:
          'Get the lead runner. This is the out the wheel play is built for.',
        coaching_cue:
          'The wheel play trades the easy out at first for the lead runner at third. Field it clean, listen to the catcher, and throw to the shortstop on the bag.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '3base',
          playerMovements: WHEEL_PLAY,
          runnerMovements: [{ from: '2b', to: '3b' }, { from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'wheel-play-ok',
        label: 'Throw to first base for the sure out',
        description:
          'You get an out, but both runners move up to second and third.',
        coaching_cue:
          'Take first only if the catcher calls "One!" On a firm bunt with the shortstop waiting at third, get the lead runner.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: WHEEL_PLAY,
          runnerMovements: [{ from: '2b', to: '3b' }, { from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'wheel-play-bad',
        label: 'Throw to second base',
        description:
          'Nobody is covering second. The center fielder is still running in.',
        coaching_cue:
          'On the wheel play the shortstop is at third and the second baseman is at first. Second base is empty until the center fielder gets there, so never throw there.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '2base',
          playerMovements: teamMoves(WHEEL_PLAY, [{ position: 'cf', target: 'backup-cf-shallow' }]),
          runnerMovements: [{ from: '2b', to: '3b' }, { from: '1b', to: '2b' }],
        },
      },
      difficulty: 'hard',
    },

    // Wheel play fake: pick-off at second base
    {
      id: 'wheel-fake-pickoff',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'cf',
      category: 'bunt-defense',
      title: 'Wheel Play Fake: Pick-off at Second Base',
      description:
        'Runners on first and second, no outs, bunt situation. Your team has called the wheel play fake. The corners charge and the shortstop breaks for third as if the wheel is on, but the pitcher turns and throws to the second baseman at second base to pick off the runner. You are the center fielder.',
      outs: 0,
      runners: ['1b', '2b'],
      ballLocation: 'p',
      question: 'What do you do as the play starts?',
      best: {
        id: 'wheel-fake-pickoff-best',
        label: 'Sprint in behind second base to back up the pick-off throw',
        description:
          'If the throw gets past the second baseman, you keep both runners from scoring.',
        coaching_cue:
          'Come in hard, the same way you would on the real wheel play. That sells the fake and puts you behind the bag if the throw is wild.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: WHEEL_FAKE,
        },
      },
      ok: {
        id: 'wheel-fake-pickoff-ok',
        label: 'Stay at normal depth and watch for an overthrow',
        description:
          'You will get to a wild throw, but late. The runners move up a base.',
        coaching_cue:
          'A pick-off throw that gets away is in center field in a second. Be moving in before the pitcher turns.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: teamMoves(
            WHEEL_FAKE,
            [
              { position: 'lf', target: 'backup-lc' },
              { position: 'rf', target: 'backup-rc' },
            ],
            ['cf']
          ),
        },
      },
      bad: {
        id: 'wheel-fake-pickoff-bad',
        label: 'Run toward left field to back up third base',
        description:
          'The throw is going to second. An overthrow rolls all the way to the fence.',
        coaching_cue:
          'The shortstop running to third is the decoy. Know the play: the ball goes to second, and you are the only backup.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: teamMoves(WHEEL_FAKE, [{ position: 'cf', target: 'lf' }]),
        },
      },
      difficulty: 'hard',
    },

    // ========== YOUTH (8U, 10U, 12U) ==========
    // Short sentences, few runners, one idea per scenario.

    // ----- 8U -----
    {
      id: 'youth-8u-001',
      version: 2,
      sport: 'baseball',
      level: '8u',
      position: 'ss',
      category: 'bases-empty',
      title: 'Ground Ball to You, Nobody On',
      description:
        'You are the shortstop. Nobody is on base. The batter hits a ground ball right to you.',
      outs: 0,
      runners: [],
      question: 'What do you do with the ball?',
      best: {
        id: 'youth-8u-001-best',
        label: 'Field it and throw to first base',
        description: 'Get in front of the ball, catch it, step toward first and throw.',
        coaching_cue:
          'Nobody on base means the only out is the batter. Step toward first base and throw to the first baseman\'s chest.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'youth-8u-001-ok',
        label: 'Run the ball toward first base',
        description: 'You might beat the runner, but running takes longer than throwing.',
        coaching_cue: 'The ball moves faster than you do. Trust your throw.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
        },
      },
      bad: {
        id: 'youth-8u-001-bad',
        label: 'Throw it to second base',
        description: 'Nobody is running to second, so there is no out there.',
        coaching_cue: 'Before every pitch, ask: where is my out? With nobody on, it is first base.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      difficulty: 'easy',
    },
    {
      id: 'youth-8u-002',
      version: 2,
      sport: 'softball',
      level: '8u',
      position: 'cf',
      category: 'runner-1b',
      title: 'Ball Rolls to You in the Outfield',
      description:
        'You play center field. There is a runner on first. A ground ball rolls through the infield to you. The runner is going to second.',
      outs: 1,
      runners: ['1b'],
      question: 'You pick up the ball. Now what?',
      best: {
        id: 'youth-8u-002-best',
        label: 'Throw it right away to second base',
        description: 'Throw to the infielder at second base, in front of the runner.',
        coaching_cue:
          'Outfielders never hold the ball. Throw it in fast, to the base in front of the lead runner.',
        animation: {
          ballStart: 'cf',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'youth-8u-002-ok',
        label: 'Run the ball toward the infield',
        description: 'The runners might stop, but they might also keep running.',
        coaching_cue: 'Running it in is slow. A quick throw stops runners better.',
        animation: {
          ballStart: 'cf',
          ballEnd: 'mound-2b-mid',
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'youth-8u-002-bad',
        label: 'Hold the ball and look around',
        description: 'The runner keeps going while you hold it.',
        coaching_cue: 'Holding the ball in the outfield gives runners free bases. Get it in!',
        animation: {
          ballStart: 'cf',
          ballEnd: 'cf',
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'easy',
    },
    {
      id: 'youth-8u-003',
      version: 2,
      sport: 'baseball',
      level: '8u',
      position: '2b',
      category: 'pop-up-priority',
      title: 'Pop Fly Between You and First Base',
      description:
        'You play second base. A high pop fly goes up between you and the first baseman. You can both get to it.',
      outs: 0,
      runners: [],
      question: 'What should you do?',
      best: {
        id: 'youth-8u-003-best',
        label: 'Yell "I got it!" loud and catch it',
        description: 'Call for the ball three times so everyone hears, then make the catch.',
        coaching_cue:
          'Loud and early: "I got it! I got it! I got it!" A called ball is a caught ball.',
        animation: {
          ballStart: 'home',
          ballEnd: '2b',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'youth-8u-003-ok',
        label: 'Wait to see if the first baseman calls it',
        description: 'If they call it, back them up. If nobody calls, the ball may drop.',
        coaching_cue: 'Do not wait for someone else. Be the one who calls it.',
        animation: {
          ballStart: 'home',
          ballEnd: '1b',
        },
      },
      bad: {
        id: 'youth-8u-003-bad',
        label: 'Both run for it without talking',
        description: 'You might crash into each other and the ball drops.',
        coaching_cue: 'Silent pop flies cause collisions. Always talk!',
        animation: {
          ballStart: 'home',
          ballEnd: 'shallow-rf',
          playerMovements: [
            { position: '2b', target: 'shallow-rf' },
            { position: '1b', target: 'shallow-rf' },
          ],
        },
      },
      difficulty: 'easy',
    },
    {
      id: 'youth-8u-004',
      version: 2,
      sport: 'softball',
      level: '8u',
      position: 'p',
      category: 'situational-awareness',
      title: 'Ground Ball Back to the Pitcher',
      description: 'You are pitching. Nobody is on base. The batter hits the ball right back to you.',
      outs: 0,
      runners: [],
      question: 'Where do you throw?',
      best: {
        id: 'youth-8u-004-best',
        label: 'Turn and throw to first base',
        description: 'Square your feet to first base and make a firm, easy throw.',
        coaching_cue: 'You have lots of time. Set your feet, look at the target, then throw.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      ok: {
        id: 'youth-8u-004-ok',
        label: 'Run it all the way to first yourself',
        description: 'It can work, but you could be late or bump the runner.',
        coaching_cue: 'Short toss beats a footrace. Let your first baseman make the catch.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [{ position: 'p', target: '1base' }],
        },
      },
      bad: {
        id: 'youth-8u-004-bad',
        label: 'Throw it to second base',
        description: 'Nobody is running to second. The batter is safe at first.',
        coaching_cue: 'No runners on base: the out is always at first.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
        },
      },
      difficulty: 'easy',
    },
    {
      id: 'youth-8u-005',
      version: 2,
      sport: 'baseball',
      level: '8u',
      position: 'ss',
      category: 'runner-1b',
      title: 'Ground Ball Next to Second Base',
      description:
        'You are the shortstop. There is a runner on first. The ball is hit to you right next to second base.',
      outs: 0,
      runners: ['1b'],
      question: 'What is the easiest out?',
      best: {
        id: 'youth-8u-005-best',
        label: 'Step on second base yourself',
        description: 'The runner from first has to go to second. Touch the base with the ball and they are out.',
        coaching_cue:
          'When you are close to the base and the runner has to run there, the closest out is your own foot on the bag.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'youth-8u-005-ok',
        label: 'Throw to first base',
        description: 'You get the batter out, but the runner moves to second.',
        coaching_cue: 'An out is good. But the runner was easier to get, and they are now in scoring position.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'youth-8u-005-bad',
        label: 'Throw home',
        description: 'Nobody is running home. Everyone is safe.',
        coaching_cue: 'Throw where the runners are going, not where they are not.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
          playerMovements: [{ position: 'c', target: 'home' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      difficulty: 'easy',
    },

    // ----- 10U -----
    {
      id: 'youth-10u-001',
      version: 2,
      sport: 'baseball',
      level: '10u',
      position: '1b',
      category: 'throwing-accuracy',
      title: 'Toss to the Pitcher Covering First',
      description:
        'You are the first baseman. You field a ground ball far from the bag. Your pitcher is running over to cover first.',
      outs: 1,
      runners: [],
      question: 'How do you get the ball to the pitcher?',
      best: {
        id: 'youth-10u-001-best',
        label: 'Underhand toss, chest high, early',
        description: 'Show the pitcher the ball and toss it softly so they catch it before reaching the bag.',
        coaching_cue:
          'Give the pitcher the ball early, chest high, so they can find the base with their feet.',
        animation: {
          ballStart: '1b',
          ballEnd: '1base',
          playerMovements: [{ position: 'p', target: '1base' }],
        },
      },
      ok: {
        id: 'youth-10u-001-ok',
        label: 'Race the runner to the bag yourself',
        description: 'Works if you are close. From far away you may lose the race.',
        coaching_cue: 'Only run it yourself if you are sure you can beat the runner.',
        animation: {
          ballStart: '1b',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      bad: {
        id: 'youth-10u-001-bad',
        label: 'Hard overhand throw from close range',
        description: 'A hard throw from a few steps away is tough to catch on the run.',
        coaching_cue: 'Short distance, soft toss. Hard throws are for long distances.',
        animation: {
          ballStart: '1b',
          ballEnd: 'backup-1b',
          playerMovements: [{ position: 'p', target: '1base' }],
        },
      },
      difficulty: 'easy',
    },
    {
      id: 'youth-10u-002',
      version: 2,
      sport: 'softball',
      level: '10u',
      position: 'lf',
      category: 'runner-2b',
      title: 'Single to Left, Runner on Second',
      description:
        'You play left field. There is a runner on second. A ground ball single comes to you and the runner is heading for home.',
      outs: 1,
      runners: ['2b'],
      question: 'Where does your throw go?',
      best: {
        id: 'youth-10u-002-best',
        label: 'Low, hard throw through the cutoff',
        description:
          'Throw at the cutoff player\'s chest. If the play at home is close, it goes through. If not, they cut it.',
        coaching_cue:
          'Hit the cutoff. A low throw can be caught and redirected; a high throw can\'t.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'cutoff-lf-home',
          playerMovements: [
            { position: 'lf', target: 'lf-front' },
            { position: '3b', target: 'cutoff-lf-home' },
            { position: 'c', target: 'home' },
            { position: 'p', target: 'backup-home' },
          ],
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      ok: {
        id: 'youth-10u-002-ok',
        label: 'Throw all the way home in the air',
        description: 'If it is perfect you might get the runner. If not, the batter takes second.',
        coaching_cue: 'Long throws in the air are slow and hard to aim. Keep it low.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'home',
          playerMovements: [
            { position: 'lf', target: 'lf-front' },
            { position: 'c', target: 'home' },
          ],
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      bad: {
        id: 'youth-10u-002-bad',
        label: 'Hold the ball',
        description: 'The run scores and the batter may take an extra base.',
        coaching_cue: 'Every second you hold the ball, runners keep going.',
        animation: {
          ballStart: 'lf-front',
          ballEnd: 'lf-front',
          playerMovements: [{ position: 'lf', target: 'lf-front' }],
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'youth-10u-003',
      version: 2,
      sport: 'baseball',
      level: '10u',
      position: 'rf',
      category: 'situational-awareness',
      title: 'Right Fielder on a Ground Ball to Short',
      description:
        'You play right field. Nobody is on base. The batter hits a ground ball to the shortstop.',
      outs: 0,
      runners: [],
      question: 'Where should you run?',
      best: {
        id: 'youth-10u-003-best',
        label: 'Run to back up first base',
        description: 'Get behind first base, in foul ground, in case the throw gets past.',
        coaching_cue:
          'Every player has a job on every play. On throws to first, right field backs up the bag.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: '1base' },
            { position: 'rf', target: 'backup-1b' },
          ],
        },
      },
      ok: {
        id: 'youth-10u-003-ok',
        label: 'Jog in toward second base',
        description: 'Moving is better than standing, but no one is backing up the throw.',
        coaching_cue: 'Think about where the ball is going next: first base.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: '1base' },
            { position: 'rf', target: 'backup-2b-right' },
          ],
        },
      },
      bad: {
        id: 'youth-10u-003-bad',
        label: 'Stand still and watch',
        description: 'If the throw gets past first base, the runner goes to second or third.',
        coaching_cue: 'No one stands still in the outfield. Move on every ball.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'backup-1b',
          playerMovements: [{ position: '1b', target: '1base' }],
        },
      },
      difficulty: 'easy',
    },
    {
      id: 'youth-10u-004',
      version: 2,
      sport: 'softball',
      level: '10u',
      position: 'c',
      category: 'runners-1b-2b',
      title: 'Dribbler in Front of Home, Two Runners On',
      description:
        'You are the catcher. Runners are on first and second. The batter hits a slow roller just in front of home plate.',
      outs: 1,
      runners: ['1b', '2b'],
      question: 'What is your best throw?',
      best: {
        id: 'youth-10u-004-best',
        label: 'Throw to first for the sure out',
        description: 'The runners move up, but you get an out and avoid a wild throw.',
        coaching_cue:
          'The runners already have a big head start. Take the out you know you can get.',
        animation: {
          ballStart: 'c',
          ballEnd: '1base',
          playerMovements: [
            { position: 'c', target: 'home' },
            { position: '1b', target: '1base' },
            { position: 'rf', target: 'backup-1b' },
          ],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      ok: {
        id: 'youth-10u-004-ok',
        label: 'Throw to third for the lead runner',
        description: 'A great play if it works, but the runner is probably already there.',
        coaching_cue: 'Going for the lead runner is smart only when you can beat them.',
        animation: {
          ballStart: 'c',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      bad: {
        id: 'youth-10u-004-bad',
        label: 'Throw to second',
        description: 'The runner from first is almost there. Everyone is safe.',
        coaching_cue: 'Picking the throw nobody can win gives the other team a free runner.',
        animation: {
          ballStart: 'c',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'youth-10u-005',
      version: 2,
      sport: 'baseball',
      level: '10u',
      position: 'ss',
      category: 'double-play-ball',
      title: 'Your First Double Play',
      description:
        'You are the shortstop. Runner on first, nobody out. A ground ball is hit right at you. The second baseman is running to cover second.',
      outs: 0,
      runners: ['1b'],
      question: 'What is your first move?',
      best: {
        id: 'youth-10u-005-best',
        label: 'Throw to the second baseman at the bag',
        description: 'Get the runner at second, then the second baseman throws to first.',
        coaching_cue:
          'Get the lead runner first. Give your partner a firm, chest-high throw so they can turn it.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [
            { position: '2b', target: '2base' },
            { position: '1b', target: '1base' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'youth-10u-005-ok',
        label: 'Throw to first for one sure out',
        description: 'You get one out but leave a runner at second.',
        coaching_cue: 'One out is fine, but you had a chance at two.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'youth-10u-005-bad',
        label: 'Chase the runner to tag them',
        description: 'The runner gets away and the batter reaches first.',
        coaching_cue: 'Chasing runners wastes time. Throw to a base for a force out.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2b',
          playerMovements: [{ position: 'ss', target: 'mound-2b-mid' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      difficulty: 'easy',
    },

    // ----- 12U -----
    {
      id: 'youth-12u-001',
      version: 2,
      sport: 'baseball',
      level: '12u',
      position: 'lf',
      category: 'runner-3b',
      title: 'Fly Ball to Left, Runner Tagging from Third',
      description:
        'You play left field. Runner on third, one out. A medium fly ball comes to you. The runner is tagging up to score.',
      outs: 1,
      runners: ['3b'],
      question: 'How do you catch and throw?',
      best: {
        id: 'youth-12u-001-best',
        label: 'Catch it moving toward home, then throw low',
        description: 'Start a step behind the ball, catch it coming forward and throw on a line to the cutoff.',
        coaching_cue:
          'Your momentum adds power to the throw. Catch on your throwing side, moving toward the target.',
        animation: {
          ballStart: 'lf',
          ballEnd: 'home',
          playerMovements: [
            { position: '3b', target: 'cutoff-lf-home' },
            { position: 'c', target: 'home' },
            { position: 'p', target: 'backup-home' },
          ],
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      ok: {
        id: 'youth-12u-001-ok',
        label: 'Catch it standing still, then throw home',
        description: 'The catch is safe, but the throw has less behind it.',
        coaching_cue: 'Standing still costs you speed and distance on the throw.',
        animation: {
          ballStart: 'lf',
          ballEnd: 'cutoff-lf-home',
          playerMovements: [
            { position: '3b', target: 'cutoff-lf-home' },
            { position: 'c', target: 'home' },
          ],
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      bad: {
        id: 'youth-12u-001-bad',
        label: 'Catch it and lob it to the shortstop',
        description: 'The run scores easily.',
        coaching_cue: 'Know the situation before the pitch: a runner on third with one out means a throw home.',
        animation: {
          ballStart: 'lf',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'youth-12u-002',
      version: 2,
      sport: 'softball',
      level: '12u',
      position: '3b',
      category: 'double-play-ball',
      title: 'Ground Ball at Third, Runners on First and Second',
      description:
        'You play third base. Runners on first and second, nobody out. A ground ball is hit to you right next to third base.',
      outs: 0,
      runners: ['1b', '2b'],
      question: 'What is the best play?',
      best: {
        id: 'youth-12u-002-best',
        label: 'Step on third, then throw to first',
        description: 'The runner from second is forced at third. Step on the bag and throw out the batter.',
        coaching_cue:
          'The ball took you to the bag, so use it. Two outs, and the lead runner never reaches third.',
        animation: {
          ballStart: '3b',
          ballEnd: '1base',
          playerMovements: [
            { position: '3b', target: '3base' },
            { position: '1b', target: '1base' },
            { position: 'rf', target: 'backup-1b' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'youth-12u-002-ok',
        label: 'Step on third and hold the ball',
        description: 'You get the lead runner, but miss a chance at a second out.',
        coaching_cue: 'Good first out. Finish the play when you have time.',
        animation: {
          ballStart: '3b',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'youth-12u-002-bad',
        label: 'Throw home',
        description: 'Nobody is forced at home, and the runners are not going there.',
        coaching_cue: 'Know where the force outs are: third, second and first. Not home.',
        animation: {
          ballStart: '3b',
          ballEnd: 'home',
          playerMovements: [{ position: 'c', target: 'home' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'youth-12u-003',
      version: 2,
      sport: 'baseball',
      level: '12u',
      position: 'c',
      category: 'pop-up-priority',
      title: 'Pop Up Behind Home Plate',
      description: 'You are catching. The batter pops the ball straight up behind home plate.',
      outs: 1,
      runners: [],
      question: 'What do you do first?',
      best: {
        id: 'youth-12u-003-best',
        label: 'Find the ball, then toss your mask away from it',
        description: 'Turn your back to the field, locate the ball, then throw the mask where you won\'t trip on it.',
        coaching_cue:
          'Find it, then toss the mask. Catcher pop-ups drift back toward the field, so face the backstop.',
        animation: {
          ballStart: 'home',
          ballEnd: 'backup-home',
          playerMovements: [{ position: 'c', target: 'backup-home' }],
        },
      },
      ok: {
        id: 'youth-12u-003-ok',
        label: 'Keep your mask on and go get it',
        description: 'You might catch it, but the mask blocks some of your view.',
        coaching_cue: 'Your mask can block your eyes on a high ball. Get rid of it once you know where the ball is.',
        animation: {
          ballStart: 'home',
          ballEnd: 'backup-home',
          playerMovements: [{ position: 'c', target: 'backup-home' }],
        },
      },
      bad: {
        id: 'youth-12u-003-bad',
        label: 'Throw your mask before you find the ball',
        description: 'You might throw it right where you need to run.',
        coaching_cue: 'Never throw the mask until you know where the ball is going.',
        animation: {
          ballStart: 'home',
          ballEnd: 'home',
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'youth-12u-004',
      version: 2,
      sport: 'softball',
      level: '12u',
      position: '2b',
      category: 'runners-1b-3b',
      title: 'Up by Four, Runners on First and Third',
      description:
        'You play second base. Your team leads by four runs in the 5th inning. Runners on first and third, one out. The infield is playing back. A ground ball comes to you.',
      outs: 1,
      runners: ['1b', '3b'],
      question: 'Where is your throw?',
      best: {
        id: 'youth-12u-004-best',
        label: 'Turn two: throw to second base',
        description: 'Two outs ends the inning. The run from third only scores if you don\'t finish it.',
        coaching_cue:
          'With a big lead, outs matter more than one run. The double play ends the inning.',
        animation: {
          ballStart: '2b',
          ballEnd: '2base',
          playerMovements: [
            { position: 'ss', target: '2base' },
            { position: '1b', target: '1base' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'youth-12u-004-ok',
        label: 'Throw to first for one out',
        description: 'One out, one run scores, and there are now two outs.',
        coaching_cue: 'Safe, but you gave up a run and a chance at a double play.',
        animation: {
          ballStart: '2b',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '3b', to: 'home' },
          ],
        },
      },
      bad: {
        id: 'youth-12u-004-bad',
        label: 'Throw home',
        description: 'The runner had a big head start. Everyone is safe.',
        coaching_cue: 'Playing back means you have already decided to give up the run for outs.',
        animation: {
          ballStart: '2b',
          ballEnd: 'home',
          playerMovements: [{ position: 'c', target: 'home' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '3b', to: 'home' },
          ],
        },
      },
      difficulty: 'hard',
    },
    {
      id: 'youth-12u-005',
      version: 2,
      sport: 'baseball',
      level: '12u',
      position: 'p',
      category: 'situational-awareness',
      title: 'Pitcher Covering First',
      description: 'You are pitching. Nobody on. The batter hits a ground ball to your left, toward the first baseman.',
      outs: 0,
      runners: [],
      question: 'What do you do as soon as the ball is hit?',
      best: {
        id: 'youth-12u-005-best',
        label: 'Sprint toward the line, then run up it to the bag',
        description: 'Run at a spot a few steps up the line, then turn and run along it to take the toss.',
        coaching_cue:
          'On every ball hit to your left, break toward first. Running up the line keeps you out of the runner\'s path.',
        animation: {
          ballStart: '1b',
          ballEnd: '1base',
          playerMovements: [
            { position: 'p', target: '1base' },
            { position: 'rf', target: 'backup-1b' },
          ],
        },
      },
      ok: {
        id: 'youth-12u-005-ok',
        label: 'Run straight at the bag',
        description: 'You may get there, but you risk colliding with the runner.',
        coaching_cue: 'Straight at the bag means you arrive at the same spot as the runner. Use the line.',
        animation: {
          ballStart: '1b',
          ballEnd: '1base',
          playerMovements: [{ position: 'p', target: '1base' }],
        },
      },
      bad: {
        id: 'youth-12u-005-bad',
        label: 'Watch to see if the first baseman gets it',
        description: 'By the time you go, it\'s too late. Batter is safe.',
        coaching_cue: 'Don\'t wait and see. Pitchers break to first on every ball to their left.',
        animation: {
          ballStart: '1b',
          ballEnd: '1b',
        },
      },
      difficulty: 'easy',
    },

    // ========== MORE DOUBLE PLAYS, THROWING AND GAME SITUATIONS ==========

    {
      id: 'dp-2b-near-bag',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: '2b',
      category: 'double-play-ball',
      title: 'Ground Ball to Second Baseman Near the Bag',
      description:
        'Runner on first, one out. A ground ball takes you two steps from second base. The shortstop is coming to cover.',
      outs: 1,
      runners: ['1b'],
      question: 'How do you start the double play?',
      best: {
        id: 'dp-2b-near-bag-best',
        label: 'Step on second yourself and throw to first',
        description: 'You are closer than the shortstop. Take the bag and finish it.',
        coaching_cue:
          'If the ball carries you to the base, own it. Call off the shortstop, touch the bag, clear the runner and throw.',
        animation: {
          ballStart: '2b',
          ballEnd: '1base',
          playerMovements: [
            { position: '2b', target: '2base' },
            { position: '1b', target: '1base' },
            { position: 'ss', target: 'backup-2b-left' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'dp-2b-near-bag-ok',
        label: 'Backhand flip to the shortstop',
        description: 'Can work, but adds a handoff and slows the turn.',
        coaching_cue: 'Flips are for when you can\'t get to the bag. Fewer exchanges, fewer mistakes.',
        animation: {
          ballStart: '2b',
          ballEnd: '2base',
          playerMovements: [
            { position: 'ss', target: '2base' },
            { position: '1b', target: '1base' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'dp-2b-near-bag-bad',
        label: 'Try to tag the runner going by',
        description: 'Runner can slow up or dodge, and the double play is gone.',
        coaching_cue: 'The force is easier than a tag. Use the bag.',
        animation: {
          ballStart: '2b',
          ballEnd: '2b',
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'dp-ss-two-on',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'ss',
      category: 'double-play-ball',
      title: 'Shortstop Double Play With Two On',
      description:
        'Runners on first and second, nobody out. A routine ground ball is hit to you at shortstop, moving toward second.',
      outs: 0,
      runners: ['1b', '2b'],
      question: 'What is the best play?',
      best: {
        id: 'dp-ss-two-on-best',
        label: 'Step on second, throw to first',
        description: 'Two outs, the lead runner ends up at third with two down.',
        coaching_cue:
          'The ball took you to second. Two sure outs beat one risky one at third.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [
            { position: 'ss', target: '2base' },
            { position: '1b', target: '1base' },
            { position: '2b', target: 'backup-2b-right' },
          ],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      ok: {
        id: 'dp-ss-two-on-ok',
        label: 'Throw to third for the lead runner',
        description: 'Good if you are moving that way; here it\'s a harder throw against your momentum.',
        coaching_cue: 'Going to third is right when the ball takes you there. Read your momentum.',
        animation: {
          ballStart: 'ss',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      bad: {
        id: 'dp-ss-two-on-bad',
        label: 'Throw home',
        description: 'No runner is forced at home. Everyone is safe.',
        coaching_cue: 'With first and second occupied, the forces are at third, second and first.',
        animation: {
          ballStart: 'ss',
          ballEnd: 'home',
          playerMovements: [{ position: 'c', target: 'home' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'dp-comebacker',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'p',
      category: 'double-play-ball',
      title: 'Comebacker With a Runner on First',
      description: 'Runner on first, one out. A hard ground ball comes right back to you on the mound.',
      outs: 1,
      runners: ['1b'],
      question: 'Where do you throw?',
      best: {
        id: 'dp-comebacker-best',
        label: 'Turn and throw to the shortstop covering second',
        description: 'The shortstop takes the throw on a comebacker. Lead them to the bag.',
        coaching_cue:
          'Shortstop covers on comebackers. Turn glove-side, find the shortstop, and throw to the bag, not to the player.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: [
            { position: 'ss', target: '2base' },
            { position: '2b', target: 'backup-2b-right' },
            { position: '1b', target: '1base' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'dp-comebacker-ok',
        label: 'Take the sure out at first',
        description: 'One out, but a runner reaches second.',
        coaching_cue: 'Fine if you bobble it. With a clean pick, go for two.',
        animation: {
          ballStart: 'p',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'dp-comebacker-bad',
        label: 'Rush a throw to second before anyone is there',
        description: 'The ball sails into center field and runners advance.',
        coaching_cue: 'See your target before you throw. A half-second wait saves two bases.',
        animation: {
          ballStart: 'p',
          ballEnd: 'cf',
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'throw-slow-roller',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: '3b',
      category: 'throwing-accuracy',
      title: 'Slow Roller to Third, Fast Runner',
      description: 'Bases empty. A slow roller is dying on the grass in front of you. The batter is fast.',
      outs: 0,
      runners: [],
      question: 'How do you make the play?',
      best: {
        id: 'throw-slow-roller-best',
        label: 'Charge, barehand it, throw on the run',
        description: 'Pick it up with your bare hand off your left foot and throw from a low arm angle.',
        coaching_cue:
          'There is no time to set your feet. Barehand on the move and let the throw tail to the first baseman\'s glove side.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: '1base' },
            { position: 'rf', target: 'backup-1b' },
          ],
        },
      },
      ok: {
        id: 'throw-slow-roller-ok',
        label: 'Glove it, set your feet, throw',
        description: 'A good throw, but against a fast runner it is probably late.',
        coaching_cue: 'Setting your feet is right on routine plays. On slow rollers it costs a step.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: '1base',
          playerMovements: [
            { position: '3b', target: 'bunt-3b' },
            { position: '1b', target: '1base' },
          ],
        },
      },
      bad: {
        id: 'throw-slow-roller-bad',
        label: 'Rush an overhand throw without looking',
        description: 'The throw sails up the line and the runner takes second.',
        coaching_cue: 'Eyes on the target, even on the run. A wild throw is worse than no throw.',
        animation: {
          ballStart: 'bunt-3b',
          ballEnd: 'backup-1b',
          playerMovements: [{ position: '3b', target: 'bunt-3b' }],
        },
      },
      difficulty: 'hard',
    },
    {
      id: 'throw-of-crow-hop',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: 'cf',
      category: 'throwing-accuracy',
      title: 'Center Fielder Throwing to Third',
      description:
        'Runner on first, one out. Single to center field. The runner is rounding second and heading for third.',
      outs: 1,
      runners: ['1b'],
      question: 'How do you make the throw to third?',
      best: {
        id: 'throw-of-crow-hop-best',
        label: 'Crow hop and throw low through the cutoff',
        description: 'Use a crow hop for power and throw a line drive the cutoff can catch or let go.',
        coaching_cue:
          'Low and on line. The throw should reach third on one hop if the cutoff lets it through.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: '3base',
          playerMovements: [
            { position: 'cf', target: 'cf-front' },
            { position: 'ss', target: 'cutoff-cf-3b' },
            { position: '3b', target: '3base' },
            { position: 'p', target: 'backup-3b' },
          ],
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      ok: {
        id: 'throw-of-crow-hop-ok',
        label: 'Throw it all the way in the air',
        description: 'Might get there, but the batter takes second on the high throw.',
        coaching_cue: 'High throws take longer and can\'t be cut off.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: '3base',
          playerMovements: [
            { position: 'cf', target: 'cf-front' },
            { position: '3b', target: '3base' },
          ],
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      bad: {
        id: 'throw-of-crow-hop-bad',
        label: 'Lob a rainbow throw toward the base',
        description: 'The runner is safe and the batter takes second.',
        coaching_cue: 'Rainbow throws are slow and hard to handle. Drive the ball.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'backup-3b',
          playerMovements: [{ position: 'cf', target: 'cf-front' }],
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'throw-c-steal',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'c',
      category: 'throwing-accuracy',
      title: 'Catcher Throwing Out a Base Stealer',
      description: 'Runner on first, one out. The runner breaks for second on the pitch.',
      outs: 1,
      runners: ['1b'],
      question: 'Where should your throw go?',
      best: {
        id: 'throw-c-steal-best',
        label: 'Quick transfer, knee-high over the bag',
        description: 'Get rid of it fast and put it where the tag happens: low, on the base.',
        coaching_cue:
          'Quick feet, quick transfer. Aim knee-high over the bag so the fielder catches and tags in one motion.',
        animation: {
          ballStart: 'home',
          ballEnd: '2base',
          playerMovements: [
            { position: 'ss', target: '2base' },
            { position: 'cf', target: 'backup-2b-left' },
          ],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      ok: {
        id: 'throw-c-steal-ok',
        label: 'Big strong throw, chest high',
        description: 'On target but high. The fielder has to bring the glove down to tag.',
        coaching_cue: 'Chest high adds time to the tag. Lower is better.',
        animation: {
          ballStart: 'home',
          ballEnd: '2base',
          playerMovements: [{ position: 'ss', target: '2base' }],
          runnerMovements: [{ from: '1b', to: '2b' }],
        },
      },
      bad: {
        id: 'throw-c-steal-bad',
        label: 'Throw from your knees without a target',
        description: 'The throw goes into center field and the runner takes third.',
        coaching_cue: 'Only throw from your knees when you have practiced it. See the target every time.',
        animation: {
          ballStart: 'home',
          ballEnd: 'cf',
          runnerMovements: [{ from: '1b', to: '3b' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'aware-infield-fly',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'situational-awareness',
      title: 'Infield Fly With Runners on First and Second',
      description:
        'Runners on first and second, nobody out. The batter pops up an easy fly ball to you at shortstop. The umpire calls "infield fly".',
      outs: 0,
      runners: ['1b', '2b'],
      question: 'What should you do?',
      best: {
        id: 'aware-infield-fly-best',
        label: 'Catch it and check the runners',
        description: 'The batter is out either way. Catch it and watch for runners who wander off.',
        coaching_cue:
          'Infield fly: the batter is already out. Catch it, then look the runners back to their bases.',
        animation: {
          ballStart: 'home',
          ballEnd: 'ss',
        },
      },
      ok: {
        id: 'aware-infield-fly-ok',
        label: 'Catch it and throw to second',
        description: 'Fine, but there is no force: the runners only need to tag up.',
        coaching_cue: 'After an infield fly there are no force plays. Throw only if a runner is off the base.',
        animation: {
          ballStart: 'ss',
          ballEnd: '2base',
          playerMovements: [{ position: '2b', target: '2base' }],
        },
      },
      bad: {
        id: 'aware-infield-fly-bad',
        label: 'Let it drop to start a double play',
        description: 'The batter is already out by rule, and the forces are gone. Runners may advance.',
        coaching_cue: 'The infield fly rule exists to stop this trick. Just catch the ball.',
        animation: {
          ballStart: 'home',
          ballEnd: 'ss',
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      difficulty: 'hard',
    },
    {
      id: 'aware-infield-in',
      version: 2,
      sport: 'softball',
      level: 'high-school',
      position: '3b',
      category: 'situational-awareness',
      title: 'Tie Game, Last Inning, Runner on Third',
      description:
        'Tie game, bottom of the last inning. Runner on third, one out. The winning run is 60 feet from home.',
      outs: 1,
      runners: ['3b'],
      question: 'How should the infield play?',
      best: {
        id: 'aware-infield-in-best',
        label: 'Play in and throw home on a ground ball',
        description: 'Cut off the winning run. Every ground ball goes home.',
        coaching_cue:
          'When one run ends the game, the out at first means nothing. Play in, and the throw goes home.',
        animation: {
          ballStart: '3b',
          ballEnd: 'home',
          playerMovements: [
            { position: 'c', target: 'home' },
            { position: 'p', target: 'backup-home' },
          ],
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      ok: {
        id: 'aware-infield-in-ok',
        label: 'Play halfway and decide on contact',
        description: 'You cover more ground, but slow grounders score the run.',
        coaching_cue: 'Halfway is a compromise. In this spot, you can\'t give up the run.',
        animation: {
          ballStart: '3b',
          ballEnd: 'home',
          playerMovements: [{ position: 'c', target: 'home' }],
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      bad: {
        id: 'aware-infield-in-bad',
        label: 'Play back and take the out at first',
        description: 'The out at first doesn\'t matter. The winning run scores.',
        coaching_cue: 'Know the score and inning before every pitch.',
        animation: {
          ballStart: '3b',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
          runnerMovements: [{ from: '3b', to: 'home' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'aware-of-shallow',
      version: 2,
      sport: 'baseball',
      level: 'college',
      position: 'cf',
      category: 'situational-awareness',
      title: 'Outfield Depth With the Winning Run on Second',
      description:
        'Tie game, bottom of the last inning. Runner on second, two outs. You are the center fielder.',
      outs: 2,
      runners: ['2b'],
      question: 'Where should you play before the pitch?',
      best: {
        id: 'aware-of-shallow-best',
        label: 'Play shallow to throw out the runner at home',
        description: 'Any single scores the run unless you are close enough to throw home.',
        coaching_cue:
          'A ball over your head and a single both lose the game. Only shallow depth gives you a chance on the single.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'home',
          playerMovements: [
            { position: 'cf', target: 'cf-front' },
            { position: 'c', target: 'home' },
            { position: 'p', target: 'backup-home' },
          ],
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      ok: {
        id: 'aware-of-shallow-ok',
        label: 'Normal depth',
        description: 'A routine single will likely score the run.',
        coaching_cue: 'Normal depth plays for normal innings. This one is different.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'cutoff-cf-home',
          playerMovements: [{ position: 'cf', target: 'cf-front' }],
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      bad: {
        id: 'aware-of-shallow-bad',
        label: 'Play deep to stop extra-base hits',
        description: 'A double doesn\'t matter more than a single here. Any hit wins it for them.',
        coaching_cue: 'Playing deep only protects against hits that would win the game anyway.',
        animation: {
          ballStart: 'cf-front',
          ballEnd: 'cf-front',
          runnerMovements: [{ from: '2b', to: 'home' }],
        },
      },
      difficulty: 'hard',
    },
    {
      id: 'r2-look-back',
      version: 2,
      sport: 'baseball',
      level: 'high-school',
      position: 'ss',
      category: 'runner-2b',
      title: 'Ground Ball to Short, Runner on Second',
      description:
        'Runner on second, nobody out. A ground ball is hit to you at shortstop. The runner takes a big step toward third.',
      outs: 0,
      runners: ['2b'],
      question: 'What do you do?',
      best: {
        id: 'r2-look-back-best',
        label: 'Look the runner back, then throw to first',
        description: 'A quick look freezes the runner. Then get the out at first.',
        coaching_cue:
          'The runner is not forced. A look keeps them at second, then you take the sure out.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [
            { position: '1b', target: '1base' },
            { position: 'rf', target: 'backup-1b' },
          ],
        },
      },
      ok: {
        id: 'r2-look-back-ok',
        label: 'Throw to first right away',
        description: 'You get the out, but the runner can take third on the throw.',
        coaching_cue: 'Good out, but a runner on third with one out is dangerous.',
        animation: {
          ballStart: 'ss',
          ballEnd: '1base',
          playerMovements: [{ position: '1b', target: '1base' }],
          runnerMovements: [{ from: '2b', to: '3b' }],
        },
      },
      bad: {
        id: 'r2-look-back-bad',
        label: 'Throw late to third base',
        description: 'The runner is safe at third and the batter is safe at first.',
        coaching_cue: 'No force at third. You need a tag and a head start, and you have neither.',
        animation: {
          ballStart: 'ss',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
          runnerMovements: [{ from: '2b', to: '3b' }],
        },
      },
      difficulty: 'medium',
    },
    {
      id: 'r12-comebacker-sb',
      version: 2,
      sport: 'softball',
      level: 'college',
      position: 'p',
      category: 'runners-1b-2b',
      title: 'Comebacker With Runners on First and Second',
      description: 'Runners on first and second, one out. A ground ball comes right back to you in the circle.',
      outs: 1,
      runners: ['1b', '2b'],
      question: 'What is the best throw?',
      best: {
        id: 'r12-comebacker-sb-best',
        label: 'Throw to second to start the double play',
        description: 'Second base is straight behind you and the throw is short. Two outs end the inning.',
        coaching_cue:
          'With one out, the double play ends the inning. Second is the shortest turn from the circle.',
        animation: {
          ballStart: 'p',
          ballEnd: '2base',
          playerMovements: [
            { position: 'ss', target: '2base' },
            { position: '1b', target: '1base' },
          ],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      ok: {
        id: 'r12-comebacker-sb-ok',
        label: 'Throw to third for the lead runner',
        description: 'Gets a big out, but rarely a double play from there.',
        coaching_cue: 'Taking the lead runner is solid. Ending the inning is better.',
        animation: {
          ballStart: 'p',
          ballEnd: '3base',
          playerMovements: [{ position: '3b', target: '3base' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      bad: {
        id: 'r12-comebacker-sb-bad',
        label: 'Throw home',
        description: 'No runner is forced at home. Bases are loaded and no one is out on the play.',
        coaching_cue: 'Count the forces: third, second and first. Home is not one of them.',
        animation: {
          ballStart: 'p',
          ballEnd: 'home',
          playerMovements: [{ position: 'c', target: 'home' }],
          runnerMovements: [
            { from: '1b', to: '2b' },
            { from: '2b', to: '3b' },
          ],
        },
      },
      difficulty: 'medium',
    },
  ],

  metadata: {
    name: 'Starter Dataset',
    description:
      'Comprehensive set of 60 high-quality, high-school to college level scenarios for baseball and softball.',
    sport: 'baseball', // primary sport for the starter set
    levels: ['high-school', 'college'],
  },
};

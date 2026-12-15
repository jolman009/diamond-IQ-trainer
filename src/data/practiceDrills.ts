import type { Category, Level, Position } from '@/types/scenario';

/**
 * Practice drill library
 *
 * On-field drills a coach can put in a practice plan. Each drill says which
 * situations (scenario categories) it trains, so the plan suggestion can turn
 * "the team keeps missing bunt coverage" into field work.
 *
 * Saved plans refer to drills by id, so keep ids stable. To add a drill, add
 * an entry here; nothing in the database needs to change.
 */

export type DrillPhase = 'warmup' | 'focus' | 'live';

export interface PracticeDrill {
  id: string;
  name: string;
  /** Where it fits in a practice: warm-up, a focus block, or the live block. */
  phase: DrillPhase;
  /** Usual length in minutes. */
  minutes: number;
  /** One line on what it is. */
  summary: string;
  /** How to set it up. */
  setup: string;
  coachingPoints: string[];
  equipment: string[];
  /** Fewest players it works with. */
  minPlayers: number;
  /** Situations it trains. */
  categories: Category[];
  /** Positions that get the most out of it. Empty means the whole team. */
  positions: Position[];
  /** Levels it suits. Left out means every level. */
  levels?: Level[];
}

const OLDER: Level[] = ['12u', 'high-school', 'college'];

export const PRACTICE_DRILLS: PracticeDrill[] = [
  // ---------------------------------------------------------------- warm-ups
  {
    id: 'throwing-progression',
    name: 'Throwing progression',
    phase: 'warmup',
    minutes: 10,
    summary: 'Partner throwing that builds from wrist flips to long toss.',
    setup:
      'Partners on a line, 20 ft apart. Wrist flips, one knee, then standing. Back up every 10 throws out to 90-120 ft (shorter for young players).',
    coachingPoints: [
      'Point the glove side at the target and finish over the front leg.',
      'Four-seam grip every throw.',
      'Chest-high target; the partner gives a glove target before each throw.',
    ],
    equipment: ['Balls'],
    minPlayers: 2,
    categories: ['throwing-accuracy'],
    positions: [],
  },
  {
    id: 'four-corner-throwing',
    name: 'Four-corner throwing',
    phase: 'warmup',
    minutes: 10,
    summary: 'Players at each base throw around the horn, then reverse.',
    setup:
      'Split players among the four bases. Throw around the horn, follow your throw. Reverse direction every two minutes; then add a tag at each base.',
    coachingPoints: [
      'Catch the ball out front and turn the feet before throwing.',
      'Quick, clean transfer from glove to hand.',
      'Throw to the base side the receiver needs for the tag.',
    ],
    equipment: ['Balls', 'Bases'],
    minPlayers: 4,
    categories: ['throwing-accuracy', 'double-play-ball'],
    positions: [],
  },
  {
    id: 'relay-race',
    name: 'Relay race',
    phase: 'warmup',
    minutes: 10,
    summary: 'Teams race the ball down a line of relay players and back.',
    setup:
      'Two or three lines of 4-5 players, 60-90 ft apart from each other. The ball goes down the line and back. First team back wins; a drop restarts it.',
    coachingPoints: [
      'Turn glove side toward the thrower to catch and throw in one motion.',
      'Arms up and loud so the thrower can find you.',
      'Throw through the relay player, chest high.',
    ],
    equipment: ['Balls', 'Cones'],
    minPlayers: 8,
    categories: ['cutoff-relay', 'throwing-accuracy'],
    positions: [],
  },
  {
    id: 'call-it-fly-balls',
    name: 'Call-it fly balls',
    phase: 'warmup',
    minutes: 10,
    summary: 'Pairs chase toss or fungo fly balls between them and must call it.',
    setup:
      'Two players 30 ft apart. Coach tosses or hits a fly ball between them. Whoever takes it calls "Ball! Ball! Ball!", the other calls the name and peels off.',
    coachingPoints: [
      'Call it loud, three times, and only once you know you can get there.',
      'The player who does not take it peels off behind and backs up.',
      'Outfielders coming in have priority over infielders going out.',
    ],
    equipment: ['Balls', 'Fungo bat'],
    minPlayers: 2,
    categories: ['pop-up-priority'],
    positions: [],
  },
  {
    id: 'ready-position-reaction',
    name: 'Ready-position reaction',
    phase: 'warmup',
    minutes: 8,
    summary: 'Fielders take a ready position and react to a coach pointing or rolling balls.',
    setup:
      'Fielders in a line or at their positions. Coach simulates a pitch; fielders step into ready position, then react to a point (left, right, in, back) or a rolled ball.',
    coachingPoints: [
      'Small step or hop as the ball crosses the plate.',
      'Weight on the balls of the feet, glove out front.',
      'First step is a drop step or crossover, never a false step back.',
    ],
    equipment: ['Balls'],
    minPlayers: 2,
    categories: ['bases-empty', 'situational-awareness'],
    positions: [],
  },

  // ------------------------------------------------------------ focus drills
  {
    id: 'bunt-coverage-walkthrough',
    name: 'Bunt coverage walk-through',
    phase: 'focus',
    minutes: 15,
    summary: 'Walk every bunt coverage at half speed, then full speed, by situation.',
    setup:
      'Full defense on the field, runner on first. Coach rolls bunts to the first-base side, third-base side and to the pitcher. Call the coverage before each rep; repeat with runners on first and second.',
    coachingPoints: [
      'Say the coverage out loud before the pitch: who charges, who covers first, who covers second and third.',
      'Catcher calls where the throw goes; the fielder throws where the catcher says.',
      'With nobody out, take the sure out at first unless the lead runner is clearly beaten.',
      'Middle infielders and outfielders back up their bases.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners'],
    minPlayers: 7,
    categories: ['bunt-defense', 'runner-1b', 'runners-1b-2b'],
    positions: ['p', 'c', '1b', '3b', '2b', 'ss'],
  },
  {
    id: 'bunt-fielding-stations',
    name: 'Bunt fielding stations',
    phase: 'focus',
    minutes: 12,
    summary: 'Pitchers, catchers and corners field rolled bunts and throw to the right base.',
    setup:
      'Rolled bunts in front of the plate and down each line. Each fielder charges, fields, and throws to first, second or third as the coach calls.',
    coachingPoints: [
      'Glove and bare hand together on a moving ball; bare hand only on a dead ball.',
      'Field it with feet already turning toward the throw.',
      'Catcher: go around the ball so you are facing the base you throw to.',
    ],
    equipment: ['Balls', 'Bases'],
    minPlayers: 4,
    categories: ['bunt-defense'],
    positions: ['p', 'c', '1b', '3b'],
  },
  {
    id: 'squeeze-defense',
    name: 'Squeeze defense',
    phase: 'focus',
    minutes: 12,
    summary: 'Runner on third, less than two outs: defend the squeeze and the contact play.',
    setup:
      'Runner on third, batter squares late. Coach rolls bunts at different speeds. The defense decides: flip home, or take the sure out at first.',
    coachingPoints: [
      'Corners come in on the pitch only when the batter shows bunt.',
      'Pitcher fields it and flips to the plate with the glove-side underhand toss if the runner is close.',
      'If you cannot get the runner, get the out at first.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners'],
    minPlayers: 6,
    categories: ['runner-3b', 'bunt-defense'],
    positions: ['p', 'c', '1b', '3b'],
    levels: OLDER,
  },
  {
    id: 'first-and-third-defense',
    name: 'First-and-third defense',
    phase: 'focus',
    minutes: 15,
    summary: 'Practise the team\'s double-steal defenses with runners on first and third.',
    setup:
      'Runners on first and third, live catcher and middle infielders. Coach signals a defense (throw through, cut, fake, throw to third). Runners go on random pitches.',
    coachingPoints: [
      'Everyone knows the call before the pitch.',
      'Catcher checks the runner at third before throwing.',
      'The cut player yells "Cut!" or "Home!" for the infielder receiving it.',
      'With two outs, a tag on the runner going to second ends the inning; the run counts only if it crosses the plate first.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners', 'Catcher gear'],
    minPlayers: 7,
    categories: ['runners-1b-3b'],
    positions: ['c', 'p', '2b', 'ss', '1b', '3b'],
    levels: OLDER,
  },
  {
    id: 'cutoff-relay-alignment',
    name: 'Cutoff and relay alignment',
    phase: 'focus',
    minutes: 15,
    summary: 'Full defense lines up the cutoff and relay on hits to every part of the outfield.',
    setup:
      'Full defense, coach hits or throws to each outfield spot with runners in different places. Walk it once, then full speed with runners.',
    coachingPoints: [
      'Cutoff lines up between the ball and the target base; the catcher or base player calls the line ("Left! Left!").',
      'Relay player goes out far enough that the outfielder can reach them on a line.',
      'The receiving player calls "Cut!", "Cut two!" or nothing (let it go).',
      'The pitcher backs up the base the lead runner is heading to.',
    ],
    equipment: ['Balls', 'Bases', 'Fungo bat'],
    minPlayers: 9,
    categories: ['cutoff-relay', 'throwing-accuracy', 'runner-1b', 'runner-2b'],
    positions: [],
  },
  {
    id: 'outfield-crow-hop',
    name: 'Outfield crow hop to the right base',
    phase: 'focus',
    minutes: 12,
    summary: 'Outfielders field base hits on the move and throw to the base the coach calls.',
    setup:
      'Outfielders in a line in center. Coach rolls or hits singles; before each ball the coach names runners. The fielder throws through the cutoff to the right base.',
    coachingPoints: [
      'Know where the throw goes before the ball is hit.',
      'Field the ball on the glove side, crow hop through it.',
      'Low throw that hits the cutoff chest high.',
    ],
    equipment: ['Balls', 'Fungo bat', 'Bases'],
    minPlayers: 3,
    categories: ['throwing-accuracy', 'runner-1b', 'runner-2b', 'cutoff-relay'],
    positions: ['lf', 'cf', 'rf'],
  },
  {
    id: 'double-play-feeds',
    name: 'Double-play feeds and turns',
    phase: 'focus',
    minutes: 15,
    summary: 'Middle infielders and corners practise feeds and pivots for 6-4-3, 4-6-3 and 5-4-3.',
    setup:
      'Infielders at positions, runner on first. Coach hits or rolls grounders. Start at half speed, then add a live runner from first.',
    coachingPoints: [
      'Get the sure out first: the lead out matters more than the turn.',
      'Short feed: underhand when close, backhand flip to the side, firm throw when far.',
      'Pivot player: get to the bag early, show a target, clear the runner.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners'],
    minPlayers: 5,
    categories: ['double-play-ball', 'runner-1b', 'runners-1b-2b', 'bases-loaded'],
    positions: ['2b', 'ss', '3b', '1b'],
  },
  {
    id: 'pop-up-priority-ladder',
    name: 'Pop-up priority ladder',
    phase: 'focus',
    minutes: 12,
    summary: 'Fly balls between fielders who share territory, called by priority.',
    setup:
      'Full defense. Coach hits pop-ups between pairs and trios (1B/2B/RF, SS/3B/LF, catcher and corners). After each ball, ask who had priority and why.',
    coachingPoints: [
      'Priority: center fielder, then corner outfielders, then shortstop, second, third and first, then pitcher and catcher.',
      'Moving in beats moving back: outfielders take balls over infielders.',
      'Pitchers point and let others catch it.',
    ],
    equipment: ['Balls', 'Fungo bat'],
    minPlayers: 6,
    categories: ['pop-up-priority', 'situational-awareness'],
    positions: [],
  },
  {
    id: 'bloop-triangle',
    name: 'Bloop-ball triangle',
    phase: 'focus',
    minutes: 10,
    summary: 'Short flies dropped between an infielder and two outfielders.',
    setup:
      'One infielder and two outfielders form a triangle. Coach tosses or hits bloops into the middle. Rotate positions every five balls.',
    coachingPoints: [
      'The outfielder calls first and loudest.',
      'The infielder keeps going until called off.',
      'Never stop calling: two players saying nothing is how balls drop.',
    ],
    equipment: ['Balls', 'Fungo bat'],
    minPlayers: 3,
    categories: ['pop-up-priority'],
    positions: ['2b', 'ss', 'lf', 'cf', 'rf'],
  },
  {
    id: 'infield-in-decisions',
    name: 'Infield in: home or first?',
    phase: 'focus',
    minutes: 12,
    summary: 'Runner on third, infield in: decide between the play at home and the sure out.',
    setup:
      'Infield in, runner on third (then second and third). Coach changes the score and outs before each grounder. Runner reads the ball and goes or holds.',
    coachingPoints: [
      'Look the runner back before throwing to first.',
      'If the runner breaks, throw home; if the runner holds, get the out.',
      'Catcher calls the play loud: "Home!" or "One!"',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners', 'Catcher gear'],
    minPlayers: 6,
    categories: ['runner-3b', 'runners-2b-3b', 'bases-loaded'],
    positions: ['ss', '2b', '3b', '1b', 'c'],
  },
  {
    id: 'force-at-home',
    name: 'Bases loaded: force at home',
    phase: 'focus',
    minutes: 12,
    summary: 'Bases loaded grounders: force at home, then home-to-first double plays.',
    setup:
      'Runners on all three bases. Coach hits grounders around the infield with different outs. Catcher takes the force like a first baseman and turns to first.',
    coachingPoints: [
      'Less than two outs and the infield in: the out at home first.',
      'Two outs: take the easiest out anywhere.',
      'Catcher: foot on the front of the plate, step toward the throw, clear out of the runner\'s path.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners', 'Catcher gear'],
    minPlayers: 7,
    categories: ['bases-loaded', 'double-play-ball'],
    positions: ['c', '1b', '3b', 'ss', '2b', 'p'],
  },
  {
    id: 'lead-runner-decisions',
    name: 'Lead runner or sure out?',
    phase: 'focus',
    minutes: 12,
    summary: 'Runners on first and second: force at third, turn two, or take one.',
    setup:
      'Runners on first and second. Coach changes outs and ball speed. The fielder calls the base before fielding and the defense reacts.',
    coachingPoints: [
      'Decide before the pitch: "If it\'s to me, I go to ___."',
      'Slow roller: take the sure out.',
      'Hard ball at third with nobody out: step on third and throw across.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners'],
    minPlayers: 6,
    categories: ['runners-1b-2b', 'double-play-ball'],
    positions: ['3b', 'ss', '2b', '1b'],
  },
  {
    id: 'tag-up-throws',
    name: 'Tag-up throws home',
    phase: 'focus',
    minutes: 12,
    summary: 'Outfielders throw home on medium flies while runners tag from third.',
    setup:
      'Runner on third (add a runner on second). Coach hits medium-depth flies. Outfielders catch moving forward and throw through the cutoff to the plate.',
    coachingPoints: [
      'Set up a few steps behind the ball and catch it coming forward.',
      'Throw on a line through the cutoff; a one-hop throw is fine.',
      'Cutoff listens to the catcher: "Cut!" if the runner is safe, nothing if there is a play.',
    ],
    equipment: ['Balls', 'Fungo bat', 'Helmets for runners', 'Catcher gear'],
    minPlayers: 5,
    categories: ['runner-3b', 'runners-2b-3b', 'runners-1b-3b'],
    positions: ['lf', 'cf', 'rf', 'c', '1b'],
  },
  {
    id: 'rundown-drill',
    name: 'Rundowns',
    phase: 'focus',
    minutes: 10,
    summary: 'Two lines chase a runner between bases with as few throws as possible.',
    setup:
      'Lines at two bases with a runner between them. Run it back toward the base the runner came from. Rotate after each rep.',
    coachingPoints: [
      'Ball up and visible; no pump fakes.',
      'Run hard at the runner and make them commit.',
      'Throw when the receiver calls "Now!"; aim to finish in one or two throws.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners'],
    minPlayers: 5,
    categories: ['situational-awareness', 'runners-1b-3b', 'runner-1b'],
    positions: [],
  },
  {
    id: 'steal-coverage',
    name: 'Steal coverage and pickoffs',
    phase: 'focus',
    minutes: 12,
    summary: 'Catchers throw down on steals; middle infielders cover and apply the tag.',
    setup:
      'Runner on first (then second). Pitcher delivers or tries a pickoff. Catcher throws on the steal. Middle infielders know who covers before each pitch.',
    coachingPoints: [
      'Decide who covers second before the pitch (the open-mouth signal).',
      'The receiver straddles the bag and lets the ball travel to the tag.',
      'Outfielders back up every throw to a base.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners', 'Catcher gear'],
    minPlayers: 5,
    categories: ['runner-1b', 'runner-2b'],
    positions: ['c', 'p', '2b', 'ss', 'cf'],
    levels: OLDER,
  },
  {
    id: 'comebacker-check-runner',
    name: 'Comebackers: check the runner',
    phase: 'focus',
    minutes: 10,
    summary: 'Pitchers field comebackers, look the runner back and throw to the right base.',
    setup:
      'Pitchers at the mound or circle, runner on second or third. Coach hits comebackers. Pitcher checks the runner, then throws to first.',
    coachingPoints: [
      'Field it, turn to the runner, and run at them if they are off the base.',
      'Do not rush: a look holds the runner.',
      'Two outs: get the batter.',
    ],
    equipment: ['Balls', 'Bases'],
    minPlayers: 4,
    categories: ['runner-2b', 'runner-3b'],
    positions: ['p', '1b', 'ss', '3b'],
  },
  {
    id: 'slow-roller-charge',
    name: 'Slow rollers and charges',
    phase: 'focus',
    minutes: 10,
    summary: 'Infielders charge slow rollers and throw on the run.',
    setup:
      'Infielders in a line at third, short or second. Coach rolls slow balls. Charge, field, and throw to first.',
    coachingPoints: [
      'Charge hard, then slow down under control to field it.',
      'Glove or bare hand depending on whether it is still rolling.',
      'Throw from where you field it; do not take extra steps.',
    ],
    equipment: ['Balls', 'Bases'],
    minPlayers: 3,
    categories: ['bases-empty', 'bunt-defense'],
    positions: ['3b', 'ss', '2b', 'p'],
  },
  {
    id: 'routine-play-reps',
    name: 'Routine play reps',
    phase: 'focus',
    minutes: 12,
    summary: 'Grounders and flies with nobody on: make the easy play every time.',
    setup:
      'Full defense, bases empty. Coach hits grounders and fly balls around the field. The first baseman works on footwork at the bag.',
    coachingPoints: [
      'Two hands, get in front, then a firm chest-high throw.',
      'First baseman: get to the bag early and stretch only once the throw is on the way.',
      'Backups move on every ball.',
    ],
    equipment: ['Balls', 'Bases', 'Fungo bat'],
    minPlayers: 6,
    categories: ['bases-empty', 'throwing-accuracy'],
    positions: [],
  },
  {
    id: 'passed-ball-recovery',
    name: 'Passed ball recovery',
    phase: 'focus',
    minutes: 10,
    summary: 'Catchers chase passed balls; pitchers cover home for the tag.',
    setup:
      'Runner on third (then second and third). Coach drops balls to the backstop. Catcher retrieves and throws to the pitcher covering home.',
    coachingPoints: [
      'Pitcher sprints to the plate on any ball that gets by and gives a target.',
      'Catcher: slide or bend to the ball, spin, and throw underhand if close.',
      'Pitcher tags low in front of the plate; the runner slides into the tag.',
    ],
    equipment: ['Balls', 'Bases', 'Helmets for runners', 'Catcher gear'],
    minPlayers: 3,
    categories: ['runners-2b-3b', 'runner-3b'],
    positions: ['c', 'p'],
  },
  {
    id: 'backup-responsibilities',
    name: 'Backup responsibilities',
    phase: 'focus',
    minutes: 10,
    summary: 'Every player runs to their backup spot as coach calls out plays.',
    setup:
      'Full defense. Coach names a play ("single to left, runner on first") and points. Everyone moves to where they would be; freeze and check.',
    coachingPoints: [
      'No one stands still on a batted ball.',
      'Pitcher backs up home or third on hits to the outfield.',
      'Outfielders back up throws to their side of the infield.',
    ],
    equipment: ['Bases'],
    minPlayers: 9,
    categories: ['situational-awareness', 'cutoff-relay', 'bases-empty'],
    positions: [],
  },
  {
    id: 'what-if-calls',
    name: '"What if?" pre-pitch calls',
    phase: 'focus',
    minutes: 8,
    summary: 'Before each pitch, fielders say where they will go if the ball comes to them.',
    setup:
      'Full defense. Coach sets runners, outs and score. Before each pitch the coach points at a fielder, who says their play out loud. Then hit it.',
    coachingPoints: [
      'Know the outs, the runners and the batter\'s speed before every pitch.',
      'Say it out loud to the players around you.',
      'Two outs: take the easiest out.',
    ],
    equipment: ['Balls', 'Bases', 'Fungo bat'],
    minPlayers: 6,
    categories: ['situational-awareness', 'runners-1b-2b', 'bases-loaded', 'runners-2b-3b'],
    positions: [],
  },

  // ------------------------------------------------------------- live blocks
  {
    id: 'live-situational-scrimmage',
    name: 'Live situational scrimmage',
    phase: 'live',
    minutes: 20,
    summary: 'Coach sets runners and outs, hitters hit live, the defense plays it out.',
    setup:
      'Full defense; the rest hit (off a coach, machine or pitcher) and run. Coach sets the situation before each batter. Rotate after three outs or six batters.',
    coachingPoints: [
      'Stop the play when a decision is wrong and ask the player what they saw.',
      'Repeat the situations from today\'s focus blocks more often.',
      'Praise the right decision, even if the throw was off.',
    ],
    equipment: ['Balls', 'Bases', 'Bats', 'Helmets'],
    minPlayers: 10,
    categories: [
      'bases-empty',
      'runner-1b',
      'runner-2b',
      'runner-3b',
      'runners-1b-2b',
      'runners-1b-3b',
      'runners-2b-3b',
      'bases-loaded',
      'double-play-ball',
      'cutoff-relay',
      'situational-awareness',
    ],
    positions: [],
  },
  {
    id: 'fungo-situations',
    name: 'Fungo situations with live runners',
    phase: 'live',
    minutes: 20,
    summary: 'Coach hits fungo to a full defense while base runners run live.',
    setup:
      'Full defense, extra players run the bases. Coach sets runners and outs, hits fungo anywhere, and the play runs at game speed.',
    coachingPoints: [
      'Call the situation out loud before each ball.',
      'Runners make honest reads so the defense has to decide.',
      'Run the same situation two or three times in a row so the fix sticks.',
    ],
    equipment: ['Balls', 'Bases', 'Fungo bat', 'Helmets for runners'],
    minPlayers: 9,
    categories: [
      'runner-1b',
      'runner-2b',
      'runner-3b',
      'runners-1b-2b',
      'runners-1b-3b',
      'runners-2b-3b',
      'bases-loaded',
      'double-play-ball',
      'cutoff-relay',
      'throwing-accuracy',
      'pop-up-priority',
    ],
    positions: [],
  },
  {
    id: 'live-bunt-game',
    name: 'Live bunt game',
    phase: 'live',
    minutes: 15,
    summary: 'Batters bunt live against a full defense; runners try to advance.',
    setup:
      'Full defense, a runner on first (or first and second, or third for squeezes). Batters must bunt. Offense scores a point for advancing, defense for the lead-runner out.',
    coachingPoints: [
      'Defense calls the coverage before every pitch.',
      'Catcher directs every throw.',
      'Swap offense and defense halfway.',
    ],
    equipment: ['Balls', 'Bases', 'Bats', 'Helmets'],
    minPlayers: 10,
    categories: ['bunt-defense', 'runner-1b', 'runners-1b-2b', 'runner-3b'],
    positions: [],
  },
];

const drillsById = new Map(PRACTICE_DRILLS.map((d) => [d.id, d]));

export function getDrill(id: string | undefined): PracticeDrill | undefined {
  return id ? drillsById.get(id) : undefined;
}

export const PHASE_LABEL: Record<DrillPhase, string> = {
  warmup: 'Warm-up',
  focus: 'Focus drill',
  live: 'Live',
};

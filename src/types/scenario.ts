import { z } from 'zod';

/**
 * ScenarioV2 Schema
 * The complete definition of a baseball/softball training scenario.
 * Versioned to support future migrations without breaking existing data.
 */

export const SportEnum = z.enum(['baseball', 'softball']);
export type Sport = z.infer<typeof SportEnum>;

export const LevelEnum = z.enum(['8u', '10u', '12u', 'high-school', 'college']);
export type Level = z.infer<typeof LevelEnum>;

export const PositionEnum = z.enum([
  'c',  // catcher
  '1b', // first base
  '2b', // second base
  '3b', // third base
  'ss', // shortstop
  'lf', // left field
  'cf', // center field
  'rf', // right field
  'p',  // pitcher
  'dh', // designated hitter
]);
export type Position = z.infer<typeof PositionEnum>;

// Animation location can be a fielding position, a base, or a special zone
export const AnimationLocationEnum = z.enum([
  'c', '1b', '2b', '3b', 'ss', 'lf', 'cf', 'rf', 'p',
  'home', '1base', '2base', '3base',
  'bunt-1b', 'bunt-3b', // Bunt zones on foul lines
  'bunt-1b-inside', 'bunt-3b-inside', // Between foul line and mound (backup positions)
  'backup-3b', 'backup-1b', // Behind the bases in foul territory (for backing up plays)
  'backup-rf-foul', // RF backup position: 20-30 ft behind 1B on foul line (bunt coverage)
  'backup-lf-foul', // LF backup position: 20-30 ft behind 3B on foul line (bunt coverage)
  'backup-cf-shallow', // CF shallow backup position: behind 2B area (bunt coverage)
  // Where a hit lands or is fielded in the outfield
  'lf-front', 'cf-front', 'rf-front', // Single fielded in front of the outfielder
  'shallow-lf', 'shallow-cf', 'shallow-rf', // Pop fly between the infield and outfield
  'lf-corner', 'rf-corner', // Extra-base hit down the foul line
  'lc-gap', 'rc-gap', // Extra-base hit in the gap
  // Cutoff spots on a single: between the outfielder and the base named last
  'cutoff-lf-2b', 'cutoff-cf-2b', 'cutoff-rf-2b',
  'cutoff-cf-3b', 'cutoff-rf-3b',
  'cutoff-lf-home', 'cutoff-cf-home', 'cutoff-rf-home',
  // Relay (first player out) and trail (about 30 ft behind) spots on an extra-base hit
  'relay-lf-line', 'relay-lc', 'relay-rc', 'relay-rf-line',
  'trail-lf-line', 'trail-lc', 'trail-rc', 'trail-rf-line',
  // Backing up throws and other fielders
  'backup-home', // Behind the catcher
  'backup-3b-deep', // Second backup behind third, deeper in foul ground
  'backup-3b-home', // Foul ground between third and home: read the throw, then back up that base
  'backup-2b-right', 'backup-2b-left', // Behind second base, on the right or left field side
  'backup-cf-left', 'backup-cf-right', // Behind the center fielder
  'backup-lc', 'backup-rc', // Behind the fielder chasing a ball in the gap
  'mound-2b-mid', // Halfway between the mound and second base
  'trail-1b', // Foul side of the first base line, following the batter-runner
]);
export type AnimationLocation = z.infer<typeof AnimationLocationEnum>;

/**
 * Player movement animation - a player moving to cover a base or position
 */
export const PlayerMovementSchema = z.object({
  position: PositionEnum,
  target: AnimationLocationEnum,
});
export type PlayerMovement = z.infer<typeof PlayerMovementSchema>;

/**
 * Runner movement animation - a runner advancing bases
 */
export const RunnerMovementSchema = z.object({
  from: z.enum(['1b', '2b', '3b']),
  to: z.enum(['2b', '3b', 'home']),
});
export type RunnerMovement = z.infer<typeof RunnerMovementSchema>;

/**
 * Animation configuration for visualizing a play
 */
export const AnswerAnimationSchema = z.object({
  ballStart: AnimationLocationEnum,
  ballEnd: AnimationLocationEnum,
  playerMovements: z.array(PlayerMovementSchema).optional(),
  runnerMovements: z.array(RunnerMovementSchema).optional(),
});
export type AnswerAnimation = z.infer<typeof AnswerAnimationSchema>;

export const CategoryEnum = z.enum([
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
  'throwing-accuracy',
  'bunt-defense',
  'pop-up-priority',
  'situational-awareness',
]);
export type Category = z.infer<typeof CategoryEnum>;

/**
 * Answer option for a scenario.
 * Each scenario has 3 prescribed outcomes: BEST, OK, BAD.
 */
export const AnswerOptionSchema = z.object({
  id: z.string().min(1, 'Answer ID required'),
  label: z.string().min(1, 'Answer label required').max(100),
  description: z.string().min(1, 'Description required'),
  // Why this is correct or incorrect - the teaching moment
  coaching_cue: z.string().min(1, 'Coaching cue required'),
  // Animation config for visualizing this play
  animation: AnswerAnimationSchema.optional(),
});

export type AnswerOption = z.infer<typeof AnswerOptionSchema>;

/**
 * A complete scenario with all context and answers.
 */
export const ScenarioV2Schema = z.object({
  // Identity
  id: z.string().min(1, 'Scenario ID required').max(50),
  version: z.literal(2).describe('Schema version'),

  // Classification
  sport: SportEnum,
  level: LevelEnum,
  position: PositionEnum.optional(),
  category: CategoryEnum,

  // The situation
  title: z.string().min(5, 'Title too short').max(150),
  description: z.string().min(20, 'Description too short').max(500),
  
  // Outs and runners (to describe the situation)
  outs: z.number().min(0).max(2),
  runners: z.array(z.enum(['1b', '2b', '3b'])),

  // Where the ball is hit, shown on the field before the player answers.
  // Without it the ball is drawn at the scenario's position.
  ballLocation: AnimationLocationEnum.optional(),

  // The decision/question to answer
  question: z.string().min(10, 'Question too short').max(300),

  // Three prescribed answers: BEST, OK, BAD
  best: AnswerOptionSchema,
  ok: AnswerOptionSchema,
  bad: AnswerOptionSchema,

  // Metadata
  tags: z.array(z.string()).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});

export type ScenarioV2 = z.infer<typeof ScenarioV2Schema>;

/**
 * A pack of scenarios (dataset).
 */
export const ScenarioPackSchema = z.object({
  version: z.literal(2),
  scenarios: z.array(ScenarioV2Schema).min(1, 'At least one scenario required'),
  metadata: z.object({
    name: z.string(),
    description: z.string().optional(),
    created_at: z.string().datetime().optional(),
    sport: SportEnum.optional(),
    levels: z.array(LevelEnum).optional(),
  }).optional(),
});

export type ScenarioPack = z.infer<typeof ScenarioPackSchema>;

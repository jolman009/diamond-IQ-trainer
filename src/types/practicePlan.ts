import { z } from 'zod';

/**
 * A practice plan is an ordered list of blocks. Blocks are saved as JSON in
 * practice_plans.blocks, so this schema is the source of truth for their shape.
 */
export const PlanBlockKindEnum = z.enum(['warmup', 'focus', 'live', 'review', 'custom']);
export type PlanBlockKind = z.infer<typeof PlanBlockKindEnum>;

export const PlanBlockSchema = z.object({
  id: z.string().min(1).max(64),
  kind: PlanBlockKindEnum,
  title: z.string().min(1).max(80),
  minutes: z.number().int().min(0).max(240),
  /** A drill from src/data/practiceDrills.ts. */
  drillId: z.string().max(64).optional(),
  /** The situation (scenario category) this block works on. */
  category: z.string().max(40).optional(),
  notes: z.string().max(1000).optional(),
  /** Scenarios to talk through (whiteboard review). */
  scenarioIds: z.array(z.string().max(64)).max(20).optional(),
});
export type PlanBlock = z.infer<typeof PlanBlockSchema>;

export const PlanBlocksSchema = z.array(PlanBlockSchema).max(40);

/** Reads saved blocks, dropping any that don't match the schema. */
export function parsePlanBlocks(value: unknown): PlanBlock[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = PlanBlockSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export const PLAN_BLOCK_LABEL: Record<PlanBlockKind, string> = {
  warmup: 'Warm-up',
  focus: 'Focus',
  live: 'Live',
  review: 'Review',
  custom: 'Other',
};

/** A new block id that is unique within a plan. */
export function newBlockId(): string {
  return `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

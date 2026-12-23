import type { DrillSession } from '@/types/drillSession';

/**
 * Whose progress is saved on this device?
 *
 * Phones and family computers are shared, so a saved session carries the id
 * of the signed-in user it belongs to. Without an account (offline mode) a
 * session has no owner.
 */
export function sessionBelongsTo(session: DrillSession, userId: string | undefined): boolean {
  return session.ownerId === userId;
}

/**
 * Progress made on this device before signing in. Only this may be offered
 * for import into an account; a session that came from an account may not,
 * even if an older version of the app saved it without an owner.
 */
export function isUnclaimedSession(session: DrillSession): boolean {
  return (
    session.ownerId === undefined &&
    session.id === 'local-session' &&
    Object.values(session.progress ?? {}).some((p) => p.repetitions > 0)
  );
}

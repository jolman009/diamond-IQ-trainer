import { normalizeIntervalDays } from '@/utils/intervalDays';
import { isUnclaimedSession, sessionBelongsTo } from '@/utils/sessionOwner';
import { runnersLabel, plural } from '@/utils/labels';
import { applyResult } from '@/utils/drillEngine';
import { createDrillSession } from '@/types/drillSession';

const DAY_MS = 86_400_000;

describe('normalizeIntervalDays', () => {
  it('keeps real day counts', () => {
    for (const days of [1, 3, 8, 125, 365]) expect(normalizeIntervalDays(days)).toBe(days);
  });
  it('repairs intervals an older version saved as days / ms-per-day', () => {
    for (const days of [1, 3, 8, 50]) expect(normalizeIntervalDays(days / DAY_MS)).toBe(days);
  });
  it('repairs a database default of 1 that was read back as ms', () => {
    expect(normalizeIntervalDays(DAY_MS)).toBe(1);
  });
  it('falls back to a day for nonsense', () => {
    for (const bad of [0, -2, NaN, Infinity]) expect(normalizeIntervalDays(bad)).toBe(1);
  });
});

describe('review schedule', () => {
  it('never pushes a scenario more than a year away', () => {
    const session = createDrillSession('s');
    for (let i = 0; i < 60; i++) applyResult(session, 'a', 'best');
    const progress = session.progress['a'];
    expect(progress?.interval).toBe(365);
    expect(() => new Date(progress?.nextDue ?? NaN).toISOString()).not.toThrow();
  });
});

describe('whose progress is on this device', () => {
  const played = (id: string, ownerId?: string) => {
    const session = { ...createDrillSession(id), ownerId };
    applyResult(session, 'baseball-001', 'best');
    return session;
  };
  it("never hands one user another user's copy", () => {
    expect(sessionBelongsTo(played('x', 'mia'), 'mia')).toBe(true);
    expect(sessionBelongsTo(played('x', 'mia'), 'sam')).toBe(false);
    expect(sessionBelongsTo(played('x'), 'sam')).toBe(false);
    expect(sessionBelongsTo(played('local-session'), undefined)).toBe(true);
  });
  it('offers to import only progress made without an account', () => {
    expect(isUnclaimedSession(played('local-session'))).toBe(true);
    expect(isUnclaimedSession(played('local-session', 'mia'))).toBe(false);
    // Saved by an older version of the app from an account: no owner, cloud id.
    expect(isUnclaimedSession(played('8a7c0c0e-1111-4222-8333-444455556666'))).toBe(false);
    expect(isUnclaimedSession(createDrillSession('local-session'))).toBe(false);
  });
});

describe('labels', () => {
  it('names the runners', () => {
    expect(runnersLabel([])).toBe('Bases empty');
    expect(runnersLabel(['2b'])).toBe('Runner on 2nd');
    expect(runnersLabel(['1b', '3b'])).toBe('Runners on 1st & 3rd');
    expect(runnersLabel(['1b', '2b', '3b'])).toBe('Bases loaded');
  });
  it('counts in proper English', () => {
    expect(plural(1, 'team')).toBe('1 team');
    expect(plural(0, 'person', 'people')).toBe('0 people');
  });
});

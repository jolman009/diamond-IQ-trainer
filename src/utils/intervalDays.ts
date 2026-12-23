const DAY_MS = 24 * 60 * 60 * 1000;

/** No real interval is this long (the schedule stops growing at a year). */
const TOO_LONG_DAYS = 3650;

/**
 * Cleans up a review interval read from the database or this device, in days.
 *
 * Older versions of the app mixed up days and milliseconds: they saved 3 days
 * as 3 / 86,400,000 and read a plain 1 back as 86,400,000. Both are put right
 * here, so old records keep working.
 */
export function normalizeIntervalDays(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  if (value < 0.01) return Math.max(1, Math.round(value * DAY_MS));
  if (value > TOO_LONG_DAYS) return Math.max(1, Math.round(value / DAY_MS));
  return value;
}

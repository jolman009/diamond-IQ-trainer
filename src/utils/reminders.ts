/**
 * Due-date reminders for assignments.
 *
 * Pure functions (no React, no Supabase) so they are easy to test. The app
 * has no email or push service, so reminders are shown inside the app: a
 * banner and a count on the Assignments tab for players, and a ready-made
 * message coaches can paste into their team chat.
 */

/** The fields a reminder needs from an assignment. */
export interface ReminderInput {
  id: string;
  title: string;
  due_at: string | null;
  scenario_ids: string[];
  answered_ids: string[];
}

export type ReminderStatus = 'overdue' | 'due-today' | 'due-tomorrow' | 'due-soon';

export interface Reminder<T extends ReminderInput = ReminderInput> {
  assignment: T;
  status: ReminderStatus;
  /** Scenarios still to answer. */
  left: number;
}

const DAY = 86400000;

/** Whole calendar days from today to the due date (negative when past). */
export function daysUntil(dueAt: string, now: Date): number {
  const due = new Date(dueAt);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  return Math.round((startOfDue.getTime() - startOfToday.getTime()) / DAY);
}

/**
 * Unfinished assignments that are due within `soonDays` days, or overdue by
 * no more than `overdueDays` days (older ones are probably forgotten for good).
 * Most urgent first.
 */
export function assignmentReminders<T extends ReminderInput>(
  assignments: T[],
  now = new Date(),
  { soonDays = 3, overdueDays = 7 } = {}
): Reminder<T>[] {
  const out: Reminder<T>[] = [];
  for (const a of assignments) {
    if (!a.due_at) continue;
    const done = new Set(a.answered_ids);
    const left = a.scenario_ids.filter((id) => !done.has(id)).length;
    if (left === 0) continue;
    const days = daysUntil(a.due_at, now);
    let status: ReminderStatus;
    if (days < 0) {
      if (-days > overdueDays) continue;
      status = 'overdue';
    } else if (days === 0) status = 'due-today';
    else if (days === 1) status = 'due-tomorrow';
    else if (days <= soonDays) status = 'due-soon';
    else continue;
    out.push({ assignment: a, status, left });
  }
  return out.sort(
    (x, y) =>
      new Date(x.assignment.due_at ?? 0).getTime() - new Date(y.assignment.due_at ?? 0).getTime()
  );
}

/** "is due today", "was due Mon, Dec 15", ... */
export function reminderPhrase(status: ReminderStatus, dueAt: string): string {
  const day = new Date(dueAt).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  switch (status) {
    case 'overdue':
      return `was due ${day}`;
    case 'due-today':
      return 'is due today';
    case 'due-tomorrow':
      return 'is due tomorrow';
    case 'due-soon':
      return `is due ${day}`;
  }
}

/**
 * A message a coach can paste into the team's group chat to remind players
 * who haven't finished.
 */
export function coachNudgeMessage(opts: {
  title: string;
  dueAt: string | null;
  names: string[];
  link: string;
  now?: Date;
}): string {
  const { title, dueAt, names, link, now = new Date() } = opts;
  let when = '';
  if (dueAt) {
    const days = daysUntil(dueAt, now);
    const day = new Date(dueAt).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    when =
      days < 0
        ? ` It was due ${day}.`
        : days === 0
          ? ' It is due today.'
          : days === 1
            ? ' It is due tomorrow.'
            : ` It is due ${day}.`;
  }
  const who = names.length > 0 ? `${listNames(names)}: reminder` : 'Reminder';
  return `${who} to finish "${title}" on Diamond IQ.${when} ${link}`.trim();
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Key for remembering that a reminder was dismissed today. */
export function dismissKey(assignmentId: string, now = new Date()): string {
  return `diq-reminder-dismissed:${assignmentId}:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

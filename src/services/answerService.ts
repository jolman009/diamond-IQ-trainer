/**
 * Answer Service
 *
 * Saves every answer a player gives (the answer history coaches see).
 *
 * Answers go into a queue in localStorage first, so nothing is lost when the
 * player is offline, then are sent to the database in small batches through
 * record_answers(). The database checks each answer against its own answer
 * key and works out whether it was best / ok / bad, so the app only says
 * which answer was picked.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Json } from '@/types/supabase';

const QUEUE_KEY = 'diamondiq-answer-queue';
const BATCH_SIZE = 25; // the database takes at most 25 per call
const MAX_QUEUE = 2000; // oldest answers are dropped past this

export interface QueuedAnswer {
  clientId: string;
  userId: string;
  scenarioId: string;
  /** The answer picked, or null when time ran out. */
  choiceId: string | null;
  responseMs: number | null;
  answeredAt: string; // ISO time
  /** 'quiz' for a timed coach quiz; drills and practice sets are 'drill'. */
  mode?: 'drill' | 'quiz';
  /** Set when the answer was given inside a coach's assignment. */
  assignmentId?: string;
}

/** Statuses after which an answer should leave the queue. */
const DONE_STATUSES = new Set(['saved', 'duplicate', 'unknown_scenario', 'invalid', 'too_old']);

function readQueue(): QueuedAnswer[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedAnswer[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedAnswer[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
  } catch (error) {
    console.error('Failed to save answer queue:', error);
  }
}

function newClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for very old browsers: RFC 4122 version 4 layout.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Add an answer to the queue. Returns the queued entry. */
export function queueAnswer(answer: Omit<QueuedAnswer, 'clientId' | 'answeredAt'>): QueuedAnswer {
  const entry: QueuedAnswer = {
    ...answer,
    clientId: newClientId(),
    answeredAt: new Date().toISOString(),
  };
  const queue = readQueue();
  queue.push(entry);
  writeQueue(queue);
  return entry;
}

/** Scenarios answered in this assignment whose answers haven't been sent yet. */
export function pendingAssignmentScenarios(userId: string, assignmentId: string): string[] {
  return readQueue()
    .filter((a) => a.userId === userId && a.assignmentId === assignmentId)
    .map((a) => a.scenarioId);
}

/** How many of this user's answers are still waiting to be saved. */
export function pendingAnswerCount(userId: string): number {
  return readQueue().filter((a) => a.userId === userId).length;
}

/**
 * Send this user's queued answers to the database.
 * Returns how many were saved and whether some must wait (rate limit or network).
 */
export async function flushAnswers(userId: string): Promise<{ saved: number; waiting: number }> {
  if (!isSupabaseConfigured || !supabase) return { saved: 0, waiting: 0 };

  let saved = 0;
  // Keep sending batches until the queue is empty or the database says wait.
  for (;;) {
    const mine = readQueue().filter((a) => a.userId === userId);
    const batch = mine.slice(0, BATCH_SIZE);
    if (batch.length === 0) return { saved, waiting: 0 };

    const payload = batch.map((a) => ({
      client_id: a.clientId,
      scenario_id: a.scenarioId,
      choice_id: a.choiceId,
      response_ms: a.responseMs,
      answered_at: a.answeredAt,
      mode: a.mode ?? 'drill',
      assignment_id: a.assignmentId ?? null,
    }));

    const { data, error } = await supabase.rpc('record_answers', {
      p_answers: payload as unknown as Json,
    });

    if (error) {
      console.error('Saving answers failed (will retry):', error);
      return { saved, waiting: mine.length };
    }

    const done = new Set<string>();
    let rateLimited = false;
    for (const row of data ?? []) {
      if (row.status === 'saved') saved += 1;
      if (row.status === 'rate_limited') rateLimited = true;
      if (row.client_id && DONE_STATUSES.has(row.status)) done.add(row.client_id);
    }
    // An answer with an unreadable id comes back without one; it can never save.
    for (const a of batch) {
      if (!(data ?? []).some((row) => row.client_id === a.clientId)) done.add(a.clientId);
    }

    // Re-read the queue: new answers may have been added while we waited.
    writeQueue(readQueue().filter((a) => !done.has(a.clientId)));

    if (rateLimited || done.size === 0) {
      return { saved, waiting: mine.length - done.size };
    }
  }
}

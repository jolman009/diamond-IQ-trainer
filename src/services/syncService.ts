import {
  AnswerQuality,
  DrillSession,
  ScenarioProgress,
  createDrillSession,
} from '@/types/drillSession';
import { applyResult } from '@/utils/drillEngine';
import { sessionBelongsTo } from '@/utils/sessionOwner';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  batchSaveProgress,
  updateBestStreak,
  loadOrCreateSession,
  resetSession,
} from './sessionService';
import { flushAnswers, pendingAnswerCount, queueAnswer, type QueuedAnswer } from './answerService';
import { refreshLeaderboardView } from './leaderboardService';
import { refreshTeamLeaderboard } from './teamService';

const SYNC_DEBOUNCE_MS = 2000; // 2 second debounce
const ANSWER_RETRY_MS = 60000; // try waiting answers again after a minute
const SIGN_OUT_WAIT_MS = 3000; // don't hold up signing out on a bad connection
const LOCAL_STORAGE_KEY = 'adaptive-trainer-session';

/**
 * Sync Service
 *
 * Manages debounced synchronization between local state and Supabase.
 * Keeps localStorage as offline fallback.
 */

interface PendingChanges {
  progress: Record<string, ScenarioProgress>;
  bestStreak?: number;
}

class SyncService {
  private pendingChanges: PendingChanges = { progress: {} };
  private syncTimeout: ReturnType<typeof setTimeout> | null = null;
  private userId: string | null = null;
  private sessionId: string | null = null;
  private isSyncing = false;
  private lastSyncFailed = false;
  private listeners: Set<(syncing: boolean) => void> = new Set();
  private answerRetry: ReturnType<typeof setTimeout> | null = null;

  /**
   * Initialize sync service with user credentials
   */
  async initialize(userId: string): Promise<DrillSession> {
    if (this.userId !== userId) this.forgetUser();
    this.userId = userId;
    const session = await loadOrCreateSession(userId);
    if (this.userId === userId) this.sessionId = session.id;
    // Send any answers left over from last time (e.g. given while offline).
    this.scheduleSyncDebounced();
    return session;
  }

  /**
   * Load the player's progress: from the cloud when signed in, otherwise (or
   * when the cloud can't be reached) the copy saved on this device.
   */
  async loadSession(userId: string | undefined): Promise<DrillSession> {
    if (isSupabaseConfigured && userId) {
      try {
        const session = await this.initialize(userId);
        this.saveToLocalStorage(session);
        return session;
      } catch (error) {
        console.error('Could not load progress, using the copy on this device:', error);
      }
    }
    return this.loadFromLocalStorage() ?? createDrillSession('local-session');
  }

  /**
   * Save one answer everywhere it counts: the answer history, the
   * spaced-repetition schedule and the copy on this device. Call it the
   * moment the player answers, so closing the app can't lose or undo it.
   * `session` is updated in place; it may be null if it hasn't loaded yet.
   */
  recordAnswer(
    session: DrillSession | null,
    scenarioId: string,
    quality: AnswerQuality,
    details: { choiceId: string | null; responseMs: number }
  ): void {
    this.queueAnswer({ scenarioId, ...details });
    if (!session) return;
    applyResult(session, scenarioId, quality);
    const progress = session.progress[scenarioId];
    if (progress) this.queueProgressUpdate(scenarioId, progress);
    this.saveToLocalStorage(session);
  }

  /**
   * Record an answer in the answer history. It is queued locally first and
   * sent with the next sync, so it survives going offline.
   */
  queueAnswer(answer: Omit<QueuedAnswer, 'clientId' | 'answeredAt' | 'userId'>): void {
    if (!isSupabaseConfigured || !this.userId) return;
    queueAnswer({ ...answer, userId: this.userId });
    this.scheduleSyncDebounced();
  }

  /**
   * Queue a scenario progress update for sync
   */
  queueProgressUpdate(scenarioId: string, progress: ScenarioProgress): void {
    this.pendingChanges.progress[scenarioId] = progress;
    this.scheduleSyncDebounced();
  }

  /**
   * Queue a best streak update
   */
  queueBestStreakUpdate(bestStreak: number): void {
    this.pendingChanges.bestStreak = bestStreak;
    this.scheduleSyncDebounced();
  }

  /**
   * Save session to localStorage (immediate, for offline support)
   */
  saveToLocalStorage(session: DrillSession): void {
    try {
      const owned: DrillSession = { ...session, ownerId: this.userId ?? undefined };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(owned));
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
    }
  }

  /**
   * Load session from localStorage. Someone else's progress on a shared
   * device is ignored.
   */
  loadFromLocalStorage(): DrillSession | null {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!stored) return null;
      const session = JSON.parse(stored) as DrillSession;
      return sessionBelongsTo(session, this.userId ?? undefined) ? session : null;
    } catch {
      return null;
    }
  }

  /**
   * Clear localStorage session
   */
  clearLocalStorage(): void {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  }

  /**
   * Schedule a debounced sync
   */
  private scheduleSyncDebounced(): void {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }

    this.syncTimeout = setTimeout(() => {
      void this.performSync();
    }, SYNC_DEBOUNCE_MS);
  }

  /**
   * Perform the actual sync to Supabase
   */
  private async performSync(): Promise<void> {
    const userId = this.userId;
    if (!isSupabaseConfigured || !userId) return;

    if (this.isSyncing) {
      // Reschedule if already syncing
      this.scheduleSyncDebounced();
      return;
    }

    this.isSyncing = true;
    this.notifyListeners(true);

    const changes = this.pendingChanges;
    this.pendingChanges = { progress: {} };

    try {
      // Answers first: the database counts them toward the leaderboard.
      const answers = await flushAnswers(userId);
      this.lastSyncFailed = answers.waiting > 0;
      if (answers.waiting > 0) this.scheduleAnswerRetry();

      // The first load may have failed (no signal); without a session there
      // is nowhere to save the schedule.
      const sessionId = this.sessionId ?? (await loadOrCreateSession(userId)).id;
      if (this.userId === userId) this.sessionId = sessionId;

      // Batch save the spaced-repetition schedule
      if (Object.keys(changes.progress).length > 0) {
        await batchSaveProgress(userId, sessionId, changes.progress);
      }

      // Update best streak if changed (the database only accepts a reset to 0)
      if (changes.bestStreak !== undefined) {
        await updateBestStreak(sessionId, changes.bestStreak);
      }

      // Refresh leaderboard views so changes appear immediately
      // Run in background - don't block sync completion
      refreshLeaderboardView().catch(console.error);
      refreshTeamLeaderboard().catch(console.error);
    } catch (error) {
      console.error('Sync failed:', error);
      if (this.userId === userId) {
        this.lastSyncFailed = true;
        // Put the failed changes back, without overwriting anything newer.
        this.pendingChanges = {
          progress: { ...changes.progress, ...this.pendingChanges.progress },
          bestStreak: this.pendingChanges.bestStreak ?? changes.bestStreak,
        };
        this.scheduleAnswerRetry();
      }
    } finally {
      this.isSyncing = false;
      this.notifyListeners(false);
    }
  }

  private scheduleAnswerRetry(): void {
    if (this.answerRetry) return;
    this.answerRetry = setTimeout(() => {
      this.answerRetry = null;
      void this.performSync();
    }, ANSWER_RETRY_MS);
  }

  /** Drop everything held for the previous user, so it can't reach the next one. */
  private forgetUser(): void {
    if (this.syncTimeout) clearTimeout(this.syncTimeout);
    if (this.answerRetry) clearTimeout(this.answerRetry);
    this.syncTimeout = null;
    this.answerRetry = null;
    this.pendingChanges = { progress: {} };
    this.lastSyncFailed = false;
    this.userId = null;
    this.sessionId = null;
  }

  /**
   * Before signing out: send what's waiting (giving up after a few seconds;
   * unsent answers stay queued for this user), then forget the user.
   */
  async signOut(): Promise<void> {
    if (this.userId && this.hasUnsavedWork()) {
      await Promise.race([
        this.forceSync().catch(console.error),
        new Promise((resolve) => setTimeout(resolve, SIGN_OUT_WAIT_MS)),
      ]);
    }
    if (this.userId) this.clearLocalStorage();
    this.forgetUser();
  }

  /**
   * Force immediate sync (e.g., before logout)
   */
  async forceSync(): Promise<void> {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
      this.syncTimeout = null;
    }
    await this.performSync();
  }

  /**
   * Reset session data
   */
  async reset(): Promise<void> {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
      this.syncTimeout = null;
    }

    this.pendingChanges = { progress: {} };

    if (this.userId && this.sessionId) {
      // Save answers given before the reset first, so they don't count after it.
      await flushAnswers(this.userId).catch(console.error);
      await resetSession(this.userId, this.sessionId);
    }

    this.clearLocalStorage();
  }

  /**
   * Subscribe to sync status changes
   */
  onSyncStatusChange(listener: (syncing: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(syncing: boolean): void {
    this.listeners.forEach((listener) => listener(syncing));
  }

  /**
   * Check if there are pending changes
   */
  hasPendingChanges(): boolean {
    return (
      Object.keys(this.pendingChanges.progress).length > 0 ||
      this.pendingChanges.bestStreak !== undefined
    );
  }

  /** Answers or schedule changes that haven't reached the cloud yet. */
  hasUnsavedWork(): boolean {
    return (
      this.hasPendingChanges() || (this.userId !== null && pendingAnswerCount(this.userId) > 0)
    );
  }

  /** True when the last sync couldn't reach the cloud (it is retried). */
  isOffline(): boolean {
    return this.lastSyncFailed;
  }

  /**
   * Get current sync status
   */
  isSyncInProgress(): boolean {
    return this.isSyncing;
  }
}

// Export singleton instance
export const syncService = new SyncService();

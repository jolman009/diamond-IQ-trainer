import { DrillSession, ScenarioProgress } from '@/types/drillSession';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  batchSaveProgress,
  updateBestStreak,
  loadOrCreateSession,
  resetSession,
} from './sessionService';
import { flushAnswers, queueAnswer, type QueuedAnswer } from './answerService';
import { refreshLeaderboardView } from './leaderboardService';
import { refreshTeamLeaderboard } from './teamService';

const SYNC_DEBOUNCE_MS = 2000; // 2 second debounce
const ANSWER_RETRY_MS = 60000; // try waiting answers again after a minute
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
  private listeners: Set<(syncing: boolean) => void> = new Set();
  private answerRetry: ReturnType<typeof setTimeout> | null = null;

  /**
   * Initialize sync service with user credentials
   */
  async initialize(userId: string): Promise<DrillSession> {
    this.userId = userId;
    const session = await loadOrCreateSession(userId);
    this.sessionId = session.id;
    // Send any answers left over from last time (e.g. given while offline).
    this.scheduleSyncDebounced();
    return session;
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
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(session));
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
    }
  }

  /**
   * Load session from localStorage
   */
  loadFromLocalStorage(): DrillSession | null {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!stored) return null;
      return JSON.parse(stored) as DrillSession;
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
    if (!isSupabaseConfigured || !this.userId || !this.sessionId) {
      return;
    }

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
      const answers = await flushAnswers(this.userId);
      if (answers.waiting > 0) this.scheduleAnswerRetry();

      // Batch save the spaced-repetition schedule
      if (Object.keys(changes.progress).length > 0) {
        await batchSaveProgress(this.userId, this.sessionId, changes.progress);
      }

      // Update best streak if changed (the database only accepts a reset to 0)
      if (changes.bestStreak !== undefined) {
        await updateBestStreak(this.sessionId, changes.bestStreak);
      }

      // Refresh leaderboard views so changes appear immediately
      // Run in background - don't block sync completion
      refreshLeaderboardView().catch(console.error);
      refreshTeamLeaderboard().catch(console.error);
    } catch (error) {
      console.error('Sync failed:', error);
      // Put the failed changes back, without overwriting anything newer.
      this.pendingChanges = {
        progress: { ...changes.progress, ...this.pendingChanges.progress },
        bestStreak: this.pendingChanges.bestStreak ?? changes.bestStreak,
      };
      this.scheduleAnswerRetry();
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

  /**
   * Get current sync status
   */
  isSyncInProgress(): boolean {
    return this.isSyncing;
  }
}

// Export singleton instance
export const syncService = new SyncService();

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { syncService } from '@/services/syncService';
import type { AnswerQuality, DrillSession } from '@/types/drillSession';

interface AnswerDetails {
  choiceId: string | null;
  responseMs: number;
}

/**
 * The player's drill progress, for any page with a DrillPlayer.
 *
 * `recordAnswer` saves an answer straight away but does not re-render, so the
 * player can read the coaching cue first. Call `refresh` when they move on.
 */
export function useDrillSession(): {
  session: DrillSession | null;
  isLoading: boolean;
  setSession: (session: DrillSession) => void;
  recordAnswer: (scenarioId: string, quality: AnswerQuality, details: AnswerDetails) => void;
  refresh: () => void;
} {
  const { user } = useAuth();
  const userId = user?.id;
  const [session, setSession] = useState<DrillSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    void syncService.loadSession(userId).then((loaded) => {
      if (cancelled) return;
      setSession(loaded);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const recordAnswer = useCallback(
    (scenarioId: string, quality: AnswerQuality, details: AnswerDetails) =>
      syncService.recordAnswer(session, scenarioId, quality, details),
    [session]
  );
  const refresh = useCallback(() => setSession((s) => (s ? { ...s } : s)), []);

  return { session, isLoading, setSession, recordAnswer, refresh };
}

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { flushAnswers, pendingAnswerCount } from '@/services/answerService';

/**
 * Sends answers that were given without a connection: when the app opens and
 * again when the device comes back online, whichever page is showing.
 */
export function useSendWaitingAnswers(): void {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const send = () => {
      if (pendingAnswerCount(userId) > 0) void flushAnswers(userId).catch(console.error);
    };
    send();
    window.addEventListener('online', send);
    return () => window.removeEventListener('online', send);
  }, [userId]);
}

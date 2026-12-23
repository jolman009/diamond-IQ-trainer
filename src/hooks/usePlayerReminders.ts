import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  ASSIGNMENTS_CHANGED,
  getMyAssignments,
  type MyAssignment,
} from '@/services/assignmentService';
import { assignmentReminders, dismissKey, type Reminder } from '@/utils/reminders';

const REFRESH_MS = 60_000;

/**
 * Reminders for the signed-in player: assignments from teams they play on
 * (not teams they coach) that are due soon or overdue and not finished.
 * Refreshes when the page changes, at most once a minute, and right after the
 * player finishes an assignment.
 */
export function usePlayerReminders(): {
  reminders: Reminder<MyAssignment>[];
  /** Reminders not dismissed today (for the banner). */
  visible: Reminder<MyAssignment>[];
  dismiss: (assignmentId: string) => void;
} {
  const { user } = useAuth();
  const { teams } = useActiveTeam();
  const location = useLocation();
  const [assignments, setAssignments] = useState<MyAssignment[]>([]);
  const [dismissed, setDismissed] = useState(0); // bumps to re-read localStorage
  const lastLoad = useRef(0);

  const enabled = isSupabaseConfigured && !!user && user.role !== 'parent';

  useEffect(() => {
    if (!enabled) return;
    if (Date.now() - lastLoad.current < REFRESH_MS) return;
    lastLoad.current = Date.now();
    void getMyAssignments().then((res) => setAssignments(res.assignments));
  }, [enabled, location.pathname]);

  useEffect(() => {
    if (!enabled) return;
    const reload = () => {
      lastLoad.current = Date.now();
      void getMyAssignments().then((res) => setAssignments(res.assignments));
    };
    window.addEventListener(ASSIGNMENTS_CHANGED, reload);
    return () => window.removeEventListener(ASSIGNMENTS_CHANGED, reload);
  }, [enabled]);

  const reminders = useMemo(() => {
    const coached = new Set(
      teams.filter((t) => t.user_role === 'owner' || t.user_role === 'admin').map((t) => t.team_id)
    );
    return assignmentReminders(assignments.filter((a) => !coached.has(a.team_id)));
  }, [assignments, teams]);

  const visible = useMemo(
    () => reminders.filter((r) => localStorage.getItem(dismissKey(r.assignment.id)) === null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reminders, dismissed]
  );

  const dismiss = useCallback((assignmentId: string) => {
    localStorage.setItem(dismissKey(assignmentId), '1');
    setDismissed((n) => n + 1);
  }, []);

  return { reminders: enabled ? reminders : [], visible: enabled ? visible : [], dismiss };
}

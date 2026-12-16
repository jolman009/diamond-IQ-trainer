import React from 'react';
import { Link } from 'react-router-dom';
import { BellRing, X } from 'lucide-react';
import clsx from 'clsx';
import type { MyAssignment } from '@/services/assignmentService';
import { reminderPhrase, type Reminder } from '@/utils/reminders';

interface ReminderBannerProps {
  reminders: Reminder<MyAssignment>[];
  onDismiss: (assignmentId: string) => void;
}

/**
 * A strip at the top of the page reminding a player about the most urgent
 * unfinished assignment. Dismissing hides it until tomorrow.
 */
export const ReminderBanner: React.FC<ReminderBannerProps> = ({ reminders, onDismiss }) => {
  const first = reminders[0];
  if (!first) return null;
  const a = first.assignment;
  const overdue = first.status === 'overdue';
  const more = reminders.length - 1;

  return (
    <div
      role="status"
      className={clsx(
        'no-print mb-4 flex items-start gap-3 rounded-xl border px-4 py-3',
        overdue ? 'border-red-400/30 bg-red-500/10' : 'border-amber-400/30 bg-amber-500/10'
      )}
    >
      <BellRing
        className={clsx('mt-0.5 h-5 w-5 shrink-0', overdue ? 'text-red-300' : 'text-amber-300')}
      />
      <div className="min-w-0 flex-1 text-sm">
        <p className="text-white">
          <span className="font-semibold">{a.title}</span>{' '}
          {a.due_at && reminderPhrase(first.status, a.due_at)}
          <span className="text-gray-300">
            {' '}
            · {first.left} {first.left === 1 ? 'scenario' : 'scenarios'} left · {a.team_name}
          </span>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Link
            to={`/assignments/${a.id}`}
            className="rounded-lg bg-primary/20 px-3 py-1 font-semibold text-primary hover:bg-primary/30"
          >
            {a.answered_ids.length > 0 ? 'Keep going' : 'Start now'}
          </Link>
          {more > 0 && (
            <Link to="/assignments" className="text-gray-300 underline hover:text-white">
              {more} more due soon
            </Link>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(a.id)}
        aria-label="Hide this reminder until tomorrow"
        className="rounded-lg p-1 text-gray-400 hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

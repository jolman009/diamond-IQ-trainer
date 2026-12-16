import { assignmentReminders, coachNudgeMessage, daysUntil, reminderPhrase } from '@/utils/reminders';

const now = new Date(2026, 11, 16, 10, 0); // Wed Dec 16, 10:00 local
const at = (d: number, h = 18) => new Date(2026, 11, d, h, 0).toISOString();
const asg = (id: string, due: string | null, answered: string[] = [], total = ['a', 'b', 'c']) => ({
  id,
  title: `Quiz ${id}`,
  due_at: due,
  scenario_ids: total,
  answered_ids: answered,
});

describe('daysUntil', () => {
  it('counts calendar days, not 24-hour blocks', () => {
    expect(daysUntil(at(16, 23), now)).toBe(0);
    expect(daysUntil(at(17, 1), now)).toBe(1);
    expect(daysUntil(at(15, 23), now)).toBe(-1);
  });
});

describe('assignmentReminders', () => {
  it('picks unfinished assignments due soon or recently overdue, most urgent first', () => {
    const list = [
      asg('later', at(25)),
      asg('soon', at(19)),
      asg('today', at(16)),
      asg('tomorrow', at(17)),
      asg('overdue', at(14)),
      asg('ancient', at(1)),
      asg('none', null),
      asg('done', at(16), ['a', 'b', 'c']),
    ];
    const r = assignmentReminders(list, now);
    expect(r.map((x) => [x.assignment.id, x.status])).toEqual([
      ['overdue', 'overdue'],
      ['today', 'due-today'],
      ['tomorrow', 'due-tomorrow'],
      ['soon', 'due-soon'],
    ]);
  });

  it('counts what is left, ignoring answers to scenarios no longer in the list', () => {
    const [r] = assignmentReminders([asg('x', at(16), ['a', 'z'])], now);
    expect(r?.left).toBe(2);
  });
});

describe('reminderPhrase', () => {
  it('reads naturally', () => {
    expect(reminderPhrase('due-today', at(16))).toBe('is due today');
    expect(reminderPhrase('overdue', at(14))).toMatch(/^was due /);
  });
});

describe('coachNudgeMessage', () => {
  it('names the players and the due day', () => {
    const msg = coachNudgeMessage({
      title: 'Bunt defense',
      dueAt: at(17),
      names: ['Ava', 'Ben', 'Cal'],
      link: 'https://diamondiq.netlify.app/assignments',
      now,
    });
    expect(msg).toBe(
      'Ava, Ben and Cal: reminder to finish "Bunt defense" on Diamond IQ. It is due tomorrow. https://diamondiq.netlify.app/assignments'
    );
  });

  it('works with no names and no due date', () => {
    expect(coachNudgeMessage({ title: 'T', dueAt: null, names: [], link: 'L', now })).toBe(
      'Reminder to finish "T" on Diamond IQ. L'
    );
  });
});

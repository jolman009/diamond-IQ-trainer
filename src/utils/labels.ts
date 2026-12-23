import type { Level, Position } from '@/types/scenario';

/** How each playing level is written on screen. */
const LEVEL_LABELS: Record<Level, string> = {
  '8u': '8U',
  '10u': '10U',
  '12u': '12U',
  'high-school': 'High school',
  college: 'College',
};

export function levelLabel(level: Level): string {
  return LEVEL_LABELS[level];
}

const POSITION_LABELS: Record<Position, string> = {
  c: 'Catcher',
  p: 'Pitcher',
  '1b': 'First Base',
  '2b': 'Second Base',
  '3b': 'Third Base',
  ss: 'Shortstop',
  lf: 'Left Field',
  cf: 'Center Field',
  rf: 'Right Field',
  dh: 'DH',
};

export function positionLabel(position: Position): string {
  return POSITION_LABELS[position];
}

const BASE_NAMES: Record<string, string> = { '1b': '1st', '2b': '2nd', '3b': '3rd' };

/** ['1b', '3b'] becomes "1st & 3rd". */
export function runnersLabel(runners: string[]): string {
  if (runners.length === 0) return 'Bases empty';
  if (runners.length === 3) return 'Bases loaded';
  const names = runners.map((r) => BASE_NAMES[r] ?? r).join(' & ');
  return `Runner${runners.length > 1 ? 's' : ''} on ${names}`;
}

/** plural(1, 'team') is "1 team"; plural(1, 'person', 'people') is "1 person". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** "bases-loaded" becomes "Bases Loaded". */
export function titleCase(slug: string): string {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

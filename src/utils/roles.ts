import type { UserRole } from '@/types/auth';

export const ROLE_LABELS: Record<UserRole, string> = {
  player: 'Player',
  coach: 'Coach',
  parent: 'Parent',
  admin: 'Admin',
};

/** Where each role lands after signing in. */
export const ROLE_HOME: Record<UserRole, string> = {
  player: '/scenarios',
  coach: '/coach',
  parent: '/parent',
  admin: '/admin',
};

export function roleLabel(role: UserRole | null | undefined): string {
  return role ? ROLE_LABELS[role] : 'No role';
}

/** Roles inside one team. The database calls coaches "admin" and players "member". */
export const TEAM_ROLE_LABELS: Record<'owner' | 'admin' | 'member', string> = {
  owner: 'Owner',
  admin: 'Coach',
  member: 'Player',
};

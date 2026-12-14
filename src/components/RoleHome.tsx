import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ROLE_HOME } from '@/utils/roles';
import { peekPendingInvite } from '@/services/clubService';

/**
 * The "/" route: sends each user to their role's starting page
 * (players to Scenarios, coaches to the Coach page, admins to the Admin page).
 * If they opened an invite link before signing in, finish joining first.
 */
export const RoleHome: React.FC = () => {
  const { user } = useAuth();
  const pendingInvite = peekPendingInvite();
  if (pendingInvite) return <Navigate to={`/join/${pendingInvite}`} replace />;
  return <Navigate to={user?.role ? ROLE_HOME[user.role] : '/scenarios'} replace />;
};

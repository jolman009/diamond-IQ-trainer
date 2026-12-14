import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ROLE_HOME } from '@/utils/roles';

/**
 * The "/" route: sends each user to their role's starting page
 * (players to Scenarios, coaches to the Coach page, admins to the Admin page).
 */
export const RoleHome: React.FC = () => {
  const { user } = useAuth();
  return <Navigate to={user?.role ? ROLE_HOME[user.role] : '/scenarios'} replace />;
};

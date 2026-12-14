import React from 'react';
import { Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/auth';

interface RoleRouteProps {
  /** Roles that may open this page, e.g. ['coach', 'admin'] */
  allow: UserRole[];
  children: React.ReactNode;
  /** Where to send everyone else. Defaults to the home page. */
  redirectTo?: string;
}

/**
 * True when a user with `role` may open a page limited to `allow`.
 * Admins can open every role-limited page.
 */
export function canAccessRole(role: UserRole | null | undefined, allow: UserRole[]): boolean {
  if (!role) return false;
  return role === 'admin' || allow.includes(role);
}

/**
 * RoleRoute
 *
 * Shows its page only to users whose profile role is in `allow`.
 * Use it inside ProtectedRoute (which handles sign-in and onboarding):
 *
 *   <ProtectedRoute>
 *     <RoleRoute allow={['coach']}>
 *       <Layout><CoachDashboard /></Layout>
 *     </RoleRoute>
 *   </ProtectedRoute>
 *
 * This only hides pages in the app. The real protection is the database
 * rules (RLS), which check the same thing on every request.
 */
export const RoleRoute: React.FC<RoleRouteProps> = ({ allow, children, redirectTo = '/' }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: '#0f1419',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!canAccessRole(user?.role, allow)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

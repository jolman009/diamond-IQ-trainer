import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  MenuItem,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Shield, Users, UsersRound } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  listTeams,
  listUsers,
  setUserPremium,
  setUserRole,
  type AdminTeam,
  type AdminUser,
} from '@/services/adminService';
import { ROLE_LABELS } from '@/utils/roles';
import type { UserRole } from '@/types/auth';

const ROLES: UserRole[] = ['player', 'coach', 'parent', 'admin'];

/**
 * Admin page (admins only).
 * Lists every user and team, and lets an admin change a user's role and
 * premium status. The database re-checks admin rights on every change.
 */
export const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    const [usersResult, teamsResult] = await Promise.all([listUsers(), listTeams()]);
    setUsers(usersResult.users);
    setTeams(teamsResult.teams);
    setError(usersResult.error ?? teamsResult.error);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const nameOf = (u: AdminUser) => u.display_name || u.email;

  const handleRoleChange = async (target: AdminUser, role: UserRole) => {
    setSavingId(target.id);
    setError(null);
    const result = await setUserRole(target.id, role);
    if (result.success) {
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, role } : u)));
      setSuccess(`${nameOf(target)} is now a ${ROLE_LABELS[role]}.`);
    } else {
      setError(result.error);
    }
    setSavingId(null);
  };

  const handlePremiumChange = async (target: AdminUser, isPremium: boolean) => {
    setSavingId(target.id);
    setError(null);
    const result = await setUserPremium(target.id, isPremium);
    if (result.success) {
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, is_premium: isPremium } : u))
      );
      setSuccess(`Premium ${isPremium ? 'turned on' : 'turned off'} for ${nameOf(target)}.`);
    } else {
      setError(result.error);
    }
    setSavingId(null);
  };

  const counts = ROLES.map((role) => ({
    role,
    count: users.filter((u) => u.role === role).length,
  }));

  return (
    <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <Shield size={24} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Admin
        </Typography>
      </Stack>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        Manage everyone who uses Diamond IQ. Coaches need premium to create teams.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Stack spacing={3}>
          {/* Summary */}
          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            <Chip icon={<Users size={16} />} label={`${users.length} users`} />
            {counts.map(({ role, count }) => (
              <Chip key={role} variant="outlined" label={`${count} ${ROLE_LABELS[role]}`} />
            ))}
            <Chip icon={<UsersRound size={16} />} label={`${teams.length} teams`} />
          </Stack>

          {/* Users */}
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Users
              </Typography>
              <TableContainer>
                <Table size="small" sx={{ '& .MuiTableCell-root': { px: { xs: 0.75, sm: 2 } } }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Name</TableCell>
                      <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                        Email
                      </TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Premium</TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                        Joined
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.map((u) => {
                      const isMe = u.id === user?.id;
                      const busy = savingId === u.id;
                      return (
                        <TableRow key={u.id}>
                          <TableCell>
                            {u.display_name || '—'}
                            {isMe && (
                              <Chip label="You" size="small" sx={{ ml: 1 }} color="primary" />
                            )}
                            <Typography
                              variant="caption"
                              color="textSecondary"
                              sx={{ display: { xs: 'block', md: 'none' }, wordBreak: 'break-all' }}
                            >
                              {u.email}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                            {u.email}
                          </TableCell>
                          <TableCell>
                            <Select
                              size="small"
                              value={u.role ?? ''}
                              displayEmpty
                              disabled={isMe || busy}
                              onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                              inputProps={{ 'aria-label': `Role for ${nameOf(u)}` }}
                            >
                              {!u.role && (
                                <MenuItem value="" disabled>
                                  Not set
                                </MenuItem>
                              )}
                              {ROLES.map((role) => (
                                <MenuItem key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </MenuItem>
                              ))}
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={u.is_premium}
                              disabled={busy}
                              onChange={(e) => void handlePremiumChange(u, e.target.checked)}
                              inputProps={{ 'aria-label': `Premium for ${nameOf(u)}` }}
                            />
                          </TableCell>
                          <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                            {new Date(u.created_at).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>

          {/* Teams */}
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Teams
              </Typography>
              {teams.length === 0 ? (
                <Typography variant="body2" color="textSecondary">
                  No teams yet. A coach with premium can create one on the Teams page.
                </Typography>
              ) : (
                <TableContainer>
                  <Table size="small" sx={{ '& .MuiTableCell-root': { px: { xs: 0.75, sm: 2 } } }}>
                    <TableHead>
                      <TableRow>
                        <TableCell>Team</TableCell>
                        <TableCell>Owner</TableCell>
                        <TableCell>Members</TableCell>
                        <TableCell>Join code</TableCell>
                        <TableCell>Approval</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {teams.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell>{t.name}</TableCell>
                          <TableCell>{t.owner_name || '—'}</TableCell>
                          <TableCell>{t.member_count}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace' }}>{t.code}</TableCell>
                          <TableCell>{t.require_approval ? 'Required' : 'Open'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Stack>
      )}
    </Box>
  );
};

export default AdminPage;

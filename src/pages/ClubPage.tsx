import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Building2, Check, Copy, Mail, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import {
  createClub,
  createClubTeam,
  createInvite,
  getClubMembers,
  getClubTeams,
  getMyClubs,
  inviteLink,
  inviteMailto,
  listClubInvites,
  removeClubMember,
  revokeInvite,
  setClubMemberRole,
  type ClubInvite,
  type ClubMember,
  type ClubRole,
  type ClubTeam,
  type MyClub,
} from '@/services/clubService';

const ROLE_LABEL: Record<ClubRole, string> = {
  admin: 'Club admin',
  coach: 'Coach',
  player: 'Player',
};

/**
 * Club page (coaches and admins).
 * A club holds several teams. Club admins add teams, invite coaches and players,
 * and manage people. Team coaches see their club teams and invite players to them.
 */
export const ClubPage: React.FC = () => {
  const { user } = useAuth();
  const { refreshTeams } = useActiveTeam();
  const [clubs, setClubs] = useState<MyClub[]>([]);
  const [clubId, setClubId] = useState<string>('');
  const [teams, setTeams] = useState<ClubTeam[]>([]);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [invites, setInvites] = useState<ClubInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  // Forms
  const [newClubName, setNewClubName] = useState('');
  const [newClubSport, setNewClubSport] = useState<'baseball' | 'softball' | 'both'>('baseball');
  const [teamForm, setTeamForm] = useState({ name: '', season: '', level: '' });
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState<{ teamId: string; role: ClubRole; email: string }>({
    teamId: '',
    role: 'player',
    email: '',
  });
  const [newInvite, setNewInvite] = useState<{ token: string; email: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const club = clubs.find((c) => c.club_id === clubId) ?? null;
  const isClubAdmin = club?.my_role === 'admin';
  // Any coach can start a club; adding teams to it needs a club plan (Billing).
  const canCreateClub =
    user?.role === 'coach' || user?.role === 'admin' || user?.isPremium === true;
  const coachedTeams = teams.filter(
    (t) => t.my_team_role === 'owner' || t.my_team_role === 'admin'
  );
  const inviteTeams = isClubAdmin ? teams : coachedTeams;

  const loadClubs = useCallback(async () => {
    const list = await getMyClubs();
    setClubs(list);
    setClubId((current) =>
      list.some((c) => c.club_id === current) ? current : (list[0]?.club_id ?? '')
    );
    return list;
  }, []);

  const loadClub = useCallback(async (id: string, admin: boolean) => {
    const [t, i, m] = await Promise.all([
      getClubTeams(id),
      listClubInvites(id),
      admin ? getClubMembers(id) : Promise.resolve([] as ClubMember[]),
    ]);
    setTeams(t);
    setInvites(i);
    setMembers(m);
  }, []);

  useEffect(() => {
    void (async () => {
      setIsLoading(true);
      await loadClubs();
      setIsLoading(false);
    })();
  }, [loadClubs]);

  useEffect(() => {
    if (clubId) void loadClub(clubId, isClubAdmin);
  }, [clubId, isClubAdmin, loadClub]);

  const reload = async () => {
    await loadClubs();
    if (clubId) await loadClub(clubId, isClubAdmin);
  };

  const flash = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    if (type === 'success') setTimeout(() => setMessage(null), 4000);
  };

  const copy = (text: string, key: string) => {
    void navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleCreateClub = async () => {
    setBusy(true);
    const { clubId: id, error } = await createClub(newClubName, newClubSport);
    setBusy(false);
    if (error || !id) return flash('error', error ?? 'Could not create the club');
    setNewClubName('');
    await loadClubs();
    setClubId(id);
    flash('success', 'Club created. Add your first team below.');
  };

  const handleCreateTeam = async () => {
    if (!clubId) return;
    setBusy(true);
    const { error } = await createClubTeam(clubId, teamForm.name, teamForm.season, teamForm.level);
    setBusy(false);
    if (error) return flash('error', error);
    setTeamForm({ name: '', season: '', level: '' });
    await Promise.all([reload(), refreshTeams()]);
    flash('success', 'Team added.');
  };

  const openInvite = (teamId: string, role: ClubRole = 'player') => {
    setInviteForm({ teamId, role, email: '' });
    setNewInvite(null);
    setInviteOpen(true);
  };

  const handleCreateInvite = async () => {
    if (!clubId) return;
    setBusy(true);
    const { token, error } = await createInvite({
      clubId,
      teamId: inviteForm.teamId || null,
      role: inviteForm.role,
      email: inviteForm.email,
    });
    setBusy(false);
    if (error || !token) return flash('error', error ?? 'Could not create the invite');
    setNewInvite({ token, email: inviteForm.email.trim() });
    setInvites(await listClubInvites(clubId));
  };

  const handleRevoke = async (inv: ClubInvite) => {
    const { error } = await revokeInvite(inv.invite_id);
    if (error) return flash('error', error);
    setInvites(await listClubInvites(clubId));
  };

  const handleRole = async (m: ClubMember, role: ClubRole) => {
    const { error } = await setClubMemberRole(clubId, m.user_id, role);
    if (error) return flash('error', error);
    setMembers(await getClubMembers(clubId));
  };

  const handleRemove = async (m: ClubMember) => {
    if (!window.confirm(`Remove ${m.display_name || m.email} from the club and all its teams?`))
      return;
    const { error } = await removeClubMember(clubId, m.user_id);
    if (error) return flash('error', error);
    await reload();
    flash('success', 'Removed.');
  };

  const teamNameFor = (teamId: string) =>
    teams.find((t) => t.team_id === teamId)?.team_name ?? null;

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <Building2 size={24} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Club
        </Typography>
      </Stack>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        A club holds all your teams in one place. Add teams, then invite coaches and players by link
        or email.
      </Typography>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      {clubs.length === 0 ? (
        <Card>
          <CardContent sx={{ py: 4 }}>
            <Typography variant="h6" gutterBottom>
              Start a club
            </Typography>
            {canCreateClub ? (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 2 }}>
                <TextField
                  label="Club name"
                  placeholder="e.g. Eastside Baseball"
                  value={newClubName}
                  onChange={(e) => setNewClubName(e.target.value)}
                  size="small"
                  sx={{ flex: 1 }}
                />
                <Select
                  size="small"
                  value={newClubSport}
                  onChange={(e) => setNewClubSport(e.target.value as typeof newClubSport)}
                >
                  <MenuItem value="baseball">Baseball</MenuItem>
                  <MenuItem value="softball">Softball</MenuItem>
                  <MenuItem value="both">Both</MenuItem>
                </Select>
                <Button
                  variant="contained"
                  disabled={busy || newClubName.trim().length < 2}
                  onClick={() => void handleCreateClub()}
                >
                  Create club
                </Button>
              </Stack>
            ) : (
              <Typography variant="body2" color="textSecondary">
                Creating a club needs premium. If your club already uses Diamond IQ, ask the club
                admin to send you an invite link.
              </Typography>
            )}
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={3}>
          {/* Club header */}
          <Card>
            <CardContent>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                gap={2}
              >
                <Box>
                  {clubs.length > 1 ? (
                    <Select size="small" value={clubId} onChange={(e) => setClubId(e.target.value)}>
                      {clubs.map((c) => (
                        <MenuItem key={c.club_id} value={c.club_id}>
                          {c.club_name}
                        </MenuItem>
                      ))}
                    </Select>
                  ) : (
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      {club?.club_name}
                    </Typography>
                  )}
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                    {club?.team_count} teams · {club?.member_count} people · {club?.sport}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  {club && (
                    <Chip label={ROLE_LABEL[club.my_role]} color="primary" variant="outlined" />
                  )}
                  {inviteTeams.length > 0 || isClubAdmin ? (
                    <Button
                      variant="contained"
                      startIcon={<UserPlus size={16} />}
                      onClick={() => openInvite(inviteTeams[0]?.team_id ?? '')}
                    >
                      Invite
                    </Button>
                  ) : null}
                </Stack>
              </Stack>
            </CardContent>
          </Card>

          {/* Teams */}
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Teams
              </Typography>
              {teams.length === 0 ? (
                <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                  No teams yet.
                </Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Team</TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                          Season
                        </TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                          Coaches
                        </TableCell>
                        <TableCell align="right">Players</TableCell>
                        <TableCell align="right">Invite</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {teams.map((t) => {
                        const canInvite =
                          isClubAdmin || t.my_team_role === 'owner' || t.my_team_role === 'admin';
                        return (
                          <TableRow key={t.team_id}>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {t.team_name}
                              </Typography>
                              {t.level && (
                                <Typography variant="caption" color="textSecondary">
                                  {t.level}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                              {t.season || '—'}
                            </TableCell>
                            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                              {t.coach_names || '—'}
                            </TableCell>
                            <TableCell align="right">{t.player_count}</TableCell>
                            <TableCell align="right">
                              {canInvite && (
                                <Tooltip title={`Invite players to ${t.team_name}`}>
                                  <IconButton
                                    size="small"
                                    onClick={() => openInvite(t.team_id)}
                                    aria-label={`Invite to ${t.team_name}`}
                                  >
                                    <UserPlus size={16} />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              {isClubAdmin && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 2 }}>
                  <TextField
                    size="small"
                    label="New team name"
                    placeholder="e.g. Varsity, 12U"
                    value={teamForm.name}
                    onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                    sx={{ flex: 2 }}
                  />
                  <TextField
                    size="small"
                    label="Season (optional)"
                    placeholder="Spring 2027"
                    value={teamForm.season}
                    onChange={(e) => setTeamForm({ ...teamForm, season: e.target.value })}
                    sx={{ flex: 1 }}
                  />
                  <TextField
                    size="small"
                    label="Level (optional)"
                    placeholder="HS, 12U"
                    value={teamForm.level}
                    onChange={(e) => setTeamForm({ ...teamForm, level: e.target.value })}
                    sx={{ flex: 1 }}
                  />
                  <Button
                    variant="outlined"
                    startIcon={<Plus size={16} />}
                    disabled={busy || teamForm.name.trim().length < 2}
                    onClick={() => void handleCreateTeam()}
                  >
                    Add team
                  </Button>
                </Stack>
              )}
            </CardContent>
          </Card>

          {/* Open invites */}
          {invites.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Open invites
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>For</TableCell>
                        <TableCell>Team</TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                          Expires
                        </TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }} align="right">
                          Joined
                        </TableCell>
                        <TableCell align="right" />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {invites.map((inv) => (
                        <TableRow key={inv.invite_id}>
                          <TableCell>
                            <Typography variant="body2">
                              {inv.email || 'Anyone with the link'}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              {ROLE_LABEL[inv.role]}
                            </Typography>
                          </TableCell>
                          <TableCell>{inv.team_name || 'Whole club'}</TableCell>
                          <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                            {new Date(inv.expires_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell
                            sx={{ display: { xs: 'none', sm: 'table-cell' } }}
                            align="right"
                          >
                            {inv.use_count}
                          </TableCell>
                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                            <Tooltip title={copied === inv.invite_id ? 'Copied' : 'Copy link'}>
                              <IconButton
                                size="small"
                                aria-label="Copy invite link"
                                onClick={() => copy(inviteLink(inv.token), inv.invite_id)}
                              >
                                {copied === inv.invite_id ? (
                                  <Check size={16} />
                                ) : (
                                  <Copy size={16} />
                                )}
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Cancel invite">
                              <IconButton
                                size="small"
                                aria-label="Cancel invite"
                                onClick={() => void handleRevoke(inv)}
                              >
                                <X size={16} />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          )}

          {/* People (club admins) */}
          {isClubAdmin && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  People
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Name</TableCell>
                        <TableCell>Club role</TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                          Teams
                        </TableCell>
                        <TableCell align="right" />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {members.map((m) => {
                        const isSelf = m.user_id === user?.id;
                        return (
                          <TableRow key={m.user_id}>
                            <TableCell>
                              <Typography variant="body2">{m.display_name || 'Unnamed'}</Typography>
                              <Typography variant="caption" color="textSecondary">
                                {m.email}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Select
                                size="small"
                                value={m.role}
                                disabled={isSelf}
                                onChange={(e) => void handleRole(m, e.target.value as ClubRole)}
                              >
                                <MenuItem value="admin">Club admin</MenuItem>
                                <MenuItem value="coach">Coach</MenuItem>
                                <MenuItem value="player">Player</MenuItem>
                              </Select>
                            </TableCell>
                            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                              {m.team_names || '—'}
                            </TableCell>
                            <TableCell align="right">
                              {!isSelf && (
                                <Tooltip title="Remove from club">
                                  <IconButton
                                    size="small"
                                    aria-label="Remove from club"
                                    onClick={() => void handleRemove(m)}
                                  >
                                    <Trash2 size={16} />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          )}
        </Stack>
      )}

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onClose={() => setInviteOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Invite to {club?.club_name}</DialogTitle>
        <DialogContent>
          {newInvite ? (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Alert severity="success">
                Invite ready. It works for 14 days
                {newInvite.email ? ` and only for ${newInvite.email}` : ' for anyone with the link'}
                .
              </Alert>
              <TextField
                size="small"
                label="Invite link"
                value={inviteLink(newInvite.token)}
                InputProps={{ readOnly: true }}
                onFocus={(e) => e.target.select()}
              />
              <Button
                variant="outlined"
                startIcon={copied === 'new' ? <Check size={16} /> : <Copy size={16} />}
                onClick={() => copy(inviteLink(newInvite.token), 'new')}
              >
                {copied === 'new' ? 'Copied' : 'Copy link'}
              </Button>
              {newInvite.email && club && (
                <Button
                  variant="contained"
                  startIcon={<Mail size={16} />}
                  href={inviteMailto({
                    email: newInvite.email,
                    token: newInvite.token,
                    clubName: club.club_name,
                    teamName: teamNameFor(inviteForm.teamId),
                    role: inviteForm.role,
                  })}
                >
                  Open in my email app
                </Button>
              )}
            </Stack>
          ) : (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                select
                size="small"
                label="Invite as"
                value={inviteForm.role}
                onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as ClubRole })}
              >
                <MenuItem value="player">Player</MenuItem>
                {isClubAdmin && <MenuItem value="coach">Coach</MenuItem>}
              </TextField>
              <TextField
                select
                size="small"
                label="Team"
                value={inviteForm.teamId}
                onChange={(e) => setInviteForm({ ...inviteForm, teamId: e.target.value })}
              >
                {isClubAdmin && <MenuItem value="">Whole club (no team yet)</MenuItem>}
                {inviteTeams.map((t) => (
                  <MenuItem key={t.team_id} value={t.team_id}>
                    {t.team_name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                type="email"
                label="Email (optional)"
                helperText="Leave empty for a link anyone can use. With an email, only that person can accept, once."
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {newInvite ? (
            <Button onClick={() => setInviteOpen(false)}>Done</Button>
          ) : (
            <>
              <Button onClick={() => setInviteOpen(false)}>Cancel</Button>
              <Button
                variant="contained"
                disabled={busy || (!isClubAdmin && !inviteForm.teamId)}
                onClick={() => void handleCreateInvite()}
              >
                Create invite
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ClubPage;

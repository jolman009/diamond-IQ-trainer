import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { Check, ClipboardList, Copy, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import {
  checkPremiumStatus,
  getMyPlayers,
  getTeamMembers,
  getUserTeams,
  type CoachedPlayer,
} from '@/services/teamService';
import type { UserTeam } from '@/types/supabase';

interface RosterEntry {
  user_id: string;
  role: string;
  display_name?: string;
}

/**
 * Coach page (coaches and admins).
 * Shows the teams this coach runs, each team's join code and roster,
 * and how every player on those teams is doing.
 */
export const CoachPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams] = useState<UserTeam[]>([]);
  const [rosters, setRosters] = useState<Record<string, RosterEntry[]>>({});
  const [players, setPlayers] = useState<CoachedPlayer[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const { activeTeam } = useActiveTeam();

  // With several teams, follow the team switcher (if it points at a team you coach).
  const focusTeam = teams.length > 1 ? teams.find((t) => t.team_id === activeTeam?.team_id) : undefined;
  const shownTeams = focusTeam ? [focusTeam] : teams;
  const shownPlayers = focusTeam ? players.filter((p) => p.team_name === focusTeam.team_name) : players;

  const load = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    const [allTeams, premium, playerStats] = await Promise.all([
      getUserTeams(user.id, false),
      checkPremiumStatus(user.id),
      getMyPlayers(),
    ]);
    const coached = allTeams.filter((t) => t.user_role === 'owner' || t.user_role === 'admin');
    const rosterLists = await Promise.all(coached.map((t) => getTeamMembers(t.team_id)));
    setTeams(coached);
    setRosters(Object.fromEntries(coached.map((t, i) => [t.team_id, rosterLists[i] ?? []])));
    setPlayers(playerStats);
    setIsPremium(premium);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const copyCode = (code: string) => {
    void navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <ClipboardList size={24} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Coach
        </Typography>
      </Stack>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        Your teams, their join codes, and how your players are doing.
        {focusTeam && ` Showing ${focusTeam.team_name}; switch teams in the menu.`}
      </Typography>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Stack spacing={3}>
          {!isPremium && teams.length === 0 && (
            <Alert severity="info">
              Creating a team needs premium. Ask a Diamond IQ admin to turn it on for your account,
              then create your team on the Teams page.
            </Alert>
          )}

          {teams.length === 0 ? (
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 5 }}>
                <Users size={40} style={{ opacity: 0.5, marginBottom: 12 }} />
                <Typography variant="h6" gutterBottom>
                  You aren't coaching a team yet
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                  Create a team, then share its join code with your players.
                </Typography>
                <Button variant="contained" onClick={() => void navigate('/teams')}>
                  Go to Teams
                </Button>
              </CardContent>
            </Card>
          ) : (
            shownTeams.map((team) => {
              const roster = rosters[team.team_id] ?? [];
              return (
                <Card key={team.team_id}>
                  <CardContent>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      flexWrap="wrap"
                      gap={2}
                      sx={{ mb: 2 }}
                    >
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          {team.team_name}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {team.member_count} members
                        </Typography>
                      </Box>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="body2" color="textSecondary">
                          Join code
                        </Typography>
                        <Chip
                          label={team.team_code}
                          sx={{ fontFamily: 'monospace', fontWeight: 600, letterSpacing: 1 }}
                        />
                        <Tooltip title={copied === team.team_code ? 'Copied' : 'Copy code'}>
                          <IconButton
                            size="small"
                            onClick={() => copyCode(team.team_code)}
                            aria-label="Copy join code"
                          >
                            {copied === team.team_code ? <Check size={16} /> : <Copy size={16} />}
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>

                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Roster
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      {roster.map((m) => (
                        <Chip
                          key={m.user_id}
                          label={`${m.display_name || 'Unnamed'}${m.role === 'member' ? '' : ` (${m.role})`}`}
                          variant={m.role === 'member' ? 'outlined' : 'filled'}
                          size="small"
                        />
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              );
            })
          )}

          {teams.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Player progress
                </Typography>
                {shownPlayers.length === 0 ? (
                  <Typography variant="body2" color="textSecondary">
                    No players on your teams yet. Share a join code to get started.
                  </Typography>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Player</TableCell>
                          <TableCell>Team</TableCell>
                          <TableCell align="right">Accuracy</TableCell>
                          <TableCell align="right">Answers</TableCell>
                          <TableCell align="right">Mastered</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {shownPlayers.map((p) => (
                          <TableRow key={`${p.player_id}-${p.team_name}`}>
                            <TableCell>{p.display_name || 'Unnamed'}</TableCell>
                            <TableCell>{p.team_name}</TableCell>
                            <TableCell align="right">{p.accuracy_pct ?? 0}%</TableCell>
                            <TableCell align="right">{p.total_attempts ?? 0}</TableCell>
                            <TableCell align="right">{p.scenarios_mastered ?? 0}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          )}
        </Stack>
      )}
    </Box>
  );
};

export default CoachPage;

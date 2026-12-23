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
  Tooltip,
  Typography,
} from '@mui/material';
import { Check, ClipboardList, Copy, NotebookPen, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import { plural } from '@/utils/labels';
import { TEAM_ROLE_LABELS } from '@/utils/roles';
import type { TeamRole } from '@/types/supabase';
import { checkPremiumStatus, getTeamMembers, getUserTeams } from '@/services/teamService';
import { TeamInsights } from '@/components/coach/TeamInsights';
import { AssignmentsPanel } from '@/components/coach/AssignmentsPanel';
import type { UserTeam } from '@/types/supabase';

interface RosterEntry {
  user_id: string;
  role: string;
  display_name?: string;
}

/**
 * Coach page (coaches and admins).
 * Shows the teams this coach runs, each team's join code and roster,
 * and the team dashboard built from every saved answer (TeamInsights).
 */
export const CoachPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams] = useState<UserTeam[]>([]);
  const [rosters, setRosters] = useState<Record<string, RosterEntry[]>>({});
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const { activeTeam } = useActiveTeam();

  // With several teams, follow the team switcher (if it points at a team you coach).
  const focusTeam = teams.length > 1 ? teams.find((t) => t.team_id === activeTeam?.team_id) : undefined;
  const shownTeams = focusTeam ? [focusTeam] : teams;
  // The dashboard shows one team at a time: the switcher's team, or the first one.
  const dashboardTeam = focusTeam ?? teams[0];

  const load = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    const [allTeams, premium] = await Promise.all([getUserTeams(user.id, false), checkPremiumStatus(user.id)]);
    const coached = allTeams.filter((t) => t.user_role === 'owner' || t.user_role === 'admin');
    const rosterLists = await Promise.all(coached.map((t) => getTeamMembers(t.team_id)));
    setTeams(coached);
    setRosters(Object.fromEntries(coached.map((t, i) => [t.team_id, rosterLists[i] ?? []])));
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
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={1.5}
        sx={{ mb: 3 }}
      >
        <Typography variant="body2" color="textSecondary">
          Your teams, their join codes, assignments, and how your players are answering.
          {teams.length > 1 && dashboardTeam && ` Showing ${dashboardTeam.team_name}; switch teams in the menu.`}
        </Typography>
        {teams.length > 0 && (
          <Button
            variant="outlined"
            startIcon={<NotebookPen size={16} />}
            onClick={() => void navigate('/coach/plans')}
            sx={{ flexShrink: 0 }}
          >
            Practice plans
          </Button>
        )}
      </Stack>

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
                <Users size={40} style={{ opacity: 0.5, margin: '0 auto 12px' }} />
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
                          {plural(team.member_count, 'member')}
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
                          label={`${m.display_name || 'Unnamed'}${m.role === 'member' ? '' : ` (${TEAM_ROLE_LABELS[m.role as TeamRole].toLowerCase()})`}`}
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

          {dashboardTeam && (
            <AssignmentsPanel
              key={dashboardTeam.team_id}
              teamId={dashboardTeam.team_id}
              teamName={dashboardTeam.team_name}
            />
          )}

          {dashboardTeam && <TeamInsights teamId={dashboardTeam.team_id} teamName={dashboardTeam.team_name} />}
        </Stack>
      )}
    </Box>
  );
};

export default CoachPage;

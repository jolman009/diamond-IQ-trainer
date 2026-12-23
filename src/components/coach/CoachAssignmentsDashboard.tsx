import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { AlertTriangle, ClipboardCheck, Copy, Plus, Users } from 'lucide-react';
import { coachNudgeMessage } from '@/utils/reminders';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import {
  dueLabel,
  getAssignmentResults,
  getTeamAssignments,
  type AssignmentResult,
  type TeamAssignment,
} from '@/services/assignmentService';
import { tendencyLabel } from '@/data/scoutingTendencies';
import { CreateAssignmentDialog } from './CreateAssignmentDialog';
import { ResultsDialog } from './AssignmentsPanel';

interface Row {
  assignment: TeamAssignment;
  results: AssignmentResult[];
}

/** Share of first answers that were the best play, over players who answered. */
function averageScore(results: AssignmentResult[]): number | null {
  const answered = results.reduce((n, r) => n + r.answered, 0);
  if (answered === 0) return null;
  return results.reduce((n, r) => n + r.best, 0) / answered;
}

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);

/**
 * The coach's Assignments page: results and analytics for the assignments
 * they gave one team (the team in the switcher, or their first team).
 */
export const CoachAssignmentsDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { teams, activeTeam } = useActiveTeam();
  const coached = useMemo(
    () => teams.filter((t) => t.user_role === 'owner' || t.user_role === 'admin'),
    [teams]
  );
  const team = coached.find((t) => t.team_id === activeTeam?.team_id) ?? coached[0];

  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [resultsFor, setResultsFor] = useState<TeamAssignment | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!team) return;
    setRows(null);
    const res = await getTeamAssignments(team.team_id);
    if (res.error) {
      setError(res.error);
      setRows([]);
      return;
    }
    const results = await Promise.all(res.assignments.map((a) => getAssignmentResults(a.id)));
    setError(results.find((r) => r.error)?.error ?? null);
    setRows(res.assignments.map((a, i) => ({ assignment: a, results: results[i]?.results ?? [] })));
  }, [team]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!team) {
    return (
      <Card>
        <CardContent sx={{ textAlign: 'center', py: 5 }}>
          <Users size={40} style={{ opacity: 0.5, margin: '0 auto 12px' }} />
          <Typography variant="h6" gutterBottom>
            You aren't coaching a team yet
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Once you have a team, you can give it quizzes and see the results here.
          </Typography>
          <Button variant="contained" onClick={() => void navigate('/coach')}>
            Go to Coach
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Team-wide numbers across all open assignments.
  const all = rows ?? [];
  const slots = all.reduce((n, r) => n + r.assignment.players, 0);
  const finished = all.reduce((n, r) => n + r.assignment.players_finished, 0);
  const overall = averageScore(all.flatMap((r) => r.results));
  // Assignments due soon or overdue, with the players who haven't finished.
  const behindGroups = all.flatMap((r) => {
    const due = dueLabel(r.assignment.due_at);
    if (due !== 'Overdue' && due !== 'Due today' && due !== 'Due tomorrow') return [];
    const players = r.results
      .filter((p) => p.answered < p.total)
      .map((p) => ({ id: p.user_id, name: p.display_name || 'Unnamed', left: p.total - p.answered }));
    return players.length > 0 ? [{ assignment: r.assignment, due, players }] : [];
  });
  // Each player once, however many assignments they are behind on.
  const behindCount = new Set(behindGroups.flatMap((g) => g.players.map((p) => p.id))).size;

  const copyReminder = async (g: (typeof behindGroups)[number]) => {
    const text = coachNudgeMessage({
      title: g.assignment.title,
      dueAt: g.assignment.due_at,
      names: g.players.map((p) => p.name.split(' ')[0] ?? p.name),
      link: `${window.location.origin}/assignments`,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(g.assignment.id);
      window.setTimeout(() => setCopied((c) => (c === g.assignment.id ? null : c)), 2500);
    } catch {
      window.prompt('Copy this reminder:', text);
    }
  };

  const tiles = [
    { label: 'OPEN ASSIGNMENTS', value: String(all.length) },
    {
      label: 'COMPLETION',
      value: slots > 0 ? `${Math.round((finished / slots) * 100)}%` : '—',
      sub: `${finished} of ${slots} finished`,
    },
    { label: 'AVERAGE SCORE', value: pct(overall), sub: 'best play on first try' },
    { label: 'BEHIND (DUE SOON)', value: String(behindCount), sub: behindCount === 1 ? 'player not finished' : 'players not finished' },
  ];

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
      >
        <Typography variant="body2" color="textSecondary">
          Results for <b>{team.team_name}</b>
          {coached.length > 1 && '. Switch teams in the menu.'}
        </Typography>
        <Button
          variant="contained"
          startIcon={<Plus size={16} />}
          onClick={() => setCreating(true)}
        >
          New assignment
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      {!rows ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            }}
          >
            {tiles.map((t) => (
              <Card key={t.label} variant="outlined">
                <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                  <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                    {t.label}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {t.value}
                  </Typography>
                  {t.sub && (
                    <Typography variant="caption" color="textSecondary">
                      {t.sub}
                    </Typography>
                  )}
                </CardContent>
              </Card>
            ))}
          </Box>

          {behindGroups.length > 0 && (
            <Alert
              severity="warning"
              icon={<AlertTriangle size={20} />}
              sx={{ '& .MuiAlert-message': { width: '100%' } }}
            >
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                Not finished, and due soon or overdue
              </Typography>
              <Stack spacing={1}>
                {behindGroups.map((g) => (
                  <Stack
                    key={g.assignment.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    justifyContent="space-between"
                  >
                    <Typography variant="body2">
                      <b>{g.assignment.title}</b> ({g.due.toLowerCase()}):{' '}
                      {g.players
                        .slice(0, 6)
                        .map((p) => `${p.name} (${p.left} left)`)
                        .join(', ')}
                      {g.players.length > 6 && ` and ${g.players.length - 6} more`}
                    </Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      startIcon={<Copy size={14} />}
                      onClick={() => void copyReminder(g)}
                      sx={{ flexShrink: 0 }}
                    >
                      {copied === g.assignment.id ? 'Copied' : 'Copy reminder'}
                    </Button>
                  </Stack>
                ))}
              </Stack>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
                Paste the reminder into your team's group chat. Players also see a reminder in the
                app.
              </Typography>
            </Alert>
          )}

          <Card>
            <CardContent>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <ClipboardCheck size={20} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Assignments
                </Typography>
              </Stack>
              {all.length === 0 ? (
                <Typography variant="body2" color="textSecondary">
                  No assignments yet. Tap New assignment to build a quiz from a scouting report or
                  pick scenarios yourself.
                </Typography>
              ) : (
                <TableContainer>
                  {/* Tighter on phones; "Lowest" is also in the results. */}
                  <Table
                    size="small"
                    sx={{ '& .MuiTableCell-root': { px: { xs: 0.5, sm: 2 } } }}
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell>Assignment</TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Due</TableCell>
                        <TableCell sx={{ minWidth: { sm: 150 } }}>Finished</TableCell>
                        <TableCell align="right">Avg score</TableCell>
                        <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                          Lowest
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {all.map(({ assignment: a, results }) => {
                        const due = dueLabel(a.due_at);
                        const scored = results.filter((r) => r.answered > 0);
                        const lowest = scored.length
                          ? scored.reduce((lo, r) =>
                              r.best / r.answered < lo.best / lo.answered ? r : lo
                            )
                          : null;
                        return (
                          <TableRow key={a.id} hover>
                            <TableCell>
                              <Stack
                                direction="row"
                                spacing={1}
                                alignItems="center"
                                flexWrap="wrap"
                                useFlexGap
                              >
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {a.title}
                                </Typography>
                                <Chip
                                  size="small"
                                  label={a.mode === 'quiz' ? 'Quiz' : 'Practice'}
                                  color={a.mode === 'quiz' ? 'primary' : 'secondary'}
                                />
                              </Stack>
                              {due && (
                                <Typography
                                  variant="caption"
                                  color={due === 'Overdue' ? 'error' : 'textSecondary'}
                                  sx={{ display: { xs: 'block', sm: 'none' } }}
                                >
                                  {due}
                                </Typography>
                              )}
                              <Typography variant="caption" color="textSecondary">
                                {a.scenario_ids.length} scenarios
                                {a.opponent ? ` · vs ${a.opponent}` : ''}
                                {a.tendencies.length > 0 &&
                                  ` · ${a.tendencies.map(tendencyLabel).join(', ')}`}
                              </Typography>
                            </TableCell>
                            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                              {due ? (
                                <Typography
                                  variant="body2"
                                  color={due === 'Overdue' ? 'error' : 'inherit'}
                                >
                                  {due.replace(/^Due /, '')}
                                </Typography>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {a.players_finished} of {a.players}
                              </Typography>
                              <LinearProgress
                                variant="determinate"
                                value={a.players ? (a.players_finished / a.players) * 100 : 0}
                                sx={{ height: 5, borderRadius: 1, mt: 0.5 }}
                              />
                            </TableCell>
                            <TableCell align="right">{pct(averageScore(results))}</TableCell>
                            <TableCell
                              align="right"
                              sx={{ display: { xs: 'none', sm: 'table-cell' } }}
                            >
                              {lowest ? (
                                <Typography variant="body2">
                                  {lowest.display_name || 'Unnamed'} (
                                  {pct(lowest.best / lowest.answered)})
                                </Typography>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                            <TableCell align="right">
                              <Button
                                size="small"
                                variant="outlined"
                                sx={{ px: { xs: 1, sm: 2 } }}
                                onClick={() => setResultsFor(a)}
                              >
                                Results
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <CreateAssignmentDialog
        open={creating}
        teamId={team.team_id}
        teamName={team.team_name}
        onClose={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          void load();
        }}
      />
      {resultsFor && <ResultsDialog assignment={resultsFor} onClose={() => setResultsFor(null)} />}
    </Stack>
  );
};

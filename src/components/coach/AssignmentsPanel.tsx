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
  DialogContentText,
  DialogTitle,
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
import { ClipboardCheck, Plus, Trash2, X } from 'lucide-react';
import {
  archiveAssignment,
  dueLabel,
  getAssignmentResults,
  getTeamAssignments,
  type AssignmentResult,
  type TeamAssignment,
} from '@/services/assignmentService';
import { tendencyLabel } from '@/data/scoutingTendencies';
import { CreateAssignmentDialog } from './CreateAssignmentDialog';

interface Props {
  teamId: string;
  teamName: string;
}

/**
 * Coach page section: the team's assignments, who has finished them, and a
 * button to make a new one.
 */
export const AssignmentsPanel: React.FC<Props> = ({ teamId, teamName }) => {
  const [assignments, setAssignments] = useState<TeamAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [resultsFor, setResultsFor] = useState<TeamAssignment | null>(null);
  const [removing, setRemoving] = useState<TeamAssignment | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getTeamAssignments(teamId);
    setAssignments(res.assignments);
    setError(res.error);
    setLoading(false);
  }, [teamId]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmRemove = async () => {
    if (!removing) return;
    const { error: err } = await archiveAssignment(removing.id);
    setRemoving(null);
    if (err) setError(err);
    void load();
  };

  return (
    <Card>
      <CardContent>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1}
          sx={{ mb: 2 }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <ClipboardCheck size={20} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Assignments
            </Typography>
          </Stack>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setCreating(true)}>
            New assignment
          </Button>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={28} />
          </Box>
        ) : assignments.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No assignments yet. Make a quiz from a scouting report on your next opponent, or pick
            scenarios yourself. Players see it on their Assignments page.
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {assignments.map((a) => {
              const due = dueLabel(a.due_at);
              const pct = a.players > 0 ? (a.players_finished / a.players) * 100 : 0;
              return (
                <Card key={a.id} variant="outlined">
                  <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      gap={1.5}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {a.title}
                          </Typography>
                          <Chip
                            size="small"
                            label={a.mode === 'quiz' ? 'Quiz' : 'Practice'}
                            color={a.mode === 'quiz' ? 'primary' : 'secondary'}
                          />
                          {due && (
                            <Chip
                              size="small"
                              variant="outlined"
                              label={due}
                              color={due === 'Overdue' ? 'error' : 'default'}
                            />
                          )}
                        </Stack>
                        <Typography variant="body2" color="textSecondary">
                          {a.scenario_ids.length} scenarios
                          {a.opponent ? ` · vs ${a.opponent}` : ''}
                        </Typography>
                        {a.tendencies.length > 0 && (
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
                            {a.tendencies.map((t) => (
                              <Chip key={t} size="small" variant="outlined" label={tendencyLabel(t)} />
                            ))}
                          </Stack>
                        )}
                      </Box>
                      <Box sx={{ minWidth: 200 }}>
                        <Typography variant="body2" sx={{ mb: 0.5 }}>
                          {a.players_finished} of {a.players} players finished
                          {a.players_started > a.players_finished &&
                            ` (${a.players_started - a.players_finished} started)`}
                        </Typography>
                        <LinearProgress variant="determinate" value={pct} sx={{ height: 6, borderRadius: 1 }} />
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          <Button size="small" variant="outlined" onClick={() => setResultsFor(a)}>
                            Results
                          </Button>
                          <Button
                            size="small"
                            color="inherit"
                            startIcon={<Trash2 size={14} />}
                            onClick={() => setRemoving(a)}
                          >
                            Remove
                          </Button>
                        </Stack>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              );
            })}
          </Stack>
        )}
      </CardContent>

      <CreateAssignmentDialog
        open={creating}
        teamId={teamId}
        teamName={teamName}
        onClose={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          void load();
        }}
      />

      {resultsFor && <ResultsDialog assignment={resultsFor} onClose={() => setResultsFor(null)} />}

      <Dialog open={!!removing} onClose={() => setRemoving(null)}>
        <DialogTitle>Remove this assignment?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            “{removing?.title}” will disappear for your players. Answers they already gave stay in
            their history and on your dashboard.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemoving(null)} color="inherit">
            Cancel
          </Button>
          <Button onClick={() => void confirmRemove()} color="error" variant="contained">
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export const ResultsDialog: React.FC<{ assignment: TeamAssignment; onClose: () => void }> = ({
  assignment,
  onClose,
}) => {
  const [results, setResults] = useState<AssignmentResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getAssignmentResults(assignment.id).then((res) => {
      setResults(res.results);
      setError(res.error);
    });
  }, [assignment.id]);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ pr: 6 }}>
        {assignment.title}
        <Button
          onClick={onClose}
          aria-label="Close"
          sx={{ position: 'absolute', right: 8, top: 12, minWidth: 0 }}
          color="inherit"
        >
          <X size={18} />
        </Button>
      </DialogTitle>
      <DialogContent dividers sx={{ px: { xs: 1, sm: 3 } }}>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          Score counts each player’s first answer to each scenario.
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        {!results ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={28} />
          </Box>
        ) : results.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No players on this team yet.
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small" sx={{ '& .MuiTableCell-root': { px: { xs: 0.5, sm: 2 } } }}>
              <TableHead>
                <TableRow>
                  <TableCell>Player</TableCell>
                  <TableCell align="right">Done</TableCell>
                  <TableCell align="right">Score</TableCell>
                  <TableCell align="right">Best</TableCell>
                  <TableCell align="right">OK</TableCell>
                  <TableCell align="right">Wrong</TableCell>
                  <TableCell align="right">Timed out</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {results.map((r) => {
                  const finished = r.answered >= r.total;
                  return (
                    <TableRow key={r.user_id}>
                      <TableCell>{r.display_name || 'Unnamed'}</TableCell>
                      <TableCell align="right">
                        {r.answered === 0 ? (
                          <Chip size="small" label="Not started" variant="outlined" />
                        ) : finished ? (
                          <Chip size="small" label="Finished" color="success" />
                        ) : (
                          `${r.answered} / ${r.total}`
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {r.answered > 0 ? `${Math.round((r.best / r.answered) * 100)}%` : '—'}
                      </TableCell>
                      <TableCell align="right">{r.best}</TableCell>
                      <TableCell align="right">{r.ok}</TableCell>
                      <TableCell align="right">{r.bad}</TableCell>
                      <TableCell align="right">{r.timeouts}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
};

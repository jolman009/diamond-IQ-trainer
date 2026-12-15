import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import { AlertTriangle, BarChart3, X } from 'lucide-react';
import {
  getPlayerAnswers,
  getTeamInsights,
  type PlayerAnswer,
  type PlayerAnswerSummary,
  type TeamInsightsData,
} from '@/services/coachInsightsService';
import {
  MIN_ANSWERS_PER_SITUATION,
  bestRate,
  buildHeatmap,
  situationLabel,
  summarizeSituations,
  weakestSituations,
} from '@/utils/teamInsights';
import { STARTER_DATASET } from '@/data/starterDataset';
import type { AnswerQuality } from '@/types/drillSession';

const PERIODS = [7, 30, 90] as const;

const scenarioTitles = new Map(STARTER_DATASET.scenarios.map((s) => [s.id, s.title]));

const QUALITY_LABEL: Record<AnswerQuality, string> = {
  best: 'Best play',
  ok: 'OK play',
  bad: 'Wrong play',
  timeout: 'Ran out of time',
};

const QUALITY_COLOR: Record<AnswerQuality, 'success' | 'warning' | 'error' | 'default'> = {
  best: 'success',
  ok: 'warning',
  bad: 'error',
  timeout: 'default',
};

const pct = (rate: number) => `${Math.round(rate * 100)}%`;

function seconds(ms: number | null): string {
  return ms === null ? '–' : `${(ms / 1000).toFixed(1)}s`;
}

function timeAgo(iso: string | null): string {
  if (!iso) return 'Never';
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'Yesterday' : `${days}d ago`;
}

interface TeamInsightsProps {
  teamId: string;
  teamName: string;
}

/**
 * Coach dashboard for one team, built from every saved answer:
 * headline numbers, the weakest situations, a player × situation grid,
 * and each player's recent answers.
 */
export const TeamInsights: React.FC<TeamInsightsProps> = ({ teamId, teamName }) => {
  const theme = useTheme();
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<TeamInsightsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [openPlayer, setOpenPlayer] = useState<PlayerAnswerSummary | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    const result = await getTeamInsights(teamId, days);
    setData(result.data);
    setError(result.error);
    setIsLoading(false);
  }, [teamId, days]);

  useEffect(() => {
    void load();
  }, [load]);

  // Coaches show up in the grid only if they have answered something themselves.
  const players = useMemo(
    () => (data?.players ?? []).filter((p) => p.team_role === 'member' || p.answers > 0),
    [data]
  );
  const situations = useMemo(() => summarizeSituations(data?.categories ?? []), [data]);
  const weakest = useMemo(() => weakestSituations(situations), [situations]);
  const heatmap = useMemo(() => buildHeatmap(data?.categories ?? []), [data]);

  const totals = useMemo(() => {
    const answers = players.reduce((n, p) => n + p.answers, 0);
    const best = players.reduce((n, p) => n + p.best, 0);
    const active = players.filter((p) => p.answers > 0).length;
    const timed = players.filter((p) => p.avg_response_ms !== null && p.answers > 0);
    const avgMs = timed.length
      ? timed.reduce((n, p) => n + (p.avg_response_ms ?? 0) * p.answers, 0) /
        timed.reduce((n, p) => n + p.answers, 0)
      : null;
    return { answers, best, active, avgMs };
  }, [players]);

  // The player column stays put while the grid scrolls sideways. It needs the
  // card's own colour (dark mode lightens cards with a faint white overlay).
  const stickyCell = {
    position: 'sticky',
    left: 0,
    zIndex: 1,
    bgcolor: 'background.paper',
    backgroundImage:
      theme.palette.mode === 'dark'
        ? `linear-gradient(${alpha('#fff', 0.05)}, ${alpha('#fff', 0.05)})`
        : 'none',
  } as const;

  const cellColor = (rate: number) => {
    const color =
      rate >= 0.8
        ? theme.palette.success.main
        : rate >= 0.5
          ? theme.palette.warning.main
          : theme.palette.error.main;
    return alpha(color, 0.28);
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <BarChart3 size={22} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {teamName}: how the team is answering
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Every answer your players give is saved and checked by the server.
            </Typography>
          </Box>
        </Stack>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={days}
          onChange={(_, value: number | null) => value && setDays(value)}
          aria-label="Time period"
        >
          {PERIODS.map((d) => (
            <ToggleButton key={d} value={d}>
              Last {d} days
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={28} />
        </Box>
      ) : error ? (
        <Alert severity="error">Couldn't load this team's answers: {error}</Alert>
      ) : (
        <>
          {/* Headline numbers */}
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            }}
          >
            {[
              { label: 'Answers', value: totals.answers.toLocaleString() },
              {
                label: 'Best play rate',
                value: totals.answers ? pct(bestRate(totals.best, totals.answers)) : '–',
              },
              { label: 'Players active', value: `${totals.active} of ${players.length}` },
              {
                label: 'Avg answer time',
                value: seconds(totals.avgMs === null ? null : Math.round(totals.avgMs)),
              },
            ].map((tile) => (
              <Card key={tile.label} variant="outlined">
                <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                  <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                    {tile.label.toUpperCase()}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {tile.value}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>

          {totals.answers === 0 ? (
            <Alert severity="info">
              No answers in the last {days} days yet. Once your players drill, you'll see which
              situations they handle well and which need work.
            </Alert>
          ) : (
            <>
              {/* Weakest situations */}
              <Card>
                <CardContent>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                    <AlertTriangle size={18} color={theme.palette.warning.main} />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Weakest situations
                    </Typography>
                  </Stack>
                  {weakest.length === 0 ? (
                    <Typography variant="body2" color="textSecondary">
                      Not enough answers yet. A situation needs at least {MIN_ANSWERS_PER_SITUATION}{' '}
                      team answers before it shows here.
                    </Typography>
                  ) : (
                    <Box
                      sx={{
                        display: 'grid',
                        gap: 2,
                        gridTemplateColumns: { xs: '1fr', md: `repeat(${weakest.length}, 1fr)` },
                      }}
                    >
                      {weakest.map((s) => (
                        <Card
                          key={s.category}
                          variant="outlined"
                          sx={{ bgcolor: cellColor(s.bestRate) }}
                        >
                          <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                              {situationLabel(s.category)}
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: 700 }}>
                              {pct(s.bestRate)}{' '}
                              <Typography component="span" variant="body2" color="textSecondary">
                                best play
                              </Typography>
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              {s.answers} answers · {s.bad} wrong · {s.timeouts} timed out
                            </Typography>
                            {s.playersStruggling > 0 && (
                              <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
                                {s.playersStruggling}{' '}
                                {s.playersStruggling === 1 ? 'player' : 'players'} struggling
                              </Typography>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </Box>
                  )}
                </CardContent>
              </Card>

              {/* Player × situation grid */}
              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                    Players by situation
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                    Best play rate for each player in each situation. Green is 80% or more, amber
                    50–79%, red under 50%. Hover over (or press and hold) a cell for the count.
                  </Typography>
                  <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                    <Table
                      size="small"
                      sx={{ '& td, & th': { whiteSpace: 'nowrap', px: { xs: 1, sm: 2 } } }}
                    >
                      <TableHead>
                        <TableRow>
                          <TableCell sx={stickyCell}>Player</TableCell>
                          {situations.map((s) => (
                            <TableCell key={s.category} align="center">
                              {situationLabel(s.category)}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {players.map((p) => (
                          <TableRow key={p.user_id}>
                            <TableCell sx={stickyCell}>{p.display_name || 'Unnamed'}</TableCell>
                            {situations.map((s) => {
                              const cell = heatmap[p.user_id]?.[s.category];
                              if (!cell) {
                                return (
                                  <TableCell
                                    key={s.category}
                                    align="center"
                                    sx={{ color: 'text.disabled' }}
                                  >
                                    –
                                  </TableCell>
                                );
                              }
                              const rate = bestRate(cell.best, cell.answers);
                              return (
                                <Tooltip
                                  key={s.category}
                                  title={`${cell.best} of ${cell.answers} best · ${cell.ok} OK · ${cell.bad} wrong · ${cell.timeouts} timed out`}
                                >
                                  <TableCell
                                    align="center"
                                    sx={{ bgcolor: cellColor(rate), fontWeight: 600 }}
                                  >
                                    {pct(rate)}
                                  </TableCell>
                                </Tooltip>
                              );
                            })}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </>
          )}

          {/* Player list */}
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                Players
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                Tap a player to see their recent answers.
              </Typography>
              {players.length === 0 ? (
                <Typography variant="body2" color="textSecondary">
                  No players on this team yet. Share the join code to get started.
                </Typography>
              ) : (
                <TableContainer>
                  <Table
                    size="small"
                    sx={{ '& td, & th': { whiteSpace: 'nowrap', px: { xs: 1, sm: 2 } } }}
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell>Player</TableCell>
                        <TableCell align="right">Answers</TableCell>
                        <TableCell align="right">Best play</TableCell>
                        <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                          Avg time
                        </TableCell>
                        <TableCell align="right">Last answer</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {players.map((p) => (
                        <TableRow
                          key={p.user_id}
                          hover
                          onClick={() => setOpenPlayer(p)}
                          sx={{ cursor: 'pointer' }}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setOpenPlayer(p);
                            }
                          }}
                        >
                          <TableCell>{p.display_name || 'Unnamed'}</TableCell>
                          <TableCell align="right">{p.answers}</TableCell>
                          <TableCell align="right">
                            {p.answers ? pct(bestRate(p.best, p.answers)) : '–'}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{ display: { xs: 'none', sm: 'table-cell' } }}
                          >
                            {seconds(p.avg_response_ms)}
                          </TableCell>
                          <TableCell align="right">{timeAgo(p.last_answered_at)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <PlayerAnswersDialog
        teamId={teamId}
        player={openPlayer}
        onClose={() => setOpenPlayer(null)}
      />
    </Stack>
  );
};

const PlayerAnswersDialog: React.FC<{
  teamId: string;
  player: PlayerAnswerSummary | null;
  onClose: () => void;
}> = ({ teamId, player, onClose }) => {
  const [answers, setAnswers] = useState<PlayerAnswer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!player) return;
    let cancelled = false;
    setIsLoading(true);
    setAnswers([]);
    void getPlayerAnswers(teamId, player.user_id).then((result) => {
      if (cancelled) return;
      setAnswers(result.answers);
      setError(result.error);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [teamId, player]);

  return (
    <Dialog open={!!player} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pr: 6 }}>
        {player?.display_name || 'Player'}: recent answers
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{ position: 'absolute', right: 8, top: 8 }}
        >
          <X size={18} />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={24} />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : answers.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No answers yet.
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {answers.map((a) => (
              <Stack
                key={a.id}
                direction="row"
                spacing={1.5}
                alignItems="center"
                justifyContent="space-between"
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {scenarioTitles.get(a.scenario_id) ?? a.scenario_id}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {situationLabel(a.category)} · {seconds(a.response_ms)} ·{' '}
                    {timeAgo(a.answered_at)}
                  </Typography>
                </Box>
                <Chip
                  size="small"
                  label={QUALITY_LABEL[a.quality]}
                  color={QUALITY_COLOR[a.quality]}
                />
              </Stack>
            ))}
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TeamInsights;

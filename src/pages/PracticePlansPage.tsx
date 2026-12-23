import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { CalendarDays, Clock, FilePlus, NotebookPen, Sparkles, Trash2, Users } from 'lucide-react';
import { useCoachedTeam } from '@/hooks/useCoachedTeam';
import { TeamNeedsCard } from '@/components/coach/TeamNeedsCard';
import { SuggestPlanDialog } from '@/components/coach/SuggestPlanDialog';
import {
  archivePracticePlan,
  getPlanInputs,
  getTeamPracticePlans,
  practiceDateLabel,
  savePracticePlan,
  type PracticePlanSummary,
} from '@/services/practicePlanService';
import { computeNeeds, type ScenarioNeedRow } from '@/utils/practicePlanEngine';
import { situationLabel } from '@/utils/teamInsights';

/**
 * Practice plans (coaches). Shows what the team should work on, built from
 * players' answers, and the team's saved plans. "Suggest a plan" turns the
 * weakest situations into a timed practice the coach can edit and print.
 */
export const PracticePlansPage: React.FC = () => {
  const navigate = useNavigate();
  const { team, teams, isLoading: teamsLoading } = useCoachedTeam();
  const [days, setDays] = useState(28);
  const [rows, setRows] = useState<ScenarioNeedRow[]>([]);
  const [plans, setPlans] = useState<PracticePlanSummary[]>([]);
  const [loadingNeeds, setLoadingNeeds] = useState(true);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [creatingBlank, setCreatingBlank] = useState(false);
  const [removing, setRemoving] = useState<PracticePlanSummary | null>(null);

  const teamId = team?.team_id;

  const loadNeeds = useCallback(async () => {
    if (!teamId) return;
    setLoadingNeeds(true);
    const res = await getPlanInputs(teamId, days);
    setRows(res.rows);
    if (res.error) setError(res.error);
    setLoadingNeeds(false);
  }, [teamId, days]);

  const loadPlans = useCallback(async () => {
    if (!teamId) return;
    setLoadingPlans(true);
    const res = await getTeamPracticePlans(teamId);
    setPlans(res.plans);
    if (res.error) setError(res.error);
    setLoadingPlans(false);
  }, [teamId]);

  useEffect(() => {
    void loadNeeds();
  }, [loadNeeds]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const needs = useMemo(() => computeNeeds(rows), [rows]);

  const createBlank = async () => {
    if (!teamId) return;
    setCreatingBlank(true);
    const { id, error: err } = await savePracticePlan({
      teamId,
      title: 'Practice plan',
      durationMin: 90,
      focus: [],
      blocks: [],
      source: 'custom',
    });
    setCreatingBlank(false);
    if (err || !id) {
      setError(err ?? 'Could not create the plan.');
      return;
    }
    void navigate(`/coach/plans/${id}`);
  };

  const confirmRemove = async () => {
    if (!removing) return;
    const { error: err } = await archivePracticePlan(removing.id);
    setRemoving(null);
    if (err) setError(err);
    void loadPlans();
  };

  if (teamsLoading && teams.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <NotebookPen size={24} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Practice plans
        </Typography>
      </Stack>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        {team
          ? `Turn ${team.team_name}'s weakest situations into a practice you can edit and print.`
          : 'Turn your team\'s weakest situations into a practice you can edit and print.'}
        {teams.length > 1 && ' Switch teams in the menu.'}
      </Typography>

      {!team ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 5 }}>
            <Users size={40} style={{ opacity: 0.5, margin: '0 auto 12px' }} />
            <Typography variant="h6" gutterBottom>
              You aren't coaching a team yet
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Practice plans are built from your players' answers. Create a team first.
            </Typography>
            <Button variant="contained" component={RouterLink} to="/coach">
              Go to Coach
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={3}>
          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <Stack direction="row" gap={1.5} flexWrap="wrap">
            <Button
              variant="contained"
              startIcon={<Sparkles size={18} />}
              onClick={() => setSuggesting(true)}
              disabled={loadingNeeds}
            >
              Suggest a plan
            </Button>
            <Button
              variant="outlined"
              startIcon={<FilePlus size={18} />}
              onClick={() => void createBlank()}
              disabled={creatingBlank}
            >
              Blank plan
            </Button>
          </Stack>

          <TeamNeedsCard needs={needs} days={days} onDaysChange={setDays} loading={loadingNeeds} />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>
              Saved plans
            </Typography>
            {loadingPlans ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                <CircularProgress size={28} />
              </Box>
            ) : plans.length === 0 ? (
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="textSecondary">
                    No plans yet. "Suggest a plan" builds one from your players' answers in a few seconds.
                  </Typography>
                </CardContent>
              </Card>
            ) : (
              <Stack spacing={1.5}>
                {plans.map((plan) => (
                  <Card key={plan.id} variant="outlined" sx={{ display: 'flex', alignItems: 'stretch' }}>
                    <CardActionArea component={RouterLink} to={`/coach/plans/${plan.id}`} sx={{ flex: 1 }}>
                      <CardContent>
                        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.5 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {plan.title}
                          </Typography>
                          <Chip
                            size="small"
                            label={plan.status === 'final' ? 'Ready' : 'Draft'}
                            color={plan.status === 'final' ? 'success' : 'default'}
                          />
                          {plan.followup_assignment_id && (
                            <Chip size="small" variant="outlined" label="Follow-up quiz sent" />
                          )}
                        </Stack>
                        <Stack direction="row" gap={2} flexWrap="wrap" sx={{ color: 'text.secondary', mb: 1 }}>
                          {plan.practice_date && (
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <CalendarDays size={14} />
                              <Typography variant="body2">{practiceDateLabel(plan.practice_date)}</Typography>
                            </Stack>
                          )}
                          <Stack direction="row" spacing={0.5} alignItems="center">
                            <Clock size={14} />
                            <Typography variant="body2">
                              {plan.duration_min} min · {plan.block_count} blocks
                            </Typography>
                          </Stack>
                          {plan.created_by_name && (
                            <Typography variant="body2">by {plan.created_by_name}</Typography>
                          )}
                        </Stack>
                        {plan.focus.length > 0 && (
                          <Stack direction="row" gap={0.75} flexWrap="wrap">
                            {plan.focus.map((c) => (
                              <Chip key={c} size="small" variant="outlined" label={situationLabel(c)} />
                            ))}
                          </Stack>
                        )}
                      </CardContent>
                    </CardActionArea>
                    <Box sx={{ display: 'flex', alignItems: 'center', pr: 1 }}>
                      <Tooltip title="Remove plan">
                        <IconButton onClick={() => setRemoving(plan)} aria-label={`Remove ${plan.title}`}>
                          <Trash2 size={18} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Card>
                ))}
              </Stack>
            )}
          </Box>
        </Stack>
      )}

      {team && (
        <SuggestPlanDialog
          open={suggesting}
          onClose={() => setSuggesting(false)}
          onCreated={(id) => void navigate(`/coach/plans/${id}`)}
          teamId={team.team_id}
          rows={rows}
          needs={needs}
          days={days}
          playerCount={Math.max(0, team.member_count - 1)}
        />
      )}

      <Dialog open={!!removing} onClose={() => setRemoving(null)}>
        <DialogTitle>Remove this plan?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            "{removing?.title}" will be removed from your team's plans. A follow-up quiz made from it stays.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemoving(null)}>Cancel</Button>
          <Button color="error" onClick={() => void confirmRemove()}>
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PracticePlansPage;

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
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
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { ArrowLeft, ClipboardCheck, Plus, Printer, Save, Send } from 'lucide-react';
import {
  getPlanInputs,
  getPracticePlan,
  savePracticePlan,
  type PlanStatus,
  type PracticePlan,
} from '@/services/practicePlanService';
import { createAssignment, dueLabel, getTeamAssignments, type TeamAssignment } from '@/services/assignmentService';
import { PlanBlockCard } from '@/components/coach/PlanBlockCard';
import { AddBlockDialog } from '@/components/coach/AddBlockDialog';
import { PrintablePlan } from '@/components/coach/PrintablePlan';
import { STARTER_DATASET } from '@/data/starterDataset';
import { CategoryEnum } from '@/types/scenario';
import type { PlanBlock } from '@/types/practicePlan';
import { blockStarts, computeNeeds, followupScenarios, totalMinutes } from '@/utils/practicePlanEngine';
import { situationLabel } from '@/utils/teamInsights';

const scenarioTitle = new Map(STARTER_DATASET.scenarios.map((s) => [s.id, s.title]));

interface Draft {
  title: string;
  practiceDate: string;
  durationMin: number;
  focus: string[];
  blocks: PlanBlock[];
  status: PlanStatus;
  note: string;
}

function draftFrom(plan: PracticePlan): Draft {
  return {
    title: plan.title,
    practiceDate: plan.practice_date ?? '',
    durationMin: plan.duration_min,
    focus: plan.focus,
    blocks: plan.blocks,
    status: plan.status === 'final' ? 'final' : 'draft',
    note: plan.note ?? '',
  };
}

/** End of the day a week after practice, or a week from now. */
function followupDue(practiceDate: string): string {
  const base = practiceDate ? new Date(`${practiceDate}T23:59:00`) : new Date();
  base.setDate(base.getDate() + 7);
  base.setHours(23, 59, 0, 0);
  return base.toISOString();
}

/**
 * Practice plan editor (coaches): change the blocks and their minutes,
 * reorder them, add drills from the library, print it, and send players a
 * follow-up quiz on the same situations.
 */
export const PracticePlanPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<PracticePlan | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [adding, setAdding] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [followup, setFollowup] = useState<TeamAssignment | null>(null);
  const [followupIds, setFollowupIds] = useState<string[] | null>(null);
  const [sendingQuiz, setSendingQuiz] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const res = await getPracticePlan(id);
    setPlan(res.plan);
    setDraft(res.plan ? draftFrom(res.plan) : null);
    setDirty(false);
    setError(res.error);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // The follow-up quiz's progress, if there is one.
  useEffect(() => {
    if (!plan?.followup_assignment_id) {
      setFollowup(null);
      return;
    }
    void getTeamAssignments(plan.team_id).then((res) =>
      setFollowup(res.assignments.find((a) => a.id === plan.followup_assignment_id) ?? null)
    );
  }, [plan?.team_id, plan?.followup_assignment_id]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const update = (patch: Partial<Draft>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setDirty(true);
  };

  const setBlocks = (fn: (blocks: PlanBlock[]) => PlanBlock[]) => {
    setDraft((d) => (d ? { ...d, blocks: fn(d.blocks) } : d));
    setDirty(true);
  };

  const moveBlock = (index: number, direction: -1 | 1) =>
    setBlocks((blocks) => {
      const next = [...blocks];
      const target = index + direction;
      const a = next[index];
      const b = next[target];
      if (!a || !b) return blocks;
      next[index] = b;
      next[target] = a;
      return next;
    });

  const save = async (patch: Partial<Draft> = {}, followupAssignmentId?: string) => {
    if (!plan || !draft) return false;
    const next = { ...draft, ...patch };
    if (!next.title.trim()) {
      setError('Give the plan a name.');
      return false;
    }
    setSaving(true);
    setError(null);
    const res = await savePracticePlan({
      id: plan.id,
      teamId: plan.team_id,
      title: next.title.trim(),
      practiceDate: next.practiceDate || null,
      durationMin: next.durationMin,
      focus: next.focus,
      blocks: next.blocks,
      source: plan.source === 'suggested' ? 'suggested' : 'custom',
      status: next.status,
      note: next.note.trim() || null,
      followupAssignmentId: followupAssignmentId ?? plan.followup_assignment_id,
    });
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return false;
    }
    setDraft(next);
    setPlan({
      ...plan,
      title: next.title.trim(),
      practice_date: next.practiceDate,
      duration_min: next.durationMin,
      focus: next.focus,
      blocks: next.blocks,
      status: next.status,
      note: next.note,
      followup_assignment_id: followupAssignmentId ?? plan.followup_assignment_id,
    });
    setDirty(false);
    setSavedAt(new Date());
    return true;
  };

  /** Works out the follow-up quiz's scenarios and asks the coach to confirm. */
  const prepareFollowup = async () => {
    if (!plan || !draft) return;
    if (draft.focus.length === 0) {
      setError('Pick at least one situation in "Works on" first.');
      return;
    }
    const inputs = await getPlanInputs(plan.team_id, 28);
    setFollowupIds(followupScenarios(draft.focus, computeNeeds(inputs.rows)));
  };

  const sendFollowup = async () => {
    if (!plan || !draft || !followupIds?.length) return;
    setSendingQuiz(true);
    const res = await createAssignment({
      teamId: plan.team_id,
      title: `Follow-up: ${draft.title.trim()}`.slice(0, 80),
      mode: 'quiz',
      scenarioIds: followupIds,
      dueAt: followupDue(draft.practiceDate),
      note: `Checks how the team does on ${draft.focus.map((c) => situationLabel(c)).join(', ')} after practice.`,
    });
    if (res.error || !res.id) {
      setSendingQuiz(false);
      setFollowupIds(null);
      setError(res.error ?? 'Could not create the quiz.');
      return;
    }
    await save({}, res.id);
    setSendingQuiz(false);
    setFollowupIds(null);
  };

  const starts = useMemo(() => blockStarts(draft?.blocks ?? []), [draft?.blocks]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!plan || !draft) {
    return (
      <Box sx={{ maxWidth: 'md', mx: 'auto' }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error ?? 'That practice plan was not found.'}
        </Alert>
        <Button component={RouterLink} to="/coach/plans" startIcon={<ArrowLeft size={16} />}>
          Back to practice plans
        </Button>
      </Box>
    );
  }

  const planned = draft.durationMin;
  const used = totalMinutes(draft.blocks);
  const over = used > planned;

  return (
    <>
      <Box className="no-print" sx={{ maxWidth: 'md', mx: 'auto' }}>
        <Button
          onClick={() => (dirty ? setLeaving(true) : void navigate('/coach/plans'))}
          startIcon={<ArrowLeft size={16} />}
          sx={{ mb: 1, ml: -1 }}
        >
          Practice plans
        </Button>

        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 2 }}>
          <Typography variant="body2" color="textSecondary" sx={{ flex: 1, minWidth: 160 }}>
            {plan.team_name}
            {plan.source === 'suggested' ? ' · suggested plan' : ''}
            {dirty ? ' · unsaved changes' : savedAt ? ' · saved' : ''}
          </Typography>
          <Button variant="outlined" startIcon={<Printer size={16} />} onClick={() => window.print()}>
            Print
          </Button>
          <Button
            variant="contained"
            startIcon={<Save size={16} />}
            onClick={() => void save()}
            disabled={!dirty || saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </Stack>

        {error && (
          <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Card sx={{ mb: 2 }}>
          <CardContent>
            <TextField
              label="Plan name"
              value={draft.title}
              onChange={(e) => update({ title: e.target.value.slice(0, 80) })}
              fullWidth
              sx={{ mb: 2 }}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} sx={{ mb: 2 }}>
              <TextField
                label="Practice date"
                type="date"
                value={draft.practiceDate}
                onChange={(e) => update({ practiceDate: e.target.value })}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
              <TextField
                label="Length (minutes)"
                type="number"
                value={draft.durationMin}
                onChange={(e) => {
                  const n = Math.round(Number(e.target.value));
                  update({ durationMin: Number.isFinite(n) ? Math.min(240, Math.max(15, n)) : 90 });
                }}
                inputProps={{ min: 15, max: 240, step: 5 }}
                fullWidth
              />
              <ToggleButtonGroup
                exclusive
                value={draft.status}
                onChange={(_, v: PlanStatus | null) => v && update({ status: v })}
                aria-label="Plan status"
                sx={{ flexShrink: 0, alignSelf: { sm: 'center' } }}
              >
                <ToggleButton value="draft">Draft</ToggleButton>
                <ToggleButton value="final">Ready</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
            <Autocomplete
              multiple
              options={CategoryEnum.options as readonly string[]}
              value={draft.focus}
              onChange={(_, value) => update({ focus: value.slice(0, 10) })}
              getOptionLabel={situationLabel}
              renderTags={(value, getTagProps) =>
                value.map((c, index) => {
                  const { key, ...props } = getTagProps({ index });
                  return <Chip key={key} size="small" label={situationLabel(c)} {...props} />;
                })
              }
              renderInput={(params) => <TextField {...params} label="Works on" placeholder="Add a situation" />}
            />
          </CardContent>
        </Card>

        <Box sx={{ mb: 2 }}>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
            <Typography variant="body2" color={over ? 'error' : 'textSecondary'}>
              {used} of {planned} minutes planned
              {over ? ` (${used - planned} over)` : used < planned ? ` (${planned - used} free)` : ''}
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={Math.min(100, planned > 0 ? (used / planned) * 100 : 0)}
            color={over ? 'error' : used === planned ? 'success' : 'primary'}
            sx={{ height: 6, borderRadius: 3 }}
            aria-label="Minutes planned"
          />
        </Box>

        <Stack spacing={1.5} sx={{ mb: 2 }}>
          {draft.blocks.length === 0 && (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="body2" color="textSecondary">
                  No blocks yet. Add drills from the library, or your own blocks like batting practice.
                </Typography>
              </CardContent>
            </Card>
          )}
          {draft.blocks.map((block, i) => (
            <PlanBlockCard
              key={block.id}
              block={block}
              start={starts[i] ?? 0}
              isFirst={i === 0}
              isLast={i === draft.blocks.length - 1}
              onChange={(b) => setBlocks((blocks) => blocks.map((x) => (x.id === b.id ? b : x)))}
              onMove={(dir) => moveBlock(i, dir)}
              onRemove={() => setBlocks((blocks) => blocks.filter((x) => x.id !== block.id))}
            />
          ))}
          <Button
            variant="outlined"
            startIcon={<Plus size={16} />}
            onClick={() => setAdding(true)}
            disabled={draft.blocks.length >= 40}
            sx={{ alignSelf: 'flex-start' }}
          >
            Add a drill or block
          </Button>
        </Stack>

        <Card sx={{ mb: 2 }}>
          <CardContent>
            <TextField
              label="Notes"
              value={draft.note}
              onChange={(e) => update({ note: e.target.value.slice(0, 2000) })}
              placeholder="Anything assistants should know"
              multiline
              minRows={2}
              fullWidth
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
              <ClipboardCheck size={20} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Did practice work?
              </Typography>
            </Stack>
            {plan.followup_assignment_id ? (
              <>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
                  {followup
                    ? `"${followup.title}" was sent to players${dueLabel(followup.due_at) ? ` (${dueLabel(followup.due_at)?.toLowerCase()})` : ''}. ${followup.players_finished} of ${followup.players} players have finished it.`
                    : 'A follow-up quiz was sent to players.'}
                </Typography>
                <Button component={RouterLink} to="/assignments" variant="outlined" size="small">
                  See quiz results
                </Button>
              </>
            ) : (
              <>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
                  Send players a short quiz on the same situations, due a week after practice. Compare
                  the scores with what this plan was built from.
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<Send size={16} />}
                  onClick={() => void prepareFollowup()}
                  disabled={sendingQuiz}
                >
                  Create follow-up quiz
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </Box>

      <PrintablePlan
        teamName={plan.team_name}
        title={draft.title}
        practiceDate={draft.practiceDate || null}
        durationMin={draft.durationMin}
        focus={draft.focus}
        blocks={draft.blocks}
        note={draft.note}
      />

      <AddBlockDialog
        open={adding}
        onClose={() => setAdding(false)}
        focus={draft.focus}
        onAdd={(block) => {
          setBlocks((blocks) => [...blocks, block]);
          setAdding(false);
        }}
      />

      <Dialog open={!!followupIds} onClose={() => !sendingQuiz && setFollowupIds(null)} fullWidth maxWidth="sm">
        <DialogTitle>Send a follow-up quiz?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1.5 }}>
            Players on {plan.team_name} will see this timed quiz on their Assignments page, due{' '}
            {new Date(followupDue(draft.practiceDate)).toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
            . {followupIds?.length ?? 0} scenarios, the ones players missed first:
          </DialogContentText>
          <Box component="ol" sx={{ m: 0, pl: 3, listStyle: 'decimal' }}>
            {(followupIds ?? []).map((sid) => (
              <Typography key={sid} component="li" variant="body2">
                {scenarioTitle.get(sid) ?? sid}
              </Typography>
            ))}
          </Box>
          {followupIds?.length === 0 && (
            <Typography variant="body2" color="error">
              No scenarios cover these situations yet.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFollowupIds(null)} disabled={sendingQuiz}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => void sendFollowup()}
            disabled={sendingQuiz || !followupIds?.length}
          >
            {sendingQuiz ? 'Sending…' : 'Send quiz'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={leaving} onClose={() => setLeaving(false)}>
        <DialogTitle>Leave without saving?</DialogTitle>
        <DialogContent>
          <DialogContentText>Your changes to this plan will be lost.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLeaving(false)}>Keep editing</Button>
          <Button
            onClick={() => {
              setDirty(false);
              void navigate('/coach/plans');
            }}
            color="error"
          >
            Leave
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              void save().then((ok) => ok && navigate('/coach/plans'));
            }}
          >
            Save and leave
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PracticePlanPage;

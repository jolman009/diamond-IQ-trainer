import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Sparkles, X } from 'lucide-react';
import { CategoryEnum, LevelEnum, type Level, type Sport } from '@/types/scenario';
import { pickFocus, suggestPracticePlan, type ScenarioNeedRow, type SituationNeed } from '@/utils/practicePlanEngine';
import { situationLabel } from '@/utils/teamInsights';
import { savePracticePlan, toDateInput } from '@/services/practicePlanService';

const LENGTHS = [60, 90, 120] as const;

const LEVEL_LABEL: Record<Level, string> = {
  '8u': '8U',
  '10u': '10U',
  '12u': '12U',
  'high-school': 'High school',
  college: 'College',
};

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (planId: string) => void;
  teamId: string;
  rows: ScenarioNeedRow[];
  needs: SituationNeed[];
  days: number;
  /** Players on the team, to skip drills that need more people. */
  playerCount: number;
}

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toDateInput(d);
}

/**
 * Asks for the practice length and date, shows which situations the plan will
 * work on (the coach can change them), then builds and saves the plan.
 */
export const SuggestPlanDialog: React.FC<Props> = ({
  open,
  onClose,
  onCreated,
  teamId,
  rows,
  needs,
  days,
  playerCount,
}) => {
  const [date, setDate] = useState(tomorrow);
  const [length, setLength] = useState<number>(90);
  const [level, setLevel] = useState<Level | 'any'>('any');
  const [sport, setSport] = useState<Sport | 'any'>('any');
  const [focus, setFocus] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const autoFocus = useMemo(() => pickFocus(needs, length < 60 ? 2 : 3), [needs, length]);

  // Start from the app's pick each time the dialog opens.
  useEffect(() => {
    if (open) {
      setFocus(autoFocus);
      setError(null);
    }
    // Only when opening; later the coach's choice wins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const needByCategory = useMemo(() => new Map(needs.map((n) => [n.category, n])), [needs]);
  // Situations with data first (worst first), then the rest in the usual order.
  const categories = useMemo(() => {
    const withData = needs.filter((n) => n.enoughData).map((n) => n.category);
    return [...withData, ...CategoryEnum.options.filter((c) => !withData.includes(c))];
  }, [needs]);

  const toggle = (category: string) =>
    setFocus((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : prev.length >= 4 ? prev : [...prev, category]
    );

  const create = async () => {
    if (length < 15 || length > 240) {
      setError('Practice length must be between 15 and 240 minutes.');
      return;
    }
    setSaving(true);
    setError(null);
    const plan = suggestPracticePlan(rows, {
      durationMin: length,
      focus,
      level: level === 'any' ? null : level,
      sport: sport === 'any' ? null : sport,
      playerCount: playerCount > 0 ? playerCount : null,
    });
    const note = plan.basedOnData
      ? `Suggested from ${plan.answersUsed} answers in the last ${days} days.`
      : 'Not enough answers yet, so this plan uses common situations. Suggestions get more specific as players answer more scenarios.';
    const { id, error: err } = await savePracticePlan({
      teamId,
      title: plan.title,
      practiceDate: date || null,
      durationMin: plan.durationMin,
      focus: plan.focus,
      blocks: plan.blocks,
      source: 'suggested',
      status: 'draft',
      note,
    });
    setSaving(false);
    if (err || !id) {
      setError(err ?? 'Could not save the plan.');
      return;
    }
    onCreated(id);
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" scroll="paper">
      <DialogTitle sx={{ pr: 6 }}>
        Suggest a practice plan
        <IconButton onClick={onClose} aria-label="Close" sx={{ position: 'absolute', right: 12, top: 12 }}>
          <X size={18} />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Practice date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              label="Length (minutes)"
              type="number"
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              inputProps={{ min: 15, max: 240, step: 5 }}
              fullWidth
            />
          </Stack>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={LENGTHS.includes(length as (typeof LENGTHS)[number]) ? length : null}
            onChange={(_, v: number | null) => v && setLength(v)}
            aria-label="Common practice lengths"
          >
            {LENGTHS.map((l) => (
              <ToggleButton key={l} value={l}>
                {l} min
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Box>
            <Typography variant="subtitle2">Work on</Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
              {autoFocus.length > 0
                ? 'Picked from your players\' answers. Tap to change (up to 4).'
                : 'Not enough answers yet to pick for you. Choose up to 4, or leave empty for common situations.'}
            </Typography>
            <Stack direction="row" gap={0.75} flexWrap="wrap">
              {categories.map((c) => {
                const need = needByCategory.get(c);
                const selected = focus.includes(c);
                return (
                  <Chip
                    key={c}
                    label={
                      need?.enoughData
                        ? `${situationLabel(c)} · ${Math.round(need.needScore * 100)}% missed`
                        : situationLabel(c)
                    }
                    color={selected ? 'primary' : 'default'}
                    variant={selected ? 'filled' : 'outlined'}
                    onClick={() => toggle(c)}
                    aria-pressed={selected}
                  />
                );
              })}
            </Stack>
          </Box>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              select
              label="Level (for drill choice)"
              value={level}
              onChange={(e) => setLevel(e.target.value as Level | 'any')}
              fullWidth
            >
              <MenuItem value="any">Any level</MenuItem>
              {LevelEnum.options.map((l) => (
                <MenuItem key={l} value={l}>
                  {LEVEL_LABEL[l]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Sport (for review scenarios)"
              value={sport}
              onChange={(e) => setSport(e.target.value as Sport | 'any')}
              fullWidth
            >
              <MenuItem value="any">Baseball and softball</MenuItem>
              <MenuItem value="baseball">Baseball</MenuItem>
              <MenuItem value="softball">Softball</MenuItem>
            </TextField>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={<Sparkles size={16} />}
          onClick={() => void create()}
          disabled={saving}
        >
          {saving ? 'Building…' : 'Build the plan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

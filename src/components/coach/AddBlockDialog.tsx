import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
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
import { Plus, X } from 'lucide-react';
import { PHASE_LABEL, PRACTICE_DRILLS, type DrillPhase, type PracticeDrill } from '@/data/practiceDrills';
import { CategoryEnum } from '@/types/scenario';
import { newBlockId, type PlanBlock } from '@/types/practicePlan';
import { situationLabel } from '@/utils/teamInsights';

interface Props {
  open: boolean;
  onClose: () => void;
  onAdd: (block: PlanBlock) => void;
  /** The plan's focus situations, listed first in the filter. */
  focus: string[];
}

const QUICK_BLOCKS = [
  { title: 'Water break', minutes: 5 },
  { title: 'Team talk', minutes: 5 },
  { title: 'Batting practice', minutes: 30 },
  { title: 'Base running', minutes: 15 },
];

function blockFromDrill(drill: PracticeDrill, focus: string[]): PlanBlock {
  const category = drill.categories.find((c) => focus.includes(c));
  return {
    id: newBlockId(),
    kind: drill.phase,
    title: drill.name,
    minutes: drill.minutes,
    drillId: drill.id,
    ...(drill.phase === 'focus' && category ? { category } : {}),
  };
}

/** Pick a drill from the library, or add a plain block (water break, BP...). */
export const AddBlockDialog: React.FC<Props> = ({ open, onClose, onAdd, focus }) => {
  const [category, setCategory] = useState<string>('all');
  const [phase, setPhase] = useState<DrillPhase | 'all'>('all');
  const [search, setSearch] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customMinutes, setCustomMinutes] = useState(10);

  const categories = useMemo(
    () => [...focus, ...CategoryEnum.options.filter((c) => !focus.includes(c))],
    [focus]
  );

  const drills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRACTICE_DRILLS.filter(
      (d) =>
        (phase === 'all' || d.phase === phase) &&
        (category === 'all' || d.categories.includes(category as PracticeDrill['categories'][number])) &&
        (q === '' || `${d.name} ${d.summary}`.toLowerCase().includes(q))
    );
  }, [category, phase, search]);

  const addCustom = (title: string, minutes: number) => {
    const name = title.trim().slice(0, 80);
    if (!name) return;
    onAdd({ id: newBlockId(), kind: 'custom', title: name, minutes: Math.min(240, Math.max(0, Math.round(minutes))) });
    setCustomTitle('');
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle sx={{ pr: 6 }}>
        Add to the plan
        <IconButton onClick={onClose} aria-label="Close" sx={{ position: 'absolute', right: 12, top: 12 }}>
          <X size={18} />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Something else
        </Typography>
        <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mb: 1.5 }}>
          {QUICK_BLOCKS.map((b) => (
            <Chip
              key={b.title}
              icon={<Plus size={14} />}
              label={`${b.title} (${b.minutes} min)`}
              onClick={() => addCustom(b.title, b.minutes)}
            />
          ))}
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} sx={{ mb: 3 }}>
          <TextField
            size="small"
            label="Your own block"
            placeholder="Pitchers' bullpen"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addCustom(customTitle, customMinutes);
            }}
            fullWidth
          />
          <TextField
            size="small"
            label="Minutes"
            type="number"
            value={customMinutes}
            onChange={(e) => setCustomMinutes(Number(e.target.value))}
            inputProps={{ min: 0, max: 240, step: 5 }}
            sx={{ width: { sm: 120 } }}
          />
          <Button variant="outlined" onClick={() => addCustom(customTitle, customMinutes)} disabled={!customTitle.trim()}>
            Add
          </Button>
        </Stack>

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Drill library
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} sx={{ mb: 2 }}>
          <TextField
            select
            size="small"
            label="Situation"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="all">All situations</MenuItem>
            {categories.map((c) => (
              <MenuItem key={c} value={c}>
                {situationLabel(c)}
                {focus.includes(c) ? ' (this plan)' : ''}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            label="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            fullWidth
          />
        </Stack>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={phase}
          onChange={(_, v: DrillPhase | 'all' | null) => v && setPhase(v)}
          sx={{ mb: 2 }}
          aria-label="Kind of drill"
        >
          <ToggleButton value="all">All</ToggleButton>
          <ToggleButton value="warmup">Warm-up</ToggleButton>
          <ToggleButton value="focus">Focus</ToggleButton>
          <ToggleButton value="live">Live</ToggleButton>
        </ToggleButtonGroup>

        <Stack spacing={1.25}>
          {drills.length === 0 && (
            <Typography variant="body2" color="textSecondary">
              No drills match. Try another situation.
            </Typography>
          )}
          {drills.map((drill) => (
            <Card key={drill.id} variant="outlined">
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Stack direction="row" gap={1.5} alignItems="flex-start">
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2">
                      {drill.name}{' '}
                      <Typography component="span" variant="body2" color="textSecondary">
                        · {PHASE_LABEL[drill.phase]} · {drill.minutes} min · {drill.minPlayers}+ players
                      </Typography>
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 0.75 }}>
                      {drill.summary}
                    </Typography>
                    <Stack direction="row" gap={0.5} flexWrap="wrap">
                      {drill.categories.slice(0, 5).map((c) => (
                        <Chip
                          key={c}
                          size="small"
                          variant={focus.includes(c) ? 'filled' : 'outlined'}
                          color={focus.includes(c) ? 'primary' : 'default'}
                          label={situationLabel(c)}
                        />
                      ))}
                      {drill.categories.length > 5 && (
                        <Chip size="small" variant="outlined" label={`+${drill.categories.length - 5} more`} />
                      )}
                    </Stack>
                  </Box>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Plus size={14} />}
                    onClick={() => onAdd(blockFromDrill(drill, focus))}
                  >
                    Add
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};

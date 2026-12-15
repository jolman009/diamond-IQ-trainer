import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Collapse,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from 'lucide-react';
import { getDrill } from '@/data/practiceDrills';
import { STARTER_DATASET } from '@/data/starterDataset';
import { PLAN_BLOCK_LABEL, type PlanBlock, type PlanBlockKind } from '@/types/practicePlan';
import { clockLabel } from '@/utils/practicePlanEngine';
import { situationLabel } from '@/utils/teamInsights';

const scenarioById = new Map(STARTER_DATASET.scenarios.map((s) => [s.id, s]));

const KIND_COLOR: Record<PlanBlockKind, 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'info'> = {
  warmup: 'info',
  focus: 'primary',
  live: 'success',
  review: 'warning',
  custom: 'default',
};

interface Props {
  block: PlanBlock;
  start: number;
  isFirst: boolean;
  isLast: boolean;
  onChange: (block: PlanBlock) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

/** One block of a practice plan in the editor. */
export const PlanBlockCard: React.FC<Props> = ({ block, start, isFirst, isLast, onChange, onMove, onRemove }) => {
  const [open, setOpen] = useState(false);
  const drill = getDrill(block.drillId);
  const scenarios = (block.scenarioIds ?? []).map((id) => scenarioById.get(id)).filter((s) => !!s);
  const hasDetails = !!drill || scenarios.length > 0;

  return (
    <Card variant="outlined">
      <CardContent sx={{ pb: '12px !important' }}>
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 1 }}>
          <Chip
            size="small"
            label={`${clockLabel(start)}–${clockLabel(start + block.minutes)}`}
            sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}
          />
          <Chip size="small" color={KIND_COLOR[block.kind]} variant="outlined" label={PLAN_BLOCK_LABEL[block.kind]} />
          {block.category && <Chip size="small" variant="outlined" label={situationLabel(block.category)} />}
          <Box sx={{ flex: 1 }} />
          <Tooltip title="Move up">
            <span>
              <IconButton size="small" onClick={() => onMove(-1)} disabled={isFirst} aria-label="Move block up">
                <ArrowUp size={16} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Move down">
            <span>
              <IconButton size="small" onClick={() => onMove(1)} disabled={isLast} aria-label="Move block down">
                <ArrowDown size={16} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Remove block">
            <IconButton size="small" onClick={onRemove} aria-label="Remove block">
              <Trash2 size={16} />
            </IconButton>
          </Tooltip>
        </Stack>

        <Stack direction="row" gap={1.5} alignItems="flex-start">
          <TextField
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value.slice(0, 80) })}
            variant="standard"
            fullWidth
            inputProps={{ 'aria-label': 'Block name', style: { fontWeight: 600 } }}
          />
          <TextField
            value={block.minutes}
            onChange={(e) => {
              const n = Math.round(Number(e.target.value));
              onChange({ ...block, minutes: Number.isFinite(n) ? Math.min(240, Math.max(0, n)) : 0 });
            }}
            type="number"
            variant="standard"
            inputProps={{ min: 0, max: 240, step: 5, 'aria-label': 'Minutes' }}
            InputProps={{ endAdornment: <Typography variant="body2" color="textSecondary">min</Typography> }}
            sx={{ width: 88, flexShrink: 0 }}
          />
        </Stack>

        {drill && (
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            {drill.summary}
          </Typography>
        )}

        {block.kind === 'review' && scenarios.length > 0 && (
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            {scenarios.length} scenario{scenarios.length === 1 ? '' : 's'} to talk through.
          </Typography>
        )}

        <TextField
          value={block.notes ?? ''}
          onChange={(e) => {
            const notes = e.target.value.slice(0, 1000);
            const next = { ...block };
            if (notes) next.notes = notes;
            else delete next.notes;
            onChange(next);
          }}
          placeholder="Notes for coaches"
          multiline
          minRows={1}
          maxRows={6}
          fullWidth
          size="small"
          sx={{ mt: 1.5 }}
          inputProps={{ 'aria-label': 'Notes for coaches' }}
        />

        {hasDetails && (
          <>
            <Button
              size="small"
              onClick={() => setOpen((o) => !o)}
              endIcon={
                <ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
              }
              sx={{ mt: 1 }}
              aria-expanded={open}
            >
              {drill ? 'Setup and coaching points' : 'Scenarios and answers'}
            </Button>
            <Collapse in={open} unmountOnExit>
              <Box sx={{ mt: 1, pl: 1, borderLeft: 2, borderColor: 'divider' }}>
                {drill && (
                  <Stack spacing={1}>
                    <Typography variant="body2">{drill.setup}</Typography>
                    <Box component="ul" sx={{ m: 0, pl: 2.5, listStyle: 'disc' }}>
                      {drill.coachingPoints.map((point) => (
                        <Typography key={point} component="li" variant="body2">
                          {point}
                        </Typography>
                      ))}
                    </Box>
                    <Typography variant="caption" color="textSecondary">
                      Equipment: {drill.equipment.join(', ')} · At least {drill.minPlayers} players
                    </Typography>
                  </Stack>
                )}
                {scenarios.length > 0 && (
                  <Stack spacing={1.5}>
                    {scenarios.map((s) => (
                      <Box key={s.id}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {s.title}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {s.question}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Best play:</strong> {s.best.label}. {s.best.coaching_cue}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>
            </Collapse>
          </>
        )}
      </CardContent>
    </Card>
  );
};

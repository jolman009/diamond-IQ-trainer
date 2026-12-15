import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Target } from 'lucide-react';
import {
  POSITION_GROUP_LABEL,
  WORTH_WORKING_ON,
  type SituationNeed,
} from '@/utils/practicePlanEngine';
import { situationLabel } from '@/utils/teamInsights';

export const NEED_PERIODS = [14, 28, 56] as const;

interface Props {
  needs: SituationNeed[];
  days: number;
  onDaysChange: (days: number) => void;
  loading: boolean;
}

function needColor(score: number): 'error' | 'warning' | 'success' {
  if (score >= 0.4) return 'error';
  if (score >= WORTH_WORKING_ON) return 'warning';
  return 'success';
}

/**
 * What the team should work on: every situation players answered, worst
 * first, with the share of answers that missed the best play (newer answers
 * count more). This is what a suggested practice plan is built from.
 */
export const TeamNeedsCard: React.FC<Props> = ({ needs, days, onDaysChange, loading }) => {
  const judged = needs.filter((n) => n.enoughData);
  const thin = needs.filter((n) => !n.enoughData);

  return (
    <Card>
      <CardContent>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          gap={1.5}
          sx={{ mb: 2 }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Target size={20} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                What to work on
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Share of players' answers that missed the best play. Recent answers count more.
              </Typography>
            </Box>
          </Stack>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={days}
            onChange={(_, v: number | null) => v && onDaysChange(v)}
            aria-label="Answers from the last"
          >
            {NEED_PERIODS.map((d) => (
              <ToggleButton key={d} value={d}>
                {d === 56 ? '8 weeks' : `${d / 7} weeks`}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={28} />
          </Box>
        ) : needs.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No answers from your players in this period yet. Suggested plans will use common
            situations until players answer more scenarios (assign a quiz to get data fast).
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {judged.map((need) => {
              const pct = Math.round(need.needScore * 100);
              return (
                <Box key={need.category}>
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline" gap={1}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {situationLabel(need.category)}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: 'nowrap' }}>
                      {pct}% missed · {need.answers} answers
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={Math.max(2, pct)}
                    color={needColor(need.needScore)}
                    sx={{ height: 8, borderRadius: 4, my: 0.5 }}
                    aria-label={`${situationLabel(need.category)}: ${pct}% missed`}
                  />
                  {(need.weakestGroup || need.timeouts > 0) && (
                    <Typography variant="caption" color="textSecondary">
                      {[
                        need.weakestGroup && `${POSITION_GROUP_LABEL[need.weakestGroup.group]} miss it most.`,
                        need.timeouts > 0 && `${need.timeouts} ran out of time.`,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    </Typography>
                  )}
                </Box>
              );
            })}
            {thin.length > 0 && (
              <Box>
                <Typography variant="caption" color="textSecondary" component="div" sx={{ mb: 0.5 }}>
                  Not enough answers yet to judge:
                </Typography>
                <Stack direction="row" gap={0.75} flexWrap="wrap">
                  {thin.map((n) => (
                    <Chip key={n.category} size="small" variant="outlined" label={`${situationLabel(n.category)} (${n.answers})`} />
                  ))}
                </Stack>
              </Box>
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};

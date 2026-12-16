import React, { useCallback, useEffect, useState } from 'react';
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
  TextField,
  Typography,
} from '@mui/material';
import { ClipboardCheck, Heart, Target, UserPlus } from 'lucide-react';
import {
  getChildAssignments,
  getChildCategoryStats,
  getMyChildren,
  linkChild,
  removeParentLink,
  type ChildAssignment,
  type ChildCategoryStat,
  type ChildSummary,
} from '@/services/parentService';
import { dueLabel } from '@/services/assignmentService';
import { situationLabel } from '@/utils/teamInsights';
import { isSupabaseConfigured } from '@/lib/supabase';

const pct = (n: number, d: number) => (d > 0 ? `${Math.round((n / d) * 100)}%` : '—');

function lastActive(at: string | null): string {
  if (!at) return 'Not yet';
  const days = Math.floor((Date.now() - new Date(at).getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

/**
 * Parent page: read-only view of the players a parent follows.
 * Players give their parent a code from their Progress page.
 */
export const ParentPage: React.FC = () => {
  const [children, setChildren] = useState<ChildSummary[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await getMyChildren();
    setChildren(res.children);
    setError(res.error);
    setSelected((cur) =>
      cur && res.children.some((c) => c.child_id === cur)
        ? cur
        : (res.children[0]?.child_id ?? null)
    );
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured) void load();
  }, [load]);

  const child = children?.find((c) => c.child_id === selected) ?? null;

  return (
    <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <Heart size={24} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          My players
        </Typography>
      </Stack>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        See how your player is doing and what their coach has assigned. You can look, but not answer
        for them.
      </Typography>

      {!isSupabaseConfigured && (
        <Alert severity="info">The parent view needs an online account.</Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {isSupabaseConfigured && !children && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {children && children.length === 0 && (
        <Card>
          <CardContent sx={{ py: 4 }}>
            <Typography variant="h6" gutterBottom>
              Follow your first player
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Ask your player to open <b>Progress</b> in their Diamond IQ account and tap{' '}
              <b>Make a parent code</b>. Then type the code here.
            </Typography>
            <LinkChildForm
              onLinked={(id) => {
                setSelected(id);
                void load();
              }}
            />
          </CardContent>
        </Card>
      )}

      {children && children.length > 0 && (
        <Stack spacing={3}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
            {children.map((c) => (
              <Chip
                key={c.child_id}
                label={c.display_name || 'Player'}
                color={c.child_id === selected ? 'primary' : 'default'}
                variant={c.child_id === selected ? 'filled' : 'outlined'}
                onClick={() => setSelected(c.child_id)}
              />
            ))}
            <AddAnotherPlayer
              onLinked={(id) => {
                setSelected(id);
                void load();
              }}
            />
          </Stack>

          {child && (
            <ChildOverview key={child.child_id} child={child} onRemoved={() => void load()} />
          )}
        </Stack>
      )}
    </Box>
  );
};

const LinkChildForm: React.FC<{ onLinked: (childId: string) => void }> = ({ onLinked }) => {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await linkChild(code);
    setBusy(false);
    setError(res.error);
    if (res.child) {
      setCode('');
      onLinked(res.child.child_id);
    }
  };

  return (
    <Box component="form" onSubmit={(e) => void submit(e)}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ sm: 'flex-start' }}
      >
        <TextField
          label="Parent code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          size="small"
          inputProps={{
            maxLength: 12,
            autoCapitalize: 'characters',
            style: { fontFamily: 'monospace', letterSpacing: 2 },
          }}
        />
        <Button type="submit" variant="contained" disabled={busy || code.trim().length < 6}>
          Follow player
        </Button>
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}
    </Box>
  );
};

const AddAnotherPlayer: React.FC<{ onLinked: (childId: string) => void }> = ({ onLinked }) => {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button size="small" startIcon={<UserPlus size={16} />} onClick={() => setOpen(true)}>
        Add a player
      </Button>
    );
  }
  return (
    <Box sx={{ width: '100%', mt: 1 }}>
      <LinkChildForm
        onLinked={(id) => {
          setOpen(false);
          onLinked(id);
        }}
      />
    </Box>
  );
};

const ChildOverview: React.FC<{ child: ChildSummary; onRemoved: () => void }> = ({
  child,
  onRemoved,
}) => {
  const [stats, setStats] = useState<ChildCategoryStat[] | null>(null);
  const [assignments, setAssignments] = useState<ChildAssignment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([
      getChildCategoryStats(child.child_id),
      getChildAssignments(child.child_id),
    ]).then(([s, a]) => {
      setStats(s.stats);
      setAssignments(a.assignments);
      setError(s.error ?? a.error);
    });
  }, [child.child_id]);

  const name = child.display_name || 'Your player';
  const total = stats?.reduce((n, s) => n + s.answers, 0) ?? 0;
  const best = stats?.reduce((n, s) => n + s.best, 0) ?? 0;
  // Situations with enough answers to say something, weakest first.
  const rated = (stats ?? [])
    .filter((s) => s.answers >= 3)
    .map((s) => ({ ...s, rate: s.best / s.answers }))
    .sort((a, b) => a.rate - b.rate);
  const needsWork = rated.filter((s) => s.rate < 0.6).slice(0, 3);
  const strong = [...rated]
    .reverse()
    .filter((s) => s.rate >= 0.75)
    .slice(0, 3);

  const stopFollowing = async () => {
    if (!window.confirm(`Stop following ${name}? They can give you a new code later.`)) return;
    const res = await removeParentLink(child.child_id);
    if (res.error) setError(res.error);
    else onRemoved();
  };

  const tiles = [
    { label: 'ANSWERS THIS WEEK', value: String(child.answers_7d) },
    { label: 'BEST PLAY THIS WEEK', value: pct(child.best_7d, child.answers_7d) },
    { label: 'LAST PRACTICED', value: lastActive(child.last_answered_at) },
    { label: 'BEST PLAY, 30 DAYS', value: pct(best, total), sub: `${total} answers` },
  ];

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}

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

      <Card>
        <CardContent>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <ClipboardCheck size={20} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Team assignments
            </Typography>
          </Stack>
          {!assignments ? (
            <CircularProgress size={24} />
          ) : assignments.length === 0 ? (
            <Typography variant="body2" color="textSecondary">
              {name} has no assignments from a coach right now.
            </Typography>
          ) : (
            <Stack spacing={2}>
              {assignments.map((a) => {
                const done = a.answered_ids.length >= a.scenario_ids.length;
                const due = dueLabel(a.due_at);
                const late = due === 'Overdue' && !done;
                return (
                  <Box key={a.id}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      gap={1}
                      flexWrap="wrap"
                    >
                      <Typography variant="subtitle2">
                        {a.title}{' '}
                        <Typography component="span" variant="caption" color="textSecondary">
                          · {a.team_name} · {a.mode === 'quiz' ? 'Quiz' : 'Practice'}
                        </Typography>
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        {done ? (
                          <Chip
                            size="small"
                            color="success"
                            label={`Done · ${pct(a.best, a.scenario_ids.length)} best`}
                          />
                        ) : (
                          due && (
                            <Chip
                              size="small"
                              color={late ? 'error' : 'warning'}
                              variant="outlined"
                              label={due}
                            />
                          )
                        )}
                      </Stack>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(
                        100,
                        (a.answered_ids.length / Math.max(1, a.scenario_ids.length)) * 100
                      )}
                      sx={{ mt: 1, height: 6, borderRadius: 3 }}
                    />
                    <Typography variant="caption" color="textSecondary">
                      {a.answered_ids.length} of {a.scenario_ids.length} answered
                    </Typography>
                  </Box>
                );
              })}
            </Stack>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <Target size={20} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Game situations (last 30 days)
            </Typography>
          </Stack>
          {!stats ? (
            <CircularProgress size={24} />
          ) : stats.length === 0 ? (
            <Typography variant="body2" color="textSecondary">
              No answers yet. Once {name} practices, you'll see which situations they know and which
              need work.
            </Typography>
          ) : (
            <Stack spacing={2}>
              {(needsWork.length > 0 || strong.length > 0) && (
                <Box
                  sx={{
                    display: 'grid',
                    gap: 2,
                    gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                  }}
                >
                  <Box>
                    <Typography variant="subtitle2" color="warning.main" gutterBottom>
                      Needs work
                    </Typography>
                    {needsWork.length === 0 ? (
                      <Typography variant="body2" color="textSecondary">
                        Nothing stands out.
                      </Typography>
                    ) : (
                      needsWork.map((s) => (
                        <Typography key={s.category} variant="body2">
                          {situationLabel(s.category)}: {pct(s.best, s.answers)} best play
                        </Typography>
                      ))
                    )}
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="success.main" gutterBottom>
                      Strong
                    </Typography>
                    {strong.length === 0 ? (
                      <Typography variant="body2" color="textSecondary">
                        Keep practicing!
                      </Typography>
                    ) : (
                      strong.map((s) => (
                        <Typography key={s.category} variant="body2">
                          {situationLabel(s.category)}: {pct(s.best, s.answers)} best play
                        </Typography>
                      ))
                    )}
                  </Box>
                </Box>
              )}
              <Stack spacing={1}>
                {stats.map((s) => (
                  <Box key={s.category}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2">{situationLabel(s.category)}</Typography>
                      <Typography variant="body2" color="textSecondary">
                        {pct(s.best, s.answers)} of {s.answers}
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={(s.best / Math.max(1, s.answers)) * 100}
                      color={
                        s.best / Math.max(1, s.answers) >= 0.75
                          ? 'success'
                          : s.best / Math.max(1, s.answers) < 0.6
                            ? 'warning'
                            : 'primary'
                      }
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  </Box>
                ))}
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      <Box>
        <Button color="inherit" size="small" onClick={() => void stopFollowing()}>
          Stop following {name}
        </Button>
      </Box>
    </Stack>
  );
};

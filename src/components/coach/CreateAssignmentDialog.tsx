import React, { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Shuffle, X } from 'lucide-react';
import { STARTER_DATASET } from '@/data/starterDataset';
import {
  SCOUTING_TENDENCIES,
  buildScoutingQuiz,
  scenariosForTendencies,
} from '@/data/scoutingTendencies';
import { createAssignment, type AssignmentMode } from '@/services/assignmentService';
import { levelLabel, titleCase } from '@/utils/labels';
import { situationLabel } from '@/utils/teamInsights';
import type { ScenarioV2, Sport } from '@/types/scenario';

type Source = 'scouting' | 'pick';
type SportChoice = 'all' | Sport;

const ALL = STARTER_DATASET.scenarios;
const byId = new Map(ALL.map((s) => [s.id, s]));
const CATEGORIES = Array.from(new Set(ALL.map((s) => s.category))).sort();
const COUNT_CHOICES = [5, 10, 15, 20];
const MAX_SCENARIOS = 50;

interface Props {
  open: boolean;
  teamId: string;
  teamName: string;
  onClose: () => void;
  onCreated: () => void;
}

/**
 * The coach's "New assignment" form.
 *
 * Two ways to choose scenarios:
 *  - Scouting report: name the opponent, tick what they like to do, choose
 *    how many situations; the app picks matching scenarios.
 *  - Pick scenarios: tick them by hand, or pull a random handful from a filter.
 * Either way the coach sees the final list and can remove any before saving.
 */
export const CreateAssignmentDialog: React.FC<Props> = ({
  open,
  teamId,
  teamName,
  onClose,
  onCreated,
}) => {
  const [source, setSource] = useState<Source>('scouting');
  const [mode, setMode] = useState<AssignmentMode>('quiz');
  const [title, setTitle] = useState('');
  const [titleEdited, setTitleEdited] = useState(false);
  const [dueDate, setDueDate] = useState('');
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  const [note, setNote] = useState('');
  const [sport, setSport] = useState<SportChoice>('all');

  // Scouting report
  const [opponent, setOpponent] = useState('');
  const [tendencies, setTendencies] = useState<string[]>([]);
  const [count, setCount] = useState(10);

  // Pick by hand
  const [category, setCategory] = useState<string>('all');
  const [search, setSearch] = useState('');

  // The list that will be saved, in order.
  const [chosenIds, setChosenIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pool = useMemo(
    () => ALL.filter((s) => sport === 'all' || s.sport === sport),
    [sport]
  );

  const scoutingMatches = useMemo(
    () => scenariosForTendencies(pool, tendencies),
    [pool, tendencies]
  );

  const pickList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pool.filter(
      (s) =>
        (category === 'all' || s.category === category) &&
        (q === '' || s.title.toLowerCase().includes(q))
    );
  }, [pool, category, search]);

  const suggestedTitle =
    source === 'scouting' && opponent.trim()
      ? `Scouting: ${opponent.trim()}`
      : `${mode === 'quiz' ? 'Quiz' : 'Practice'} for ${teamName}`;
  const shownTitle = titleEdited ? title : suggestedTitle;

  const chosen = chosenIds.map((id) => byId.get(id)).filter((s): s is ScenarioV2 => !!s);

  const reset = () => {
    setSource('scouting');
    setMode('quiz');
    setTitle('');
    setTitleEdited(false);
    setDueDate('');
    setNote('');
    setSport('all');
    setOpponent('');
    setTendencies([]);
    setCount(10);
    setCategory('all');
    setSearch('');
    setChosenIds([]);
    setError(null);
  };

  const close = () => {
    reset();
    onClose();
  };

  const toggleTendency = (id: string) => {
    setTendencies((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  const buildFromScouting = () => {
    setChosenIds(buildScoutingQuiz(pool, tendencies, count).map((s) => s.id));
  };

  const toggleChosen = (id: string) => {
    setChosenIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= MAX_SCENARIOS
          ? prev
          : [...prev, id]
    );
  };

  const addRandom = (n: number) => {
    const left = pickList.filter((s) => !chosenIds.includes(s.id));
    const shuffled = [...left].sort(() => Math.random() - 0.5);
    const room = MAX_SCENARIOS - chosenIds.length;
    setChosenIds((prev) => [...prev, ...shuffled.slice(0, Math.min(n, room)).map((s) => s.id)]);
  };

  const save = async () => {
    setError(null);
    if (chosenIds.length === 0) {
      setError('Add at least one scenario.');
      return;
    }
    if (!shownTitle.trim()) {
      setError('Give the assignment a name.');
      return;
    }
    setSaving(true);
    const { error: err } = await createAssignment({
      teamId,
      title: shownTitle.trim().slice(0, 80),
      mode,
      scenarioIds: chosenIds,
      // End of the chosen day, in the coach's time zone.
      dueAt: dueDate ? new Date(`${dueDate}T23:59:00`).toISOString() : null,
      ...(source === 'scouting' && opponent.trim() ? { opponent: opponent.trim().slice(0, 80) } : {}),
      tendencies: source === 'scouting' ? tendencies : [],
      ...(note.trim() ? { note: note.trim().slice(0, 1000) } : {}),
    });
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    reset();
    onCreated();
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle sx={{ pr: 6 }}>
        New assignment for {teamName}
        <Button
          onClick={close}
          aria-label="Close"
          sx={{ position: 'absolute', right: 8, top: 12, minWidth: 0 }}
          color="inherit"
        >
          <X size={18} />
        </Button>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          {/* Quiz or practice */}
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Type
            </Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={mode}
              onChange={(_, v: AssignmentMode | null) => v && setMode(v)}
            >
              <ToggleButton value="quiz">Quiz</ToggleButton>
              <ToggleButton value="practice">Practice</ToggleButton>
            </ToggleButtonGroup>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
              {mode === 'quiz'
                ? 'Timed, 30 seconds a question. Each player’s first answer is their score.'
                : 'No timer. Players can take their time and repeat it; you still see how they did.'}
            </Typography>
          </Box>

          {/* How to choose scenarios */}
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Choose scenarios
            </Typography>
            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap alignItems="center">
              <ToggleButtonGroup
                exclusive
                size="small"
                value={source}
                onChange={(_, v: Source | null) => v && setSource(v)}
              >
                <ToggleButton value="scouting">From a scouting report</ToggleButton>
                <ToggleButton value="pick">Pick them myself</ToggleButton>
              </ToggleButtonGroup>
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel id="assign-sport">Sport</InputLabel>
                <Select
                  labelId="assign-sport"
                  label="Sport"
                  value={sport}
                  onChange={(e) => setSport(e.target.value as SportChoice)}
                >
                  <MenuItem value="all">Both</MenuItem>
                  <MenuItem value="baseball">Baseball</MenuItem>
                  <MenuItem value="softball">Softball</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Box>

          {source === 'scouting' ? (
            <Stack spacing={2}>
              <TextField
                label="Opponent"
                placeholder="e.g. Eastside Eagles"
                size="small"
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                inputProps={{ maxLength: 80 }}
              />
              <Box>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  What does this team like to do? Tick all that apply.
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {SCOUTING_TENDENCIES.map((t) => {
                    const on = tendencies.includes(t.id);
                    return (
                      <Chip
                        key={t.id}
                        label={t.label}
                        color={on ? 'primary' : 'default'}
                        variant={on ? 'filled' : 'outlined'}
                        onClick={() => toggleTendency(t.id)}
                        title={t.hint}
                      />
                    );
                  })}
                </Stack>
                {tendencies.length > 0 && (
                  <Stack spacing={0.5} sx={{ mt: 1.5 }}>
                    {SCOUTING_TENDENCIES.filter((t) => tendencies.includes(t.id)).map((t) => (
                      <Typography key={t.id} variant="caption" color="textSecondary">
                        <b>{t.label}:</b> {t.hint}
                      </Typography>
                    ))}
                  </Stack>
                )}
              </Box>
              <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel id="assign-count">How many situations</InputLabel>
                  <Select
                    labelId="assign-count"
                    label="How many situations"
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  >
                    {COUNT_CHOICES.map((n) => (
                      <MenuItem key={n} value={n}>
                        {n}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  variant="contained"
                  startIcon={<Shuffle size={16} />}
                  disabled={tendencies.length === 0}
                  onClick={buildFromScouting}
                >
                  {chosenIds.length > 0 ? 'Pick again' : 'Build the quiz'}
                </Button>
                <Typography variant="body2" color="textSecondary">
                  {tendencies.length === 0
                    ? 'Tick at least one tendency.'
                    : `${scoutingMatches.length} matching scenarios`}
                  {tendencies.length > 0 && scoutingMatches.length < count && ' (fewer than you asked for)'}
                </Typography>
              </Stack>
            </Stack>
          ) : (
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap alignItems="center">
                <TextField
                  size="small"
                  label="Search titles"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <FormControl size="small" sx={{ minWidth: 200 }}>
                  <InputLabel id="assign-cat">Situation</InputLabel>
                  <Select
                    labelId="assign-cat"
                    label="Situation"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <MenuItem value="all">All situations</MenuItem>
                    {CATEGORIES.map((c) => (
                      <MenuItem key={c} value={c}>
                        {situationLabel(c)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button size="small" startIcon={<Shuffle size={14} />} onClick={() => addRandom(5)}>
                  Add 5 at random
                </Button>
              </Stack>
              <List
                dense
                sx={{ maxHeight: 260, overflowY: 'auto', border: 1, borderColor: 'divider', borderRadius: 1 }}
              >
                {pickList.map((s) => (
                  <ListItem key={s.id} disablePadding>
                    <ListItemButton onClick={() => toggleChosen(s.id)} dense>
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Checkbox
                          edge="start"
                          size="small"
                          checked={chosenIds.includes(s.id)}
                          tabIndex={-1}
                          disableRipple
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={s.title}
                        secondary={`${titleCase(s.sport)} · ${situationLabel(s.category)} · ${levelLabel(s.level)}`}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
                {pickList.length === 0 && (
                  <ListItem>
                    <ListItemText secondary="No scenarios match." />
                  </ListItem>
                )}
              </List>
            </Stack>
          )}

          {/* The final list */}
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              In this assignment ({chosen.length})
            </Typography>
            {chosen.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                Nothing yet.
              </Typography>
            ) : (
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {chosen.map((s) => (
                  <Chip key={s.id} label={s.title} size="small" onDelete={() => toggleChosen(s.id)} />
                ))}
              </Stack>
            )}
          </Box>

          {/* Name, due date, note */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Name"
              size="small"
              fullWidth
              value={shownTitle}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleEdited(true);
              }}
              inputProps={{ maxLength: 80 }}
            />
            <TextField
              label="Due (optional)"
              type="date"
              size="small"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: today }}
              error={dueDate !== '' && dueDate < today}
              helperText={dueDate !== '' && dueDate < today ? 'This date has passed' : undefined}
              sx={{ minWidth: 180 }}
            />
          </Stack>
          <TextField
            label="Note to players (optional)"
            placeholder="e.g. They bunt with a runner on first almost every time. Know your coverage."
            size="small"
            multiline
            minRows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            inputProps={{ maxLength: 1000 }}
          />

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={() => void save()}
          disabled={saving || chosen.length === 0}
        >
          {saving ? 'Saving…' : `Assign to ${teamName}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

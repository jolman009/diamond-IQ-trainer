import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
  Typography,
} from '@mui/material';
import { ArrowLeft, Trophy } from 'lucide-react';
import { DrillPlayer, type AnswerDetails } from '@/components/DrillPlayer';
import { STARTER_DATASET } from '@/data/starterDataset';
import { tendencyLabel } from '@/data/scoutingTendencies';
import {
  ASSIGNMENTS_CHANGED,
  getMyAssignments,
  type MyAssignment,
} from '@/services/assignmentService';
import { flushAnswers, pendingAssignmentScenarios, queueAnswer } from '@/services/answerService';
import { useAuth } from '@/contexts/AuthContext';
import type { AnswerQuality } from '@/types/drillSession';
import type { ScenarioV2 } from '@/types/scenario';

const byId = new Map(STARTER_DATASET.scenarios.map((s) => [s.id, s]));

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
}

type Phase = 'intro' | 'playing' | 'saving' | 'done';

/**
 * A player works through one assignment.
 *
 * Quiz: timed, scenarios they haven't answered yet, in a random order.
 * Practice (or reviewing a finished quiz): untimed, every scenario.
 * Each answer is saved with the assignment's id the moment it is given, so
 * the coach sees it and reloading after the reveal can't earn a second try.
 */
export const AssignmentPlayPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [assignment, setAssignment] = useState<MyAssignment | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('intro');
  const [queue, setQueue] = useState<ScenarioV2[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<AnswerQuality[]>([]);
  const [unsent, setUnsent] = useState(false); // finished, but no connection to send answers
  const flushing = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    void getMyAssignments().then((res) => {
      setError(res.error);
      setAssignment(res.assignments.find((a) => a.id === id) ?? null);
    });
  }, [id]);

  const scenarios = useMemo(
    () =>
      (assignment?.scenario_ids ?? [])
        .map((sid) => byId.get(sid))
        .filter((s): s is ScenarioV2 => !!s),
    [assignment]
  );
  // Answers still waiting to be sent count as answered too.
  const userId = user?.id;
  const answered = useMemo(
    () =>
      new Set([
        ...(assignment?.answered_ids ?? []),
        ...(assignment && userId ? pendingAssignmentScenarios(userId, assignment.id) : []),
      ]),
    [assignment, userId]
  );
  const remaining = scenarios.filter((s) => !answered.has(s.id));
  const finished = scenarios.length > 0 && remaining.length === 0;
  const isQuiz = assignment?.mode === 'quiz';
  // A finished quiz can be gone over again, without the timer; the score stays.
  const timed = isQuiz && !finished;

  const start = () => {
    setQueue(shuffle(timed ? remaining : remaining.length > 0 ? remaining : scenarios));
    setIndex(0);
    setResults([]);
    setPhase('playing');
  };

  /** Sends queued answers, one batch at a time. Resolves to how many must wait. */
  const sendAnswers = useCallback((): Promise<number> => {
    if (!userId) return Promise.resolve(0);
    const run = flushing.current
      .then(() => flushAnswers(userId))
      .then((res) => res.waiting)
      .catch(() => 1);
    flushing.current = run;
    return run;
  }, [userId]);

  const handleAnswered = useCallback(
    (quality: AnswerQuality, details: AnswerDetails) => {
      const scenario = queue[index];
      if (!scenario || !userId || !assignment) return;
      queueAnswer({
        userId,
        scenarioId: scenario.id,
        choiceId: details.choiceId,
        responseMs: details.responseMs,
        mode: timed ? 'quiz' : 'drill',
        assignmentId: assignment.id,
      });
      void sendAnswers();
      setResults((prev) => [...prev, quality]);
    },
    [queue, index, userId, assignment, timed, sendAnswers]
  );

  const handleNext = useCallback(() => {
    if (index + 1 < queue.length) {
      setIndex(index + 1);
      return;
    }
    setPhase('saving');
    void sendAnswers().then((waiting) => {
      setUnsent(waiting > 0);
      setPhase('done');
      // The reminder badge can drop this assignment now.
      window.dispatchEvent(new Event(ASSIGNMENTS_CHANGED));
    });
  }, [index, queue.length, sendAnswers]);

  const back = (
    <Button
      startIcon={<ArrowLeft size={16} />}
      color="inherit"
      onClick={() => void navigate('/assignments')}
      sx={{ mb: 2 }}
    >
      All assignments
    </Button>
  );

  if (assignment === undefined) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!assignment) {
    return (
      <Box sx={{ maxWidth: 'md', mx: 'auto' }}>
        {back}
        <Alert severity={error ? 'error' : 'info'}>
          {error ?? 'This assignment is no longer available. Your coach may have removed it.'}
        </Alert>
      </Box>
    );
  }

  if (phase === 'playing') {
    const scenario = queue[index];
    return (
      <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }} gap={2}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }} noWrap>
              {assignment.title}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {index + 1} of {queue.length}
              {timed ? ' · Quiz' : ' · Practice, no timer'}
            </Typography>
          </Box>
          <Box sx={{ width: 160 }}>
            <LinearProgress
              variant="determinate"
              value={(index / Math.max(queue.length, 1)) * 100}
              sx={{ height: 6, borderRadius: 1 }}
            />
          </Box>
        </Stack>
        {scenario && (
          <DrillPlayer
            scenario={scenario}
            onAnswered={handleAnswered}
            onNext={handleNext}
            lockedTiming={timed ? 'timed' : 'untimed'}
            nextLabel={index + 1 < queue.length ? 'Next Scenario' : 'Finish'}
          />
        )}
      </Box>
    );
  }

  if (phase === 'saving' || phase === 'done') {
    const best = results.filter((q) => q === 'best').length;
    const ok = results.filter((q) => q === 'ok').length;
    return (
      <Box sx={{ maxWidth: 'sm', mx: 'auto' }}>
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}>
              <Trophy size={44} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>
              {best} of {results.length} best plays
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              {ok > 0 && `${ok} OK. `}
              {phase === 'saving'
                ? 'Saving your answers…'
                : unsent
                  ? "Your answers are saved on this device. They'll go to your coach when you're back online."
                  : 'Your coach can see how you did.'}
            </Typography>
            <Stack direction="row" spacing={1} justifyContent="center">
              <Button
                variant="contained"
                disabled={phase === 'saving'}
                onClick={() => void navigate('/assignments')}
              >
                Back to assignments
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  // Intro
  const startLabel = timed
    ? answered.size > 0
      ? `Continue (${remaining.length} left)`
      : 'Start quiz'
    : finished
      ? isQuiz
        ? 'Review without the timer'
        : 'Practice again'
      : answered.size > 0
        ? `Continue (${remaining.length} left)`
        : 'Start';

  return (
    <Box sx={{ maxWidth: 'md', mx: 'auto' }}>
      {back}
      <Card>
        <CardContent>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              {assignment.title}
            </Typography>
            <Chip size="small" label={isQuiz ? 'Quiz' : 'Practice'} color={isQuiz ? 'primary' : 'secondary'} />
          </Stack>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            {assignment.team_name}
            {assignment.opponent ? ` · vs ${assignment.opponent}` : ''} {'·'} {scenarios.length}{' '}
            scenarios
          </Typography>

          {assignment.tendencies.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Scouting report
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {assignment.tendencies.map((t) => (
                  <Chip key={t} size="small" variant="outlined" label={tendencyLabel(t)} />
                ))}
              </Stack>
            </Box>
          )}

          {assignment.note && (
            <Alert severity="info" icon={false} sx={{ mb: 2 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                FROM YOUR COACH
              </Typography>
              {assignment.note}
            </Alert>
          )}

          <Typography variant="body2" sx={{ mb: 3 }}>
            {timed
              ? 'You have 30 seconds for each question. Your first answer counts toward your score.'
              : finished && isQuiz
                ? `You finished this quiz: ${assignment.best} of ${scenarios.length} best plays. Go over it again with no timer; your score won't change.`
                : 'No timer. Take your time and read the coaching cue after each one.'}
          </Typography>

          {scenarios.length === 0 ? (
            <Alert severity="warning">
              This assignment's scenarios aren't in this version of the app. Try refreshing the page.
            </Alert>
          ) : (
            <Button variant="contained" size="large" onClick={start}>
              {startLabel}
            </Button>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default AssignmentPlayPage;

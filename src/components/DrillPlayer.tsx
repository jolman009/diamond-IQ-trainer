import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box,
  Card,
  CardContent,
  Button,
  Typography,
  Stack,
  LinearProgress,
  Chip,
  Grid,
  Paper,
  Alert,
  IconButton,
  Switch,
  FormControlLabel,
} from '@mui/material';
import { RotateCcw, Play, Pause, Flame } from 'lucide-react';
import { ScenarioV2, Position, AnswerAnimation, AnimationLocation } from '@/types/scenario';
import { AnswerQuality } from '@/types/drillSession';
import { BaseballField } from './BaseballField';
import { playAnswerSound } from '@/utils/sounds';
import { levelLabel, runnersLabel } from '@/utils/labels';

/** What was picked: the answer's id (null when time ran out) and how long it took. */
export interface AnswerDetails {
  choiceId: string | null;
  responseMs: number;
}

type Choice = 'best' | 'ok' | 'bad';

/** The three answers in a random order, so the right one isn't always on top. */
function shuffledChoices(): Choice[] {
  const order: Choice[] = ['best', 'ok', 'bad'];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = order[i];
    const b = order[j];
    if (a !== undefined && b !== undefined) {
      order[i] = b;
      order[j] = a;
    }
  }
  return order;
}

interface DrillPlayerProps {
  scenario: ScenarioV2;
  /**
   * Called the moment an answer is given (or time runs out), before the
   * reveal. Save here: once the right answer shows, the player must not be
   * able to undo theirs by closing or reloading the page.
   */
  onAnswered: (quality: AnswerQuality, details: AnswerDetails) => void;
  /** Called when the player is done reading the reveal and taps Next. */
  onNext: () => void;
  /** Change this to start over with the same scenario (e.g. only one matches). */
  round?: number;
  isLoading?: boolean;
  currentStreak?: number;
  /**
   * Set by a coach's assignment: 'timed' is a quiz (timer on, no pause, no
   * practice switch); 'untimed' is a practice set (no timer). Left out, the
   * player chooses with the Practice Mode switch.
   */
  lockedTiming?: 'timed' | 'untimed';
  /** Text on the button after the reveal (default "Next Scenario"). */
  nextLabel?: string;
  /**
   * Hold the timer on the first scenario until the player taps Start, so the
   * clock doesn't run just because the page opened. Later scenarios start
   * right away (the player tapped Next to get there).
   */
  waitForStart?: boolean;
}

/**
 * DrillPlayer Component
 *
 * Core rep loop UI that displays:
 * 1. Scenario question with context (runners, outs, level)
 * 2. Timer with pressure element (countdown optional)
 * 3. Three answer buttons (BEST, OK, BAD), shown in a random order
 * 4. Reveal phase showing correct answer + coaching cue
 * 5. Next button, once the player has read the cue
 *
 * States:
 * - ANSWERING: User can click BEST/OK/BAD buttons
 * - REVEALING: Shows selected answer + correct answer + coaching cue
 * - NEXT: Can proceed to next scenario
 */
export const DrillPlayer: React.FC<DrillPlayerProps> = ({
  scenario,
  onAnswered,
  onNext,
  round = 0,
  isLoading = false,
  currentStreak = 0,
  lockedTiming,
  nextLabel = 'Next Scenario',
  waitForStart = false,
}) => {
  const [phase, setPhase] = useState<'answering' | 'revealing'>('answering');
  const [selectedQuality, setSelectedQuality] = useState<AnswerQuality | null>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [practiceModeChoice, setPracticeMode] = useState(false);
  const practiceMode = lockedTiming ? lockedTiming === 'untimed' : practiceModeChoice;
  const canPause = lockedTiming !== 'timed';
  const [waiting, setWaiting] = useState(waitForStart);
  // Waiting for Start only matters while the timer is on.
  const isHeld = waiting && !practiceMode;
  const [choiceOrder, setChoiceOrder] = useState<Choice[]>(shuffledChoices);
  const shownAt = useRef(Date.now());
  const hasAnswered = useRef(false); // one answer per round, whatever else fires
  const root = useRef<HTMLDivElement>(null);
  const maxTime = 30; // seconds for pressure element

  // Timer logic - disabled in practice mode
  useEffect(() => {
    if (phase !== 'answering' || isPaused || practiceMode || isHeld) return;

    const interval = setInterval(() => {
      setTimeElapsed((prev) => Math.min(prev + 1, maxTime));
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, isPaused, practiceMode, isHeld]);

  // Out of time
  useEffect(() => {
    if (phase === 'answering' && !practiceMode && timeElapsed >= maxTime) finish('timeout', null);
  }, [phase, practiceMode, timeElapsed]);

  // Reset state when scenario changes
  useEffect(() => {
    setPhase('answering');
    setSelectedQuality(null);
    setTimeElapsed(0);
    setIsAnimating(false);
    setIsPaused(false);
    setChoiceOrder(shuffledChoices());
    shownAt.current = Date.now();
    hasAnswered.current = false;
  }, [scenario.id, round]);

  // Phones: bring the field, question and answers onto one screen whenever the
  // clock starts, and back up to the field to watch the play after answering.
  useEffect(() => {
    if (isHeld || window.innerWidth >= 600) return;
    root.current?.scrollIntoView({ block: 'start' });
  }, [scenario.id, round, phase, isHeld]);

  // Handler functions
  const finish = (quality: AnswerQuality, choiceId: string | null) => {
    if (hasAnswered.current) return;
    hasAnswered.current = true;
    onAnswered(quality, { choiceId, responseMs: Date.now() - shownAt.current });
    setSelectedQuality(quality);
    setPhase('revealing');
    setIsAnimating(true);
    playAnswerSound(quality);
  };

  const handleAnswerClick = (quality: Choice) => finish(quality, scenario[quality].id);

  const startClock = () => {
    setWaiting(false);
    setTimeElapsed(0);
    shownAt.current = Date.now();
  };

  const handleReplay = useCallback(() => {
    setIsAnimating(false);
    setTimeout(() => setIsAnimating(true), 100);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Answering phase shortcuts
      if (phase === 'answering' && isHeld && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault();
        startClock();
        return;
      }
      if (phase === 'answering' && !isPaused && !isHeld && !isLoading) {
        switch (event.key) {
          case '1':
          case '2':
          case '3': {
            // Number keys pick the answers in the order they are shown.
            const choice = choiceOrder[Number(event.key) - 1];
            if (choice) {
              event.preventDefault();
              handleAnswerClick(choice);
            }
            break;
          }
          case ' ': // Spacebar to pause/unpause
            if (!canPause) break;
            event.preventDefault();
            setIsPaused((prev) => !prev);
            break;
        }
      }

      // Revealing phase shortcuts
      if (phase === 'revealing' && !isLoading) {
        switch (event.key) {
          case ' ': // Spacebar
          case 'Enter':
            event.preventDefault();
            onNext();
            break;
          case 'r': // Replay animation
          case 'R':
            event.preventDefault();
            handleReplay();
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, isPaused, isLoading, onNext, handleReplay, choiceOrder, canPause, isHeld]);

  // Get answer option based on quality
  const getAnswerOption = (quality: AnswerQuality) => {
    switch (quality) {
      case 'best':
        return scenario.best;
      case 'ok':
        return scenario.ok;
      case 'bad':
        return scenario.bad;
      case 'timeout':
        return null; // No answer selected on timeout
    }
  };

  const selectedAnswer = selectedQuality ? getAnswerOption(selectedQuality) : null;
  const timeProgress = (timeElapsed / maxTime) * 100;

  // Get animation config from the selected answer's animation data
  const getAnimationConfig = (): AnswerAnimation | undefined => {
    if (!selectedAnswer) return undefined;
    return selectedAnswer.animation;
  };

  // Infer ball location from animation config or scenario position
  const inferBallLocation = (): Position | AnimationLocation | undefined => {
    // If we have an animation, use its ballStart as the location
    const anim = getAnimationConfig();
    if (anim?.ballStart) {
      // If ballStart is a position (not a base), return it
      const positions: Position[] = ['c', '1b', '2b', '3b', 'ss', 'lf', 'cf', 'rf', 'p'];
      if (positions.includes(anim.ballStart as Position)) {
        return anim.ballStart as Position;
      }
    }
    // Otherwise show where the ball was hit, or fall back to the scenario position
    return scenario.ballLocation ?? scenario.position;
  };

  return (
    <Box ref={root} sx={{ py: { xs: 1, md: 2 } }}>
      <Grid container spacing={{ xs: 2, md: 3 }}>
        {/* Left/Top Panel: Emphasized Field Visualization */}
        <Grid item xs={12} md={7} lg={8}>
          <Paper
            elevation={3}
            sx={{
              p: { xs: 0.5, sm: 2, md: 4 },
              bgcolor: '#f0f4f8', // Light grey-blue background for contrast
              borderRadius: { xs: 2, md: 3 },
              minHeight: { sm: 300, md: 500 },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <Box sx={{ width: '100%', maxWidth: { xs: 'min(100%, 22vh)', sm: '90%', md: '100%' }, aspectRatio: '1/1' }}>
              <BaseballField
                sport={scenario.sport}
                runners={scenario.runners}
                highlightPosition={scenario.position}
                animate={isAnimating}
                ballLocation={inferBallLocation()}
                animationConfig={getAnimationConfig()}
              />
            </Box>
          </Paper>
        </Grid>

        {/* Right/Bottom Panel: Scenario Controls */}
        <Grid item xs={12} md={5} lg={4}>
          <Stack spacing={{ xs: 2, md: 3 }} sx={{ height: '100%' }}>
            {/* Scenario Info */}
            <Card variant="outlined" sx={{ borderRadius: 2 }}>
              <CardContent sx={{ p: { xs: 1.5, md: 2 }, '&:last-child': { pb: { xs: 1.5, md: 2 } } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip label={levelLabel(scenario.level)} size="small" color="primary" variant="outlined" />
                    {currentStreak > 0 && (
                      <Chip
                        icon={<Flame size={14} color="#ff6b35" />}
                        label={currentStreak}
                        size="small"
                        sx={{
                          bgcolor: 'warning.lighter',
                          borderColor: 'warning.main',
                          fontWeight: 700,
                          '& .MuiChip-icon': { ml: 0.5 },
                        }}
                      />
                    )}
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, fontSize: { xs: '0.65rem', md: '0.75rem' } }}>
                    {scenario.category.replace(/-/g, ' ').toUpperCase()}
                  </Typography>
                </Stack>

                <Typography
                  variant="h5"
                  fontWeight="800"
                  gutterBottom
                  sx={{ lineHeight: 1.2, fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' } }}
                >
                  {scenario.title}
                </Typography>

                <Stack direction="row" spacing={0.5} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                  <Chip label={`Outs: ${scenario.outs}`} size="small" />
                  <Chip
                    label={runnersLabel(scenario.runners)}
                    size="small"
                    color={scenario.runners.length > 0 ? 'error' : 'default'}
                    variant="outlined"
                  />
                  {scenario.position && (
                    <Chip label={`You: ${scenario.position.toUpperCase()}`} size="small" color="secondary" />
                  )}
                </Stack>
              </CardContent>
            </Card>

            {/* Description & Question */}
            <Box sx={{ flex: 1 }}>
              <Typography
                variant="body1"
                paragraph
                sx={{ fontSize: { xs: '0.9rem', md: '1.05rem' }, color: 'text.primary', mb: { xs: 1, md: 2 } }}
              >
                {scenario.description}
              </Typography>

              <Paper
                elevation={0}
                sx={{
                  p: { xs: 1.5, md: 2.5 },
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  borderRadius: 2,
                }}
              >
                <Typography
                  variant="h6"
                  fontWeight="600"
                  sx={{ lineHeight: 1.3, fontSize: { xs: '0.95rem', sm: '1.1rem', md: '1.25rem' } }}
                >
                  {scenario.question}
                </Typography>
              </Paper>
            </Box>

            {/* Practice Mode Toggle & Timer */}
            {phase === 'answering' && (
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  {!lockedTiming && (
                    <FormControlLabel
                      control={
                        <Switch
                          checked={practiceMode}
                          onChange={(e) => setPracticeMode(e.target.checked)}
                          size="small"
                          color="secondary"
                        />
                      }
                      label={
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 500 }}>
                          Practice Mode
                        </Typography>
                      }
                      sx={{ m: 0 }}
                    />
                  )}
                  {lockedTiming === 'timed' && (
                    <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 500 }}>
                      Quiz: your first answer counts
                    </Typography>
                  )}
                  {!practiceMode && (
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      {canPause && (
                        <IconButton
                          size="small"
                          onClick={() => setIsPaused(!isPaused)}
                          aria-label={isPaused ? 'Resume the timer' : 'Pause the timer'}
                        >
                          {isPaused ? <Play size={14} /> : <Pause size={14} />}
                        </IconButton>
                      )}
                      <Typography variant="caption" color={timeProgress > 80 ? 'error' : 'textSecondary'}>
                        {timeElapsed}s / {maxTime}s
                      </Typography>
                    </Stack>
                  )}
                </Box>
                {!practiceMode && (
                  <LinearProgress
                    variant="determinate"
                    value={timeProgress}
                    sx={{
                      height: 6,
                      borderRadius: 1,
                      bgcolor: 'action.hover',
                      '& .MuiLinearProgress-bar': { bgcolor: timeProgress > 80 ? 'error.main' : 'primary.main' },
                    }}
                  />
                )}
                {practiceMode && (
                  <Typography variant="caption" color="secondary" sx={{ fontStyle: 'italic' }}>
                    Timer disabled - take your time!
                  </Typography>
                )}
              </Box>
            )}

            {/* Start button: the clock waits for the player on the first scenario */}
            {phase === 'answering' && isHeld && (
              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={<Play size={18} />}
                onClick={startClock}
                sx={{ py: { xs: 1.25, md: 1.5 }, fontWeight: 700 }}
              >
                Start the clock
              </Button>
            )}

            {/* Answer Phase */}
            {phase === 'answering' && (
              <Stack spacing={{ xs: 1.5, md: 2 }}>
                {choiceOrder.map((choice, index) => (
                  <Button
                    key={choice}
                    variant="outlined"
                    color="inherit"
                    size="large"
                    fullWidth
                    onClick={() => handleAnswerClick(choice)}
                    disabled={isLoading || isPaused || isHeld}
                    sx={{
                      py: { xs: 1, md: 1.5 },
                      lineHeight: 1.35,
                      fontWeight: 600,
                      fontSize: { xs: '0.85rem', md: '1rem' },
                      justifyContent: 'flex-start',
                      textAlign: 'left',
                      textTransform: 'none',
                      gap: 1.5,
                    }}
                  >
                    <Box
                      component="span"
                      sx={{ opacity: 0.6, fontWeight: 700, display: { xs: 'none', md: 'inline' } }}
                    >
                      {index + 1}
                    </Box>
                    {scenario[choice].label}
                  </Button>
                ))}
              </Stack>
            )}

            {/* Reveal Phase */}
            {phase === 'revealing' && (
              <Stack spacing={{ xs: 1.5, md: 2 }}>
                {/* User's Answer Display */}
                {selectedAnswer && (
                  <Card variant="outlined" sx={{ bgcolor: 'info.lighter', borderColor: 'info.main' }}>
                    <CardContent sx={{ py: { xs: 1, md: 1.5 }, px: { xs: 1.5, md: 2 }, '&:last-child': { pb: { xs: 1, md: 1.5 } } }}>
                      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600, fontSize: { xs: '0.65rem', md: '0.75rem' } }}>
                        YOU SELECTED
                      </Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, fontSize: { xs: '0.9rem', md: '1rem' } }}>
                        {selectedAnswer.label}
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: { xs: '0.8rem', md: '0.875rem' } }}>
                        {selectedAnswer.description}
                      </Typography>
                    </CardContent>
                  </Card>
                )}

                {selectedQuality === 'timeout' && (
                  <Alert severity="error" sx={{ py: { xs: 0.5, md: 1 } }}>
                    Time's Up! You didn't answer in time.
                  </Alert>
                )}

                {/* Correct Answer Display */}
                <Card variant="outlined" sx={{ bgcolor: 'success.lighter', borderColor: 'success.main' }}>
                  <CardContent sx={{ py: { xs: 1, md: 1.5 }, px: { xs: 1.5, md: 2 }, '&:last-child': { pb: { xs: 1, md: 1.5 } } }}>
                    <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600, fontSize: { xs: '0.65rem', md: '0.75rem' } }}>
                      BEST PLAY
                    </Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'success.main', fontSize: { xs: '0.9rem', md: '1rem' } }}>
                      {scenario.best.label}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1, fontSize: { xs: '0.8rem', md: '0.875rem' } }}>
                      {scenario.best.description}
                    </Typography>

                    <Box sx={{ bgcolor: 'success.main', color: 'success.contrastText', p: { xs: 0.75, md: 1 }, borderRadius: 1 }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', fontSize: { xs: '0.65rem', md: '0.75rem' } }}>
                        COACHING CUE:
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: { xs: '0.8rem', md: '0.875rem' } }}>
                        {scenario.best.coaching_cue}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>

                {/* Replay Animation Button */}
                <Button
                  variant="outlined"
                  startIcon={<RotateCcw size={16} />}
                  onClick={handleReplay}
                  fullWidth
                  sx={{ py: { xs: 0.75, md: 1 }, fontSize: { xs: '0.85rem', md: '0.9rem' } }}
                >
                  Replay Action
                </Button>

                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  onClick={onNext}
                  disabled={isLoading}
                  sx={{ py: { xs: 1.25, md: 1.5 }, fontWeight: 600, fontSize: { xs: '0.9rem', md: '1rem' } }}
                >
                  {nextLabel}
                </Button>
              </Stack>
            )}
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};

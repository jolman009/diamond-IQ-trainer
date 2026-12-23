import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { ClipboardCheck, Users } from 'lucide-react';
import { dueLabel, getMyAssignments, type MyAssignment } from '@/services/assignmentService';
import { tendencyLabel } from '@/data/scoutingTendencies';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import { CoachAssignmentsDashboard } from '@/components/coach/CoachAssignmentsDashboard';

/**
 * Assignments page.
 *
 * Coaches and admins see a results dashboard for the team they coach.
 * Players see the quizzes and practice sets their coaches gave them, with how
 * far they've got in each. Assignments for a team you coach are never listed
 * as something for you to take.
 */
export const AssignmentsPage: React.FC = () => {
  const { user } = useAuth();
  const isCoach = user?.role === 'coach' || user?.role === 'admin';

  if (isCoach && isSupabaseConfigured) {
    return (
      <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
          <ClipboardCheck size={24} />
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Assignments
          </Typography>
        </Stack>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
          How your players are doing on the quizzes and practice sets you gave them.
        </Typography>
        <CoachAssignmentsDashboard />
      </Box>
    );
  }

  return <PlayerAssignments />;
};

const PlayerAssignments: React.FC = () => {
  const navigate = useNavigate();
  const { teams } = useActiveTeam();
  const [all, setAll] = useState<MyAssignment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void getMyAssignments().then((res) => {
      setAll(res.assignments);
      setError(res.error);
    });
  }, []);

  // Only teams where you play, not teams you coach.
  const coachedTeamIds = new Set(
    teams.filter((t) => t.user_role === 'owner' || t.user_role === 'admin').map((t) => t.team_id)
  );
  const assignments = all?.filter((a) => !coachedTeamIds.has(a.team_id)) ?? null;

  const open = assignments?.filter((a) => a.answered_ids.length < a.scenario_ids.length) ?? [];
  const done = assignments?.filter((a) => a.answered_ids.length >= a.scenario_ids.length) ?? [];

  return (
    <Box sx={{ maxWidth: 'md', mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <ClipboardCheck size={24} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Assignments
        </Typography>
      </Stack>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        Quizzes and practice sets from your coaches.
      </Typography>

      {!isSupabaseConfigured ? (
        <Alert severity="info">Assignments need an online account.</Alert>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : !assignments ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : assignments.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 5 }}>
            <Users size={40} style={{ opacity: 0.5, margin: '0 auto 12px' }} />
            <Typography variant="h6" gutterBottom>
              Nothing assigned right now
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              When a coach on one of your teams assigns a quiz, it shows up here. Not on a team yet?
              Join one with your coach's code.
            </Typography>
            <Stack direction="row" spacing={1} justifyContent="center">
              <Button variant="outlined" onClick={() => void navigate('/teams')}>
                Teams
              </Button>
              <Button variant="contained" onClick={() => void navigate('/drill')}>
                Free training
              </Button>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={3}>
          {open.length > 0 && (
            <Stack spacing={1.5}>
              <Typography variant="subtitle2" color="textSecondary">
                TO DO
              </Typography>
              {open.map((a) => (
                <AssignmentCard key={a.id} a={a} onStart={() => void navigate(`/assignments/${a.id}`)} />
              ))}
            </Stack>
          )}
          {done.length > 0 && (
            <Stack spacing={1.5}>
              <Typography variant="subtitle2" color="textSecondary">
                FINISHED
              </Typography>
              {done.map((a) => (
                <AssignmentCard key={a.id} a={a} onStart={() => void navigate(`/assignments/${a.id}`)} />
              ))}
            </Stack>
          )}
        </Stack>
      )}
    </Box>
  );
};

const AssignmentCard: React.FC<{ a: MyAssignment; onStart: () => void }> = ({ a, onStart }) => {
  const total = a.scenario_ids.length;
  const answered = a.answered_ids.length;
  const finished = answered >= total;
  const due = finished ? null : dueLabel(a.due_at);
  const isQuiz = a.mode === 'quiz';

  let action = 'Start';
  if (finished) action = isQuiz ? 'Review' : 'Practice again';
  else if (answered > 0) action = 'Continue';

  return (
    <Card>
      <CardContent>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2}>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {a.title}
              </Typography>
              <Chip size="small" label={isQuiz ? 'Quiz' : 'Practice'} color={isQuiz ? 'primary' : 'secondary'} />
              {due && (
                <Chip size="small" variant="outlined" label={due} color={due === 'Overdue' ? 'error' : 'default'} />
              )}
            </Stack>
            <Typography variant="body2" color="textSecondary">
              {a.team_name}
              {a.opponent ? ` · vs ${a.opponent}` : ''} {'·'} {total} scenarios
            </Typography>
            {a.tendencies.length > 0 && (
              <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                Scouting: {a.tendencies.map(tendencyLabel).join(', ')}
              </Typography>
            )}
            {a.note && (
              <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                “{a.note}”
              </Typography>
            )}
          </Box>
          <Box sx={{ minWidth: 180 }}>
            <Typography variant="body2" sx={{ mb: 0.5 }}>
              {finished
                ? isQuiz
                  ? `Score: ${a.best} / ${total}`
                  : 'Done'
                : `${answered} of ${total} done`}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={(answered / Math.max(total, 1)) * 100}
              color={finished ? 'success' : 'primary'}
              sx={{ height: 6, borderRadius: 1, mb: 1 }}
            />
            <Button fullWidth variant={finished ? 'outlined' : 'contained'} onClick={onStart}>
              {action}
            </Button>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
};

export default AssignmentsPage;

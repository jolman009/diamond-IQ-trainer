import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import { Building2 } from 'lucide-react';
import { DiamondIQLogo } from '@/components/DiamondIQLogo';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import {
  INVITE_STATUS_MESSAGES,
  acceptInvite,
  getInvite,
  savePendingInvite,
  takePendingInvite,
  type InviteInfo,
} from '@/services/clubService';

/**
 * /join/:token: accept a club or team invite.
 * Signed out: remembers the invite and asks the person to sign in or sign up;
 * after sign-in, "/" brings them back here.
 */
export const JoinPage: React.FC = () => {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, needsOnboarding, refreshProfile } = useAuth();
  const { refreshTeams, setActiveTeamId } = useActiveTeam();
  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<InviteInfo | null>(null);

  const signedInAndReady = isAuthenticated && !needsOnboarding;

  useEffect(() => {
    if (token && !isLoading && !signedInAndReady) savePendingInvite(token);
  }, [token, isLoading, signedInAndReady]);

  useEffect(() => {
    if (!signedInAndReady || !token) return;
    // We're here now, so "/" no longer needs to bring the person back.
    takePendingInvite();
    void getInvite(token).then(({ info: i, error: e }) => {
      setInfo(i);
      setError(e);
    });
  }, [signedInAndReady, token]);

  const handleAccept = async () => {
    setBusy(true);
    const { info: r, error: e } = await acceptInvite(token);
    setBusy(false);
    if (e) {
      setError(e);
      return;
    }
    setResult(r);
    if (r && (r.status === 'joined' || r.status === 'already_member')) {
      await Promise.all([refreshProfile(), refreshTeams()]);
      if (r.team_id) setActiveTeamId(r.team_id);
    }
  };

  const goHome = () => {
    void navigate('/', { replace: true });
  };

  if (isLoading) {
    return (
      <Box
        sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // New accounts pick a role first; "/" sends them back here afterwards.
  if (isAuthenticated && needsOnboarding) return <Navigate to="/onboarding" replace />;

  const where = info?.team_name ? `${info.team_name} (${info.club_name ?? ''})` : info?.club_name;
  const done = result && (result.status === 'joined' || result.status === 'already_member');
  const status = result?.status ?? info?.status;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        bgcolor: '#0f1419',
      }}
    >
      <Card sx={{ maxWidth: 440, width: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={2.5} alignItems="center" textAlign="center">
            <DiamondIQLogo variant="horizontal" height={48} />

            {!isAuthenticated ? (
              <>
                <Building2 size={36} style={{ opacity: 0.7 }} />
                <Typography variant="h6">You've been invited to a team</Typography>
                <Typography variant="body2" color="textSecondary">
                  Create a free account, or sign in, to see the invite and join. We'll bring you right
                  back here.
                </Typography>
                <Button component={Link} to="/login?mode=signup" variant="contained" fullWidth>
                  Create a free account
                </Button>
                <Button component={Link} to="/login" fullWidth>
                  I already have an account
                </Button>
              </>
            ) : error ? (
              <>
                <Alert severity="error" sx={{ width: '100%' }}>
                  {error}
                </Alert>
                <Button onClick={goHome}>Go to Diamond IQ</Button>
              </>
            ) : !info ? (
              <CircularProgress />
            ) : done ? (
              <>
                <Typography variant="h6">
                  {result.status === 'joined'
                    ? `Welcome to ${where}!`
                    : INVITE_STATUS_MESSAGES.already_member}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {result.role === 'coach'
                    ? 'You can now see this team on your Coach and Club pages.'
                    : 'Your coach can now see your progress. Keep drilling!'}
                </Typography>
                <Button variant="contained" fullWidth onClick={goHome}>
                  Continue
                </Button>
              </>
            ) : status === 'valid' ? (
              <>
                <Typography variant="h6">Join {where}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {info.invited_by ? `${info.invited_by} invited you` : 'You were invited'} to join
                  as {info.role === 'coach' ? 'a coach' : 'a player'}.
                </Typography>
                <Button
                  variant="contained"
                  fullWidth
                  disabled={busy}
                  onClick={() => void handleAccept()}
                >
                  {busy ? 'Joining…' : `Join as ${info.role === 'coach' ? 'coach' : 'player'}`}
                </Button>
                <Button size="small" onClick={goHome}>
                  Not now
                </Button>
              </>
            ) : (
              <>
                <Alert severity="warning" sx={{ width: '100%', textAlign: 'left' }}>
                  {INVITE_STATUS_MESSAGES[status ?? 'not_found']}
                </Alert>
                <Button onClick={goHome}>Go to Diamond IQ</Button>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default JoinPage;

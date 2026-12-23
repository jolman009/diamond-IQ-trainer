import React, { useState } from 'react';
import {
  Box,
  Container,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  Stack,
  CircularProgress,
  Tabs,
  Tab,
  Divider,
} from '@mui/material';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { DiamondIQLogo } from '@/components/DiamondIQLogo';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';

type AuthMode = 'login' | 'signup' | 'reset';

const SUBTITLES: Record<AuthMode, string> = {
  login: 'Sign in to continue training',
  signup: 'Create your account',
  reset: "Enter your email and we'll send you a link to choose a new password",
};

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, signup, sendPasswordReset, isLoading, error, clearError } = useAuth();

  const [searchParams] = useSearchParams();
  // /login?mode=signup opens straight on the Sign Up tab (landing page and
  // invites); ?mode=reset on the forgotten password form.
  const [mode, setMode] = useState<AuthMode>(() => {
    const wanted = searchParams.get('mode');
    return wanted === 'signup' || (wanted === 'reset' && isSupabaseConfigured) ? wanted : 'login';
  });
  const [isSending, setIsSending] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const changeMode = (newMode: AuthMode) => {
    setMode(newMode);
    setLocalError(null);
    setSuccessMessage(null);
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);
    clearError();

    try {
      if (mode === 'reset') {
        setIsSending(true);
        await sendPasswordReset(email);
        setSuccessMessage(
          `If ${email} has an account, a link to choose a new password is on its way. Check your spam folder too.`
        );
      } else if (mode === 'signup') {
        if (password !== confirmPassword) {
          setLocalError('Passwords do not match');
          return;
        }
        const result = await signup({ email, password, displayName: displayName || undefined });
        if (result === 'confirm-email') {
          setSuccessMessage(
            `Almost there! We sent a link to ${email}. Open it to finish creating your account. Already have an account? Sign in instead.`
          );
        } else {
          void navigate('/');
        }
      } else {
        await login({ email, password });
        void navigate('/');
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setIsSending(false);
    }
  };

  const displayError = localError || error;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: 4,
        bgcolor: '#0f1419',
        backgroundImage: 'radial-gradient(#1a2634 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      <Container maxWidth="sm">
        <Card sx={{ boxShadow: 3, bgcolor: '#1a2634', color: 'white' }}>
          <CardContent sx={{ p: 4 }}>
            {/* Header */}
            <Stack spacing={1} sx={{ mb: 3, alignItems: 'center' }}>
              <RouterLink to="/welcome" aria-label="Diamond IQ home">
                <DiamondIQLogo variant="horizontal" height={72} />
              </RouterLink>
              <Typography variant="body2" sx={{ color: 'grey.400', textAlign: 'center' }}>
                {SUBTITLES[mode]}
              </Typography>
            </Stack>

            {/* Auth Mode Tabs */}
            <Tabs
              value={mode === 'signup' ? 'signup' : 'login'}
              onChange={(_, newMode: AuthMode) => changeMode(newMode)}
              centered
              sx={{
                mb: 3,
                '& .MuiTab-root': { color: 'grey.400' },
                '& .Mui-selected': { color: 'primary.main' },
              }}
            >
              <Tab label="Sign In" value="login" />
              <Tab label="Sign Up" value="signup" />
            </Tabs>

            {/* Success Message */}
            {successMessage && (
              <Alert severity="success" sx={{ mb: 3 }}>
                {successMessage}
              </Alert>
            )}

            {/* Error Alert */}
            {displayError && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {displayError}
              </Alert>
            )}

            {/* Auth Form */}
            <form onSubmit={(e) => void handleSubmit(e)}>
              <Stack spacing={2}>
                {/* Display Name (Signup only) */}
                {mode === 'signup' && (
                  <TextField
                    fullWidth
                    label="Display Name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={isLoading}
                    placeholder="Your name"
                    autoComplete="name"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: 'grey.700' },
                        '&:hover fieldset': { borderColor: 'grey.500' },
                      },
                      '& .MuiInputLabel-root': { color: 'grey.400' },
                      '& .MuiInputBase-input': { color: 'white' },
                    }}
                  />
                )}

                {/* Email Field */}
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoFocus
                  required
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'grey.700' },
                      '&:hover fieldset': { borderColor: 'grey.500' },
                    },
                    '& .MuiInputLabel-root': { color: 'grey.400' },
                    '& .MuiInputBase-input': { color: 'white' },
                  }}
                />

                {/* Password Field */}
                {mode !== 'reset' && (
                  <TextField
                    fullWidth
                    label="Password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    placeholder="••••••••"
                    required
                    helperText={mode === 'signup' ? 'Minimum 6 characters' : undefined}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: 'grey.700' },
                        '&:hover fieldset': { borderColor: 'grey.500' },
                      },
                      '& .MuiInputLabel-root': { color: 'grey.400' },
                      '& .MuiInputBase-input': { color: 'white' },
                      '& .MuiFormHelperText-root': { color: 'grey.500' },
                    }}
                  />
                )}

                {/* Confirm Password (Signup only) */}
                {mode === 'signup' && (
                  <TextField
                    fullWidth
                    label="Confirm Password"
                    autoComplete="new-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                    placeholder="••••••••"
                    required
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: 'grey.700' },
                        '&:hover fieldset': { borderColor: 'grey.500' },
                      },
                      '& .MuiInputLabel-root': { color: 'grey.400' },
                      '& .MuiInputBase-input': { color: 'white' },
                    }}
                  />
                )}

                {/* Submit Button */}
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  type="submit"
                  disabled={isLoading || isSending}
                  sx={{ mt: 2 }}
                >
                  {isLoading || isSending ? (
                    <CircularProgress size={24} />
                  ) : mode === 'login' ? (
                    'Sign In'
                  ) : mode === 'reset' ? (
                    'Send reset link'
                  ) : (
                    'Create Account'
                  )}
                </Button>

                {isSupabaseConfigured && mode !== 'signup' && (
                  <Button
                    size="small"
                    onClick={() => changeMode(mode === 'reset' ? 'login' : 'reset')}
                  >
                    {mode === 'reset' ? 'Back to sign in' : 'Forgot your password?'}
                  </Button>
                )}
              </Stack>
            </form>

            {/* Mode-specific info */}
            {!isSupabaseConfigured && (
              <>
                <Divider sx={{ my: 3, borderColor: 'grey.700' }} />
                <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1 }}>
                  <Typography variant="caption" sx={{ color: 'grey.400' }}>
                    <strong>Demo Mode:</strong> Supabase is not configured. Use any email and
                    password to sign in. Your session is stored locally.
                  </Typography>
                </Box>
              </>
            )}
          </CardContent>
        </Card>
        <Typography variant="body2" sx={{ mt: 3, textAlign: 'center' }}>
          <RouterLink to="/welcome" style={{ color: '#7dd3fc' }}>
            ← Back to the Diamond IQ home page
          </RouterLink>
        </Typography>
      </Container>
    </Box>
  );
};

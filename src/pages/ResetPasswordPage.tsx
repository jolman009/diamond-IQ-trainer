import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { DiamondIQLogo } from '@/components/DiamondIQLogo';
import { useAuth } from '@/contexts/AuthContext';

/**
 * /reset-password: the link in the password reset email leads here. Opening
 * the link signs the person in, so all that's left is picking a new password.
 */
export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await updatePassword(password);
      void navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your password');
      setBusy(false);
    }
  };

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
          <Stack spacing={2.5} alignItems="center">
            <DiamondIQLogo variant="horizontal" height={48} />
            {isLoading ? (
              <CircularProgress />
            ) : !isAuthenticated ? (
              <>
                <Alert severity="warning" sx={{ width: '100%' }}>
                  This reset link has expired or was already used.
                </Alert>
                <Button component={Link} to="/login?mode=reset" variant="contained" fullWidth>
                  Send me a new link
                </Button>
              </>
            ) : (
              <>
                <Box textAlign="center">
                  <Typography variant="h6">Choose a new password</Typography>
                  <Typography variant="body2" color="textSecondary">
                    For {user?.email}
                  </Typography>
                </Box>
                {error && (
                  <Alert severity="error" sx={{ width: '100%' }}>
                    {error}
                  </Alert>
                )}
                <Box
                  component="form"
                  onSubmit={(e: React.FormEvent) => void handleSubmit(e)}
                  sx={{ width: '100%' }}
                >
                  <Stack spacing={2}>
                    <TextField
                      fullWidth
                      required
                      autoFocus
                      type="password"
                      label="New password"
                      autoComplete="new-password"
                      helperText="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <TextField
                      fullWidth
                      required
                      type="password"
                      label="Repeat new password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <Button type="submit" variant="contained" size="large" disabled={busy}>
                      {busy ? 'Saving…' : 'Save password'}
                    </Button>
                  </Stack>
                </Box>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default ResetPasswordPage;

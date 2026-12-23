import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { DiamondIQLogo } from '@/components/DiamondIQLogo';

/** Shown for any address the app doesn't have. */
export const NotFoundPage: React.FC = () => (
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
          <Typography variant="h6">Page not found</Typography>
          <Typography variant="body2" color="textSecondary">
            This link may be old or mistyped.
          </Typography>
          <Button component={Link} to="/" variant="contained" fullWidth>
            Go to Diamond IQ
          </Button>
        </Stack>
      </CardContent>
    </Card>
  </Box>
);

export default NotFoundPage;

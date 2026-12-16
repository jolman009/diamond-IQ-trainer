import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import { Heart } from 'lucide-react';
import {
  createParentCode,
  getMyParents,
  removeParentLink,
  type LinkedParent,
} from '@/services/parentService';

/**
 * On the player's Progress page: lets a player give a parent read-only
 * access. The player makes a code and the parent types it into their
 * own Diamond IQ parent account.
 */
export const ParentAccessCard: React.FC<{ inDialog?: boolean }> = ({ inDialog = false }) => {
  const [parents, setParents] = useState<LinkedParent[]>([]);
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => void getMyParents().then((res) => setParents(res.parents));
  useEffect(load, []);

  const makeCode = async () => {
    setBusy(true);
    const res = await createParentCode();
    setBusy(false);
    setError(res.error);
    if (res.code && res.expiresAt) setCode({ code: res.code, expiresAt: res.expiresAt });
  };

  const remove = async (p: LinkedParent) => {
    if (!window.confirm(`Stop sharing your progress with ${p.display_name || 'this parent'}?`))
      return;
    const res = await removeParentLink(p.parent_id);
    setError(res.error);
    load();
  };

  return (
    <Card sx={inDialog ? { boxShadow: 'none', background: 'transparent' } : { mt: 3 }}>
      <CardContent>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <Heart size={20} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Share with a parent
          </Typography>
        </Stack>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          A parent with a Diamond IQ parent account can see your progress and team assignments. They
          can't change anything or answer for you.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {parents.length > 0 && (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
            {parents.map((p) => (
              <Chip
                key={p.parent_id}
                label={`${p.display_name || 'Parent'} can see your progress`}
                onDelete={() => void remove(p)}
              />
            ))}
          </Stack>
        )}

        {code ? (
          <Box>
            <Typography variant="body2" sx={{ mb: 1 }}>
              Give this code to your parent. They enter it on their <b>My players</b> page. It works
              once and expires {new Date(code.expiresAt).toLocaleDateString()}.
            </Typography>
            <Typography
              variant="h4"
              sx={{ fontFamily: 'monospace', letterSpacing: 4, fontWeight: 700 }}
              aria-label="Parent code"
            >
              {code.code}
            </Typography>
          </Box>
        ) : (
          <Button variant="outlined" onClick={() => void makeCode()} disabled={busy}>
            Make a parent code
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

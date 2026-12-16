import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { Building2, Check, CreditCard, User } from 'lucide-react';
import {
  PLAN_PRICES,
  getMyBilling,
  getMyPlan,
  isActiveStatus,
  openBilling,
  type BillingRow,
  type MyPlan,
  type PlanKind,
} from '@/services/billingService';
import { getMyClubs, type MyClub } from '@/services/clubService';
import { isSupabaseConfigured } from '@/lib/supabase';

const COACH_FEATURES = [
  'Create your own teams',
  'Assignments, quizzes and scouting reports',
  "Practice plans built from your team's answers",
  'Team dashboard and reminders',
];
const CLUB_FEATURES = [
  'Everything in the coach plan, for every team in the club',
  'All club coaches covered, no separate plans',
  'Invite coaches and players by link or email',
];

function statusLabel(row: BillingRow): string {
  const end = row.current_period_end ? new Date(row.current_period_end).toLocaleDateString() : null;
  if (row.status === 'past_due') return 'Payment failed, Stripe will retry';
  if (!isActiveStatus(row.status)) return row.status === 'canceled' ? 'Canceled' : row.status;
  if (row.cancel_at_period_end) return end ? `Ends ${end}` : 'Ending';
  return end ? `Renews ${end}` : 'Active';
}

/**
 * Billing page (coaches and admins): pick a coach or club plan, or manage
 * the one you have. Payments happen on Stripe's own pages.
 */
export const BillingPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [plan, setPlan] = useState<MyPlan | null>(null);
  const [rows, setRows] = useState<BillingRow[] | null>(null);
  const [clubs, setClubs] = useState<MyClub[]>([]);
  const [clubId, setClubId] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const checkout = params.get('checkout');

  const load = useCallback(async () => {
    const [p, b, c] = await Promise.all([getMyPlan(), getMyBilling(), getMyClubs()]);
    setPlan(p.plan);
    setRows(b.rows);
    const adminClubs = c.filter((club) => club.my_role === 'admin');
    setClubs(adminClubs);
    setClubId((cur) => cur || adminClubs[0]?.club_id || '');
    setError(p.error ?? b.error);
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured) void load();
  }, [load]);

  // Right after paying, Stripe's message to us can take a few seconds.
  useEffect(() => {
    if (checkout !== 'success') return;
    const timers = [3000, 8000].map((ms) => window.setTimeout(() => void load(), ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [checkout, load]);

  const go = async (action: 'checkout' | 'portal', kind: PlanKind, orgId?: string) => {
    setBusy(`${action}-${kind}-${orgId ?? ''}`);
    setError(null);
    const res = await openBilling(action, kind, orgId);
    if (res.url) {
      window.location.assign(res.url);
      return;
    }
    setBusy(null);
    setError(res.error);
  };

  const coachRow = rows?.find((r) => r.plan === 'coach' && isActiveStatus(r.status)) ?? null;
  const clubRow = (id: string) =>
    rows?.find((r) => r.plan === 'club' && r.organization_id === id && isActiveStatus(r.status)) ??
    null;
  const selectedClubRow = clubId ? clubRow(clubId) : null;

  return (
    <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <CreditCard size={24} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Billing
        </Typography>
      </Stack>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        Players never pay: drills, progress and the leaderboard are free. Plans are for coaches and
        clubs.
      </Typography>

      <Alert severity="warning" sx={{ mb: 3 }}>
        <b>Test mode.</b> No real money moves. At checkout use card number 4242 4242 4242 4242, any
        future date and any 3-digit code.
      </Alert>

      {checkout === 'success' && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setParams({})}>
          Thanks! Your plan will show here in a few seconds.
        </Alert>
      )}
      {checkout === 'cancel' && (
        <Alert severity="info" sx={{ mb: 3 }} onClose={() => setParams({})}>
          Checkout canceled. Nothing was charged.
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {plan?.via === 'complimentary' && !coachRow && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Your account already has coach tools turned on by Diamond IQ, so you don't need a coach
          plan.
        </Alert>
      )}

      {!rows && isSupabaseConfigured ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          <PlanCard
            icon={<User size={22} />}
            kind="coach"
            blurb="For one coach and the teams they create."
            features={COACH_FEATURES}
            row={coachRow}
          >
            {coachRow ? (
              <Button
                variant="outlined"
                disabled={busy !== null}
                onClick={() => void go('portal', 'coach')}
              >
                Manage billing
              </Button>
            ) : (
              <Button
                variant="contained"
                disabled={busy !== null}
                onClick={() => void go('checkout', 'coach')}
              >
                {busy === 'checkout-coach-' ? 'Opening Stripe…' : 'Choose coach plan'}
              </Button>
            )}
          </PlanCard>

          <PlanCard
            icon={<Building2 size={22} />}
            kind="club"
            blurb="For a club with several teams and coaches."
            features={CLUB_FEATURES}
            row={selectedClubRow}
          >
            {clubs.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                Start a club on the{' '}
                <a href="/club" style={{ color: 'inherit', fontWeight: 600 }}>
                  Club page
                </a>{' '}
                first, then come back to pick this plan for it.
              </Typography>
            ) : (
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                alignItems={{ sm: 'center' }}
              >
                {clubs.length > 1 && (
                  <Select size="small" value={clubId} onChange={(e) => setClubId(e.target.value)}>
                    {clubs.map((c) => (
                      <MenuItem key={c.club_id} value={c.club_id}>
                        {c.club_name}
                      </MenuItem>
                    ))}
                  </Select>
                )}
                {selectedClubRow ? (
                  <Button
                    variant="outlined"
                    disabled={busy !== null}
                    onClick={() => void go('portal', 'club', clubId)}
                  >
                    Manage billing
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    disabled={busy !== null || !clubId}
                    onClick={() => void go('checkout', 'club', clubId)}
                  >
                    {busy === `checkout-club-${clubId}`
                      ? 'Opening Stripe…'
                      : `Choose club plan${clubs.length === 1 ? ` for ${clubs[0]?.club_name ?? ''}` : ''}`}
                  </Button>
                )}
              </Stack>
            )}
          </PlanCard>
        </Box>
      )}
    </Box>
  );
};

const PlanCard: React.FC<{
  icon: React.ReactNode;
  kind: PlanKind;
  blurb: string;
  features: string[];
  row: BillingRow | null;
  children: React.ReactNode;
}> = ({ icon, kind, blurb, features, row, children }) => (
  <Card variant="outlined" sx={{ borderColor: row ? 'success.main' : undefined }}>
    <CardContent>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          {icon}
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {PLAN_PRICES[kind].label}
          </Typography>
        </Stack>
        {row && <Chip size="small" color="success" label={statusLabel(row)} />}
      </Stack>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>
        {PLAN_PRICES[kind].price}
        <Typography component="span" variant="body2" color="textSecondary">
          {' '}
          / month
        </Typography>
      </Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        {blurb}
      </Typography>
      <Stack spacing={0.75} sx={{ mb: 3 }}>
        {features.map((f) => (
          <Stack key={f} direction="row" spacing={1} alignItems="center">
            <Check size={16} />
            <Typography variant="body2">{f}</Typography>
          </Stack>
        ))}
      </Stack>
      {children}
    </CardContent>
  </Card>
);

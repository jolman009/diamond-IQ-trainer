// Billing Edge Function: starts a Stripe Checkout for a plan, or opens the
// Stripe customer portal to change or cancel it.
//
// POST { action: 'checkout', plan: 'coach' | 'club', organizationId?, origin }
// POST { action: 'portal', plan: 'coach' | 'club', organizationId?, origin }
// -> { url }  (the app sends the browser there)
//
// Needs secrets: STRIPE_SECRET_KEY (test key: sk_test_...).
// Prices are found by lookup key; if they don't exist yet in this Stripe
// account they are created (Coach $9/month, Club $49/month).
//
// Deployed with verify_jwt = true: only signed-in users can call it.

import Stripe from 'npm:stripe@^22';
import { createClient } from 'npm:@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '');
const admin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false } },
);

const PLANS = {
  coach: { lookupKey: 'diq_coach_monthly', amount: 900, product: 'Diamond IQ Coach plan' },
  club: { lookupKey: 'diq_club_monthly', amount: 4900, product: 'Diamond IQ Club plan' },
} as const;
type Plan = keyof typeof PLANS;

// Pages Stripe may send people back to: the live site, Netlify deploy
// previews, and local development.
const ALLOWED_ORIGIN =
  /^(https:\/\/([a-z0-9-]+--)?diamondiq\.netlify\.app|http:\/\/localhost:\d+)$/;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

async function priceFor(plan: Plan): Promise<string> {
  const p = PLANS[plan];
  const found = await stripe.prices.list({ lookup_keys: [p.lookupKey], active: true, limit: 1 });
  if (found.data[0]) return found.data[0].id;
  const price = await stripe.prices.create({
    currency: 'usd',
    unit_amount: p.amount,
    recurring: { interval: 'month' },
    lookup_key: p.lookupKey,
    product_data: { name: p.product },
  });
  return price.id;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!Deno.env.get('STRIPE_SECRET_KEY')) {
    return json({ error: 'Billing is not set up yet (missing Stripe key).' }, 503);
  }

  // Who is asking.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = await admin.auth.getUser(token);
  const user = auth?.user;
  if (!user) return json({ error: 'Sign in first.' }, 401);

  let body: { action?: string; plan?: string; organizationId?: string; origin?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Bad request.' }, 400);
  }
  const action = body.action === 'portal' ? 'portal' : 'checkout';
  const plan = body.plan === 'club' ? 'club' : body.plan === 'coach' ? 'coach' : null;
  if (!plan) return json({ error: 'Pick a plan.' }, 400);
  const origin = body.origin ?? '';
  if (!ALLOWED_ORIGIN.test(origin)) return json({ error: 'Unknown site.' }, 400);

  // Who the plan is for, and may this user buy or manage it?
  let ownerKey: string;
  let orgId: string | null = null;
  if (plan === 'coach') {
    const { data: profile } = await admin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    if (!profile || !['coach', 'admin'].includes(profile.role)) {
      return json({ error: 'Only coaches can buy the coach plan.' }, 403);
    }
    ownerKey = `user:${user.id}`;
  } else {
    orgId = body.organizationId ?? null;
    if (!orgId) return json({ error: 'Pick a club.' }, 400);
    const { data: member } = await admin
      .from('organization_members')
      .select('role')
      .eq('organization_id', orgId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (member?.role !== 'admin') {
      return json({ error: 'Only club admins can manage the club plan.' }, 403);
    }
    ownerKey = `org:${orgId}`;
  }

  // One Stripe customer per coach or club.
  const { data: existing } = await admin
    .from('billing_customers')
    .select('stripe_customer_id')
    .eq('owner_key', ownerKey)
    .maybeSingle();
  let customerId = existing?.stripe_customer_id as string | undefined;

  if (action === 'portal') {
    if (!customerId) return json({ error: 'No billing to manage yet.' }, 404);
    const portal = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/billing`,
    });
    return json({ url: portal.url });
  }

  // Don't sell a second plan to someone who already has one.
  const ownerFilter = plan === 'coach' ? { col: 'user_id', val: user.id } : { col: 'organization_id', val: orgId };
  const { data: current } = await admin
    .from('subscriptions')
    .select('status')
    .eq('plan', plan)
    .eq(ownerFilter.col, ownerFilter.val)
    .in('status', ['active', 'trialing', 'past_due']);
  if (current && current.length > 0) {
    return json({ error: 'This plan is already active. Use Manage billing to change it.' }, 409);
  }

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      metadata: { owner_key: ownerKey },
    });
    customerId = customer.id;
    const { error } = await admin
      .from('billing_customers')
      .insert({ owner_key: ownerKey, stripe_customer_id: customerId });
    if (error) return json({ error: 'Could not save the customer.' }, 500);
  }

  const metadata = {
    plan,
    user_id: user.id,
    organization_id: orgId ?? '',
  };
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price: await priceFor(plan), quantity: 1 }],
    allow_promotion_codes: true,
    metadata,
    subscription_data: { metadata },
    success_url: `${origin}/billing?checkout=success`,
    cancel_url: `${origin}/billing?checkout=cancel`,
  });
  return json({ url: session.url });
});

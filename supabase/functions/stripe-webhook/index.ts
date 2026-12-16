// Stripe webhook: keeps public.subscriptions in step with Stripe.
//
// Stripe signs each request; we check the signature with
// STRIPE_WEBHOOK_SECRET (whsec_...), so this function is deployed with
// verify_jwt = false (Stripe has no Supabase login).
//
// Events to send from the Stripe dashboard:
//   checkout.session.completed
//   customer.subscription.created
//   customer.subscription.updated
//   customer.subscription.deleted

import Stripe from 'npm:stripe@^22';
import { createClient } from 'npm:@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '');
const cryptoProvider = Stripe.createSubtleCryptoProvider();
const admin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false } },
);

function periodEnd(sub: Stripe.Subscription): string | null {
  // Newer Stripe API versions keep the billing period on each item.
  const item = sub.items?.data?.[0] as { current_period_end?: number } | undefined;
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  const seconds = item?.current_period_end ?? legacy;
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

async function saveSubscription(sub: Stripe.Subscription) {
  const plan = sub.metadata?.plan;
  if (plan !== 'coach' && plan !== 'club') {
    console.log(`Skipping subscription ${sub.id}: not a Diamond IQ plan`);
    return;
  }
  const row = {
    stripe_subscription_id: sub.id,
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
    plan,
    user_id: sub.metadata.user_id || null,
    organization_id: sub.metadata.organization_id || null,
    status: sub.status,
    current_period_end: periodEnd(sub),
    cancel_at_period_end: sub.cancel_at_period_end || sub.cancel_at !== null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await admin.from('subscriptions').upsert(row);
  if (error) throw new Error(`Could not save subscription ${sub.id}: ${error.message}`);
  console.log(`Saved subscription ${sub.id} (${plan}, ${sub.status})`);
}

Deno.serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature');
  // The signature covers the raw body, so read it as text.
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature ?? '',
      Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '',
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    return new Response(`Webhook signature check failed: ${(err as Error).message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === 'subscription' && session.subscription) {
          const id = typeof session.subscription === 'string' ? session.subscription : session.subscription.id;
          await saveSubscription(await stripe.subscriptions.retrieve(id));
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        // Fetch the latest copy so events that arrive out of order can't
        // leave an old status behind.
        await saveSubscription(
          await stripe.subscriptions.retrieve((event.data.object as Stripe.Subscription).id),
        );
        break;
      default:
        break;
    }
  } catch (err) {
    console.error(err);
    // 500 makes Stripe retry later.
    return new Response('Error saving the event', { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});

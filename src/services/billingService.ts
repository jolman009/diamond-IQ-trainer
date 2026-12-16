/**
 * Billing Service
 *
 * Plans are sold through Stripe. The app never talks to Stripe directly:
 * the `billing` Edge Function starts a Checkout or opens the customer
 * portal and returns a URL to send the browser to. Stripe tells the
 * database about changes through the `stripe-webhook` Edge Function.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Database } from '@/types/supabase';

type Functions = Database['public']['Functions'];
export type MyPlan = Functions['get_my_plan']['Returns'][number];
export type BillingRow = Functions['get_my_billing']['Returns'][number];
export type PlanKind = 'coach' | 'club';

export const PLAN_PRICES: Record<PlanKind, { price: string; label: string }> = {
  coach: { price: '$9', label: 'Coach plan' },
  club: { price: '$49', label: 'Club plan' },
};

const notConfigured = 'Billing needs an online account (Supabase is not configured).';

export async function getMyPlan(): Promise<{ plan: MyPlan | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { plan: null, error: notConfigured };
  const { data, error } = await supabase.rpc('get_my_plan');
  if (error) return { plan: null, error: error.message };
  return { plan: data?.[0] ?? null, error: null };
}

export async function getMyBilling(): Promise<{ rows: BillingRow[]; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { rows: [], error: notConfigured };
  const { data, error } = await supabase.rpc('get_my_billing');
  if (error) return { rows: [], error: error.message };
  return { rows: data ?? [], error: null };
}

/** Is this Stripe status one that still gives access? (Matches the database.) */
export function isActiveStatus(status: string): boolean {
  return status === 'active' || status === 'trialing' || status === 'past_due';
}

/**
 * Ask the billing function for a Stripe page (checkout or portal) and return
 * its URL. The caller sends the browser there.
 */
export async function openBilling(
  action: 'checkout' | 'portal',
  plan: PlanKind,
  organizationId?: string
): Promise<{ url: string | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { url: null, error: notConfigured };
  type InvokeResult = {
    data: { url?: string; error?: string } | null;
    error: { message: string; context?: Response } | null;
  };
  const result = (await supabase.functions.invoke('billing', {
    body: { action, plan, organizationId, origin: window.location.origin },
  })) as InvokeResult;
  const { data, error } = result;
  if (error) {
    // The function's own message is in the response body.
    let message = error.message;
    const context = error.context;
    if (context && typeof context.json === 'function') {
      try {
        const body = (await context.json()) as { error?: string };
        if (body.error) message = body.error;
      } catch {
        // keep the generic message
      }
    }
    return { url: null, error: message };
  }
  if (!data?.url) return { url: null, error: data?.error ?? 'Billing did not answer.' };
  return { url: data.url, error: null };
}

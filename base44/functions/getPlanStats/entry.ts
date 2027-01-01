import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Returns counts of users by plan tier and how many have an active Stripe trial.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let me = null;
    try {
      me = await base44.auth.me();
    } catch (_) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!me || me.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Count users by plan from the User entity
    const users = await base44.asServiceRole.entities.User.list('-created_date', 1000);
    const counts = {
      total: users.length,
      free: 0,
      starter_weekly: 0,
      starter_monthly: 0,
      starter_annual: 0,
      pro_monthly: 0,
      pro_annual: 0,
      agency_monthly: 0,
      agency_annual: 0,
      agency_plus_monthly: 0,
      agency_plus_annual: 0,
      lifetime_pro: 0,
      lifetime_agency: 0,
      starter_total: 0,
      pro_total: 0,
      agency_total: 0,
    };
    for (const u of users) {
      const plan = u.plan || 'free';
      if (counts[plan] != null) counts[plan]++;
      else counts.free++;
      if (plan.startsWith('starter_')) counts.starter_total++;
      else if (plan.startsWith('pro_') || plan === 'lifetime_pro') counts.pro_total++;
      else if (plan.startsWith('agency_') || plan === 'lifetime_agency') counts.agency_total++;
    }

    // Count active trials in Stripe
    let active_trials = 0;
    try {
      const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
      const subs = await stripe.subscriptions.list({ status: 'trialing', limit: 100 });
      active_trials = subs.data.length;
    } catch (err) {
      console.error('Stripe trial fetch failed:', err.message);
    }

    return Response.json({ ...counts, active_trials });
  } catch (error) {
    console.error('getPlanStats error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});
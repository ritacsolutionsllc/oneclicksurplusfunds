import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Price IDs mapped to plan keys — must match lib/plan.js
const PRICE_TO_PLAN = {
  'price_1TZfvfGjV1Qo4p4LRYkolVHt': 'starter_weekly',
  'price_1TZfvfGjV1Qo4p4L3RqM9vVV': 'starter_monthly',
  'price_1TZfvfGjV1Qo4p4LhZL9QbBO': 'starter_annual',
  'price_1TZfvfGjV1Qo4p4LrCo3kKyZ': 'pro_monthly',
  'price_1TZfvfGjV1Qo4p4LVYaCt9JU': 'pro_annual',
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { price_id, success_url, cancel_url } = await req.json();
    if (!price_id || !PRICE_TO_PLAN[price_id]) {
      return Response.json({ error: 'Invalid price_id' }, { status: 400 });
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    const plan = PRICE_TO_PLAN[price_id];
    const isAnnual = plan.endsWith('_annual');
    const isProMonthly = plan === 'pro_monthly';
    // 14-day trial on Pro monthly, 7-day trial on annual plans, no trial otherwise.
    const trialDays = isProMonthly ? 14 : isAnnual ? 7 : 0;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: price_id, quantity: 1 }],
      customer_email: user.email,
      success_url: success_url || `${new URL(req.url).origin}/upgrade?status=success`,
      cancel_url: cancel_url || `${new URL(req.url).origin}/upgrade?status=cancelled`,
      metadata: {
        base44_app_id: Deno.env.get('BASE44_APP_ID'),
        user_email: user.email,
        plan,
      },
      subscription_data: {
        ...(trialDays > 0 ? { trial_period_days: trialDays } : {}),
        metadata: {
          base44_app_id: Deno.env.get('BASE44_APP_ID'),
          user_email: user.email,
          plan,
        },
      },
    });

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('createCheckoutSession error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
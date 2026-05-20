import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Price IDs mapped to plan keys — must match lib/plan.js
const PRICE_TO_PLAN = {
  'price_1TYxVrK4iX552AxTJ87uYllK': 'starter_weekly',
  'price_1TYxVrK4iX552AxTM1zl0qsa': 'starter_monthly',
  'price_1TYxVrK4iX552AxTgzy0oeBu': 'starter_annual',
  'price_1TYxVrK4iX552AxTqG65QRJw': 'pro_monthly',
  'price_1TYxVrK4iX552AxTtBqvtX6t': 'pro_annual',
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
        ...(isAnnual ? { trial_period_days: 7 } : {}),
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
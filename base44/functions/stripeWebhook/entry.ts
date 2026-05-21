import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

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
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    const signature = req.headers.get('stripe-signature');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    const body = await req.text();

    let event;
    if (webhookSecret && signature) {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } else {
      event = JSON.parse(body);
    }

    const updateUserPlan = async (email, plan) => {
      if (!email) return;
      const users = await base44.asServiceRole.entities.User.filter({ email });
      if (users.length > 0) {
        await base44.asServiceRole.entities.User.update(users[0].id, { plan });
        console.log(`Updated ${email} to plan: ${plan}`);
      } else {
        console.warn(`No user found for email: ${email}`);
      }
    };

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const email = session.customer_email || session.metadata?.user_email;
        const plan = session.metadata?.plan;
        await updateUserPlan(email, plan);
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.created': {
        const sub = event.data.object;
        const priceId = sub.items?.data?.[0]?.price?.id;
        const plan = PRICE_TO_PLAN[priceId];
        const email = sub.metadata?.user_email;
        if (sub.status === 'active' || sub.status === 'trialing') {
          await updateUserPlan(email, plan);
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        const email = sub.metadata?.user_email;
        await updateUserPlan(email, 'free');
        break;
      }
      default:
        console.log(`Unhandled event: ${event.type}`);
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('stripeWebhook error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
});
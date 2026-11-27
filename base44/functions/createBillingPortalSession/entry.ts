import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Return URL comes from the platform-set app URL header only — never from the request body.
function appOrigin(req: Request) {
  const raw = req.headers.get('X-Base44-App-Url');
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' ? u.origin : null;
  } catch (_) {
    return null;
  }
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // auth.me() throws for signed-out callers; that is a 401, not a server error.
    let user = null;
    try { user = await base44.auth.me(); } catch (_) { user = null; }
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

    const origin = appOrigin(req);
    if (!origin) {
      return Response.json({ error: 'Missing app URL' }, { status: 400 });
    }
    const returnUrl = `${origin}/billing`;

    // Find the user's Stripe customer id from their Subscription record.
    // Only rows that already carry a Stripe customer id matter — that predicate runs in the read.
    const subs = await base44.asServiceRole.entities.Subscription.filter({
      user_email: user.email,
      stripe_customer_id: { $ne: null },
    });
    let customerId = subs[0]?.stripe_customer_id || user.stripe_customer_id;
    if (!customerId) {
      // Fallback for customers whose Subscription record was never linked (e.g. paid before webhook hardening):
      // look the customer up by the AUTHENTICATED user's own email only.
      const found = await stripe.customers.list({ email: user.email, limit: 1 });
      customerId = found.data[0]?.id;
      if (customerId) {
        await base44.asServiceRole.entities.User.update(user.id, { stripe_customer_id: customerId }).catch(() => {});
      }
    }

    if (!customerId) {
      return Response.json({ error: 'No billing account found. Subscribe to a plan first.' }, { status: 404 });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('createBillingPortalSession error:', error?.message || error);
    return Response.json({ error: 'Could not open billing portal' }, { status: 500 });
  }
});
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Redirect targets must be on this app's own domains (no open redirect through Stripe).
const ALLOWED_HOSTS = ['oneclicksurplusfunds.com', 'www.oneclicksurplusfunds.com', 'oneclicksurplusfunds.base44.app'];
function isAllowedHost(h) {
  return ALLOWED_HOSTS.includes(h) || h.endsWith('.base44.app') || h === 'base44.com' || h.endsWith('.base44.com');
}
function safeUrl(raw, fallback) {
  if (!raw) return fallback;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && isAllowedHost(u.hostname) ? u.toString() : fallback;
  } catch (_) {
    return fallback;
  }
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

    let body = {};
    try { body = await req.json(); } catch { body = {}; }
    const returnUrl = safeUrl(body.return_url, 'https://oneclicksurplusfunds.com/billing');

    // Find the user's Stripe customer id from their Subscription record.
    const subs = await base44.asServiceRole.entities.Subscription.filter({ user_email: user.email });
    const customerId = subs?.[0]?.stripe_customer_id;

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
    return Response.json({ error: error.message }, { status: 500 });
  }
});
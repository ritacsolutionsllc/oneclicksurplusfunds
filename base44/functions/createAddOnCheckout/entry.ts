import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// One-time add-on purchase. The price comes from the AddOn record (service role),
// never from the browser. Fulfilment happens in stripeWebhook (metadata.product = "addon").

const PAID = /^(starter_|pro_|agency_|lifetime_)/;
const PRO = /^(pro_|agency_|lifetime_)/;
const AGENCY = /^(agency_|lifetime_agency$)/;

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return Response.json({ error: 'POST required' }, { status: 405 });
    const base44 = createClientFromRequest(req);
    let me: any = null;
    try { me = await base44.auth.me(); } catch (_) { /* signed out */ }
    if (!me) return Response.json({ error: 'Sign in required', code: 'AUTH_REQUIRED' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const slug = String(body.slug || '').toLowerCase();
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) return Response.json({ error: 'Invalid add-on' }, { status: 400 });
    const notes = String(body.notes || '').slice(0, 1000);

    const addon = (await base44.asServiceRole.entities.AddOn.filter({ slug, active: true }, 'sort_order', 1))[0];
    if (!addon || !(addon.price_cents > 0)) return Response.json({ error: 'This add-on is not available' }, { status: 404 });
    const plan = String(me.plan || '');
    const req_ = addon.requires_plan || 'any';
    if ((req_ === 'paid' && !PAID.test(plan)) || (req_ === 'pro' && !PRO.test(plan)) || (req_ === 'agency' && !AGENCY.test(plan))) {
      return Response.json({ error: `This add-on needs a ${req_} plan`, code: 'PLAN_REQUIRED' }, { status: 402 });
    }

    const appUrl = req.headers.get('X-Base44-App-Url') || 'https://surplusclickit.com';
    let origin: string;
    try {
      const u = new URL(appUrl);
      if (u.protocol !== 'https:') throw new Error('not https');
      origin = u.origin;
    } catch (_) {
      return Response.json({ error: 'Invalid app URL' }, { status: 400 });
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: addon.currency || 'usd',
          unit_amount: addon.price_cents,
          product_data: { name: addon.name, ...(addon.description ? { description: String(addon.description).slice(0, 500) } : {}) },
        },
      }],
      customer_email: me.email,
      success_url: `${origin}/add-ons?purchased=${encodeURIComponent(slug)}`,
      cancel_url: `${origin}/add-ons`,
      metadata: {
        base44_app_id: Deno.env.get('BASE44_APP_ID') || '',
        product: 'addon',
        addon_slug: slug,
        user_id: me.id,
        user_email: me.email,
        notes,
      },
    }, { idempotencyKey: `addon:${me.id}:${slug}:${Math.floor(Date.now() / 60000)}` });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error('createAddOnCheckout error:', error);
    return Response.json({ error: 'Could not start checkout' }, { status: 500 });
  }
});

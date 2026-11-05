import Stripe from 'npm:stripe@17.5.0';
// TEMPORARY read-only diagnostic. Token-gated. Returns no secrets. Deleted after use.
const TOKEN = '96cbe1281765036d94c709cf48a4984a';
const PRICE_IDS: string[] = ['price_1ThF5oGjV1Qo4p4LTSgY7bU4','price_1ThF5oGjV1Qo4p4L0N1CrZKI'];
const LOOKUP_KEYS: string[] = [];
async function getSecret(name: string) {
  try { const m: any = await import('base44:runtime'); const v = m.secrets?.get(name); if (v) return v; } catch (_) { /* old runtime */ }
  return Deno.env.get(name);
}
Deno.serve(async (req: Request) => {
  if (new URL(req.url).searchParams.get('t') !== TOKEN) return Response.json({ error: 'forbidden' }, { status: 403 });
  const out: any = {};
  try {
    const key = await getSecret('STRIPE_SECRET_KEY');
    out.secret_key_kind = key ? String(key).slice(0, 8) : null;
    const pk = await getSecret('STRIPE_PUBLISHABLE_KEY');
    out.publishable_key_kind = pk ? String(pk).slice(0, 8) : null;
    out.webhook_secret_present = !!(await getSecret('STRIPE_WEBHOOK_SECRET'));
    const stripe = new Stripe(key);
    try {
      const a = await stripe.accounts.retrieve();
      out.account = { id: a.id, charges_enabled: a.charges_enabled, payouts_enabled: a.payouts_enabled, details_submitted: a.details_submitted, country: a.country, requirements_currently_due: a.requirements?.currently_due?.length ?? null, disabled_reason: a.requirements?.disabled_reason ?? null };
    } catch (e) { out.account_error = String((e as any)?.message || e).slice(0, 160); }
    try {
      const eps = await stripe.webhookEndpoints.list({ limit: 100 });
      out.endpoints = eps.data.map((e) => ({ id: e.id, url: e.url, status: e.status, livemode: e.livemode, events: e.enabled_events }));
    } catch (e) { out.endpoints_error = String((e as any)?.message || e).slice(0, 160); }
    out.prices = [];
    for (const id of PRICE_IDS) {
      try { const p = await stripe.prices.retrieve(id); out.prices.push({ id, active: p.active, livemode: p.livemode, amount: p.unit_amount, currency: p.currency, interval: p.recurring?.interval ?? 'one_time' }); }
      catch (e) { out.prices.push({ id, error: String((e as any)?.message || e).slice(0, 100) }); }
    }
    if (LOOKUP_KEYS.length) {
      try { const l = await stripe.prices.list({ lookup_keys: LOOKUP_KEYS, limit: 20 }); out.lookup_prices = l.data.map((p) => ({ key: p.lookup_key, active: p.active, livemode: p.livemode, amount: p.unit_amount, interval: p.recurring?.interval })); }
      catch (e) { out.lookup_error = String((e as any)?.message || e).slice(0, 100); }
    }
  } catch (e) { out.fatal = String((e as any)?.message || e).slice(0, 200); }
  return Response.json(out);
});

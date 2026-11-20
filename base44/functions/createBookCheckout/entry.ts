import Stripe from 'npm:stripe@17.5.0';

const BOOK = { name: 'Surplus Funds Secrets (Digital PDF Edition)', amount: 1900, currency: 'usd' };

// The header is caller-supplied — never trust it for a redirect target.
const ALLOWED_HOSTS = new Set([
  'oneclicksurplusfunds.base44.app',
  'surplusclickit.com',
  'www.surplusclickit.com',
]);

function safeOrigin(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    return ALLOWED_HOSTS.has(url.hostname) ? url.origin : null;
  } catch (_) {
    return null;
  }
}

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const origin = safeOrigin(req.headers.get('X-Base44-App-Url') || '');
    if (!origin) return Response.json({ error: 'Invalid app URL' }, { status: 400 });

    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const appId = Deno.env.get('BASE44_APP_ID');
    if (!appId) {
      console.error('BASE44_APP_ID is not set');
      return Response.json({ error: 'Checkout is not configured' }, { status: 500 });
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: BOOK.currency,
          unit_amount: BOOK.amount,
          product_data: { name: BOOK.name },
        },
      }],
      ...(validEmail ? { customer_email: email, client_reference_id: email } : {}),
      success_url: `${origin}/book/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/book#buy`,
      metadata: {
        base44_app_id: appId,
        product: 'surplus_book',
        user_email: validEmail ? email : '',
      },
    }, {
      ...(validEmail
        ? { idempotencyKey: `book:${email}:${Math.floor(Date.now() / 600000)}` }
        : {}),
    });

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('createBookCheckout error:', error);
    return Response.json({ error: 'Could not start checkout' }, { status: 500 });
  }
}
import Stripe from 'npm:stripe@17.5.0';

const BOOK = { name: 'Surplus Funds Secrets (Digital PDF Edition)', amount: 1900, currency: 'usd' };

// Return URLs come from the platform-set app URL header only — never from the request body,
// Host or Origin — so a crafted request can never redirect a payer to another site.
// The header carries whichever domain served the request, so custom domains
// (oneclicksurplusfunds.com, oneclicksurplusfunds.online, surplusclickit.com) all work.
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

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const origin = appOrigin(req);
    if (!origin) {
      console.error('createBookCheckout: missing or invalid X-Base44-App-Url header');
      return Response.json({ error: 'Invalid app URL' }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const appId = Deno.env.get('BASE44_APP_ID');
    if (!appId) {
      console.error('createBookCheckout: BASE44_APP_ID is not set');
      return Response.json({ error: 'Checkout is not configured' }, { status: 500 });
    }
    const secretKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!secretKey) {
      console.error('createBookCheckout: STRIPE_SECRET_KEY is not set');
      return Response.json({ error: 'Checkout is not configured' }, { status: 500 });
    }

    const stripe = new Stripe(secretKey);

    // stripe-node only treats the 2nd argument as options when it is a real options hash;
    // an empty {} is rejected as "Unknown arguments". Always pass a non-empty key.
    // The origin host is part of the key so a session cached for one domain can never be
    // replayed for a click on another domain and return the buyer to the wrong site.
    const originHost = new URL(origin).host;
    const idempotencyKey = validEmail
      ? `book:${originHost}:${email}:${Math.floor(Date.now() / 600000)}`
      : `book:anon:${originHost}:${crypto.randomUUID()}`;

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
    }, { idempotencyKey });

    if (!session?.url) {
      console.error(`createBookCheckout: session ${session?.id || 'unknown'} returned no URL`);
      return Response.json({ error: 'Could not start checkout' }, { status: 502 });
    }

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('createBookCheckout error:', error);
    return Response.json({ error: 'Could not start checkout' }, { status: 500 });
  }
}
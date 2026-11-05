import Stripe from 'npm:stripe@17.5.0';

// Server-owned catalog: the browser can never choose the price.
const BOOK = { name: 'Surplus Funds Secrets (Digital PDF Edition)', amount: 1900, currency: 'usd' };

export default async function (req: Request): Promise<Response> {
  try {
    const appUrl = req.headers.get('X-Base44-App-Url');
    if (!appUrl) return Response.json({ error: 'Missing app URL' }, { status: 400 });
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    let origin: string;
    try {
      const u = new URL(appUrl);
      if (u.protocol !== 'https:') return Response.json({ error: 'Invalid app URL' }, { status: 400 });
      origin = u.origin;
    } catch (_) {
      return Response.json({ error: 'Invalid app URL' }, { status: 400 });
    }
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
      ...(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { customer_email: email } : {}),
      success_url: `${origin}/book/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/book#buy`,
      metadata: { base44_app_id: Deno.env.get('BASE44_APP_ID'), product: 'surplus_book' },
    });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error('createBookCheckout error:', error);
    return Response.json({ error: 'Could not start checkout' }, { status: 500 });
  }
}
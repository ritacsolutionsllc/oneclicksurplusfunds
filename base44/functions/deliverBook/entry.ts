import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import Stripe from 'npm:stripe@17.5.0';

const BOOK_FILE_URI = 'mp/private/6a0cd5df6d5ee52a95407a7e/3a01bb2cd_surplus-funds-book.pdf';

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const { session_id } = await req.json().catch(() => ({}));
    if (!session_id || typeof session_id !== 'string' || !session_id.startsWith('cs_')) {
      return Response.json({ error: 'session_id is required' }, { status: 400 });
    }
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    // Payment is verified directly with Stripe, never trusted from the browser redirect.
    const session = await stripe.checkout.sessions.retrieve(session_id).catch(() => null);
    if (!session) return Response.json({ error: 'Order not found' }, { status: 404 });
    const valid = session.payment_status === 'paid'
      && session.metadata?.product === 'surplus_book'
      && session.metadata?.base44_app_id === Deno.env.get('BASE44_APP_ID');
    if (!valid) return Response.json({ error: 'Payment not confirmed yet' }, { status: 402 });

    const email = String(session.customer_details?.email || session.customer_email || '').toLowerCase();
    if (email) {
      const { items } = await base44.asServiceRole.entities.BookLead.filter({ email }, { limit: 1 });
      const patch = { status: 'purchased', purchased_at: new Date().toISOString(), stripe_session_id: session.id };
      if (items.length > 0) {
        if (items[0].stripe_session_id !== session.id) await base44.asServiceRole.entities.BookLead.update(items[0].id, patch);
      } else {
        await base44.asServiceRole.entities.BookLead.create({ name: session.customer_details?.name || '', email, source: 'book_purchase', ...patch });
      }
    }
    const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: BOOK_FILE_URI, expires_in: 900 });
    return Response.json({ download_url: signed_url });
  } catch (error) {
    console.error('deliverBook error:', error);
    return Response.json({ error: 'Could not prepare your download' }, { status: 500 });
  }
}
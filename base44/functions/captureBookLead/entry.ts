import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { consumeRateLimit, clientIp } from '../../shared/throttle.ts';

const SAMPLE_URL = 'https://media.base44.com/files/public/6a0cd5df6d5ee52a95407a7e/45bbbfbd9_surplus-funds-for-dummies-FREE-SAMPLE.pdf';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const phone = String(body.phone || '').trim().slice(0, 40);
    if (!name || !EMAIL_RE.test(email)) {
      return Response.json({ error: 'Name and a valid email are required.' }, { status: 400 });
    }

    // Public endpoint: throttle before any write or email so a script cannot use it
    // to fire the welcome email at thousands of arbitrary addresses. Per-IP where the
    // edge forwards one, plus a global cap as the backstop.
    const ip = clientIp(req);
    if (ip && !(await consumeRateLimit(base44, `booklead:ip:${ip}`, 5, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many submissions. Please try again later.' }, { status: 429 });
    }
    if (!(await consumeRateLimit(base44, 'booklead:all', 100, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many submissions. Please try again later.' }, { status: 429 });
    }

    // Public lead capture: write-only. Existing records are never returned, never
    // overwritten (a caller must not be able to rewrite another lead's contact
    // details), and never emailed a second time.
    const { items } = await base44.asServiceRole.entities.BookLead.filter({ email }, { limit: 1 });
    if (items.length > 0) {
      return Response.json({ ok: true, sample_url: SAMPLE_URL, already_registered: true });
    }

    await base44.asServiceRole.entities.BookLead.create({ name, email, phone, source: 'book_free_chapter', status: 'lead' });

    // Send the welcome email to a newly captured lead. Failures (e.g. an unsubscribed
    // or non-deliverable address) are logged and never block lead capture.
    try {
      await base44.asServiceRole.integrations.Core.SendEmail({
        to: email,
        template_name: 'BookLeadWelcome',
        category: 'marketing',
        variables: { first_name: name.split(' ')[0] || 'there', cta_url: SAMPLE_URL },
      });
    } catch (mailErr) {
      console.error('BookLead welcome email failed:', mailErr?.message || mailErr);
    }

    return Response.json({ ok: true, sample_url: SAMPLE_URL });
  } catch (error) {
    console.error('captureBookLead error:', error);
    return Response.json({ error: 'Could not save your details. Please try again.' }, { status: 500 });
  }
}
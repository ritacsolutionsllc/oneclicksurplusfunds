import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const SAMPLE_URL = 'https://media.base44.com/files/public/6a0cd5df6d5ee52a95407a7e/45bbbfbd9_surplus-funds-for-dummies-FREE-SAMPLE.pdf';

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const phone = String(body.phone || '').trim().slice(0, 40);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: 'Name and a valid email are required.' }, { status: 400 });
    }
    // Public lead capture: write-only. Existing records are never returned to the caller.
    const { items } = await base44.asServiceRole.entities.BookLead.filter({ email }, { limit: 1 });
    if (items.length > 0) {
      await base44.asServiceRole.entities.BookLead.update(items[0].id, { name, ...(phone ? { phone } : {}) });
    } else {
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
    }
    return Response.json({ ok: true, sample_url: SAMPLE_URL });
  } catch (error) {
    console.error('captureBookLead error:', error);
    return Response.json({ error: 'Could not save your details. Please try again.' }, { status: 500 });
  }
}
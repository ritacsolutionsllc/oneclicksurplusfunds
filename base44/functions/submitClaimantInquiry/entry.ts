import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { consumeRateLimit, clientIp } from '../../shared/throttle.ts';

// Public (unauthenticated) intake for the Claimant Portal acquisition page.
// A visitor who found (or searched for) surplus funds on their parcel submits
// contact info; we capture it as an inbound Claimant lead for the team to triage.
//
// Because this is a public endpoint that writes to the ops CRM with the service
// role, it is throttled and length-capped the same way captureBookLead is: a
// script must not be able to flood the claimant queue with junk records.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const full_name = (body?.full_name || '').toString().trim().slice(0, 120);
    const email = (body?.email || '').toString().trim().toLowerCase().slice(0, 200);
    const parcel_id = (body?.parcel_id || '').toString().trim().slice(0, 40);
    if (!full_name || !parcel_id || !EMAIL_RE.test(email)) {
      return Response.json({ error: 'Name, a valid email, and parcel ID are required' }, { status: 400 });
    }
    const phone = (body?.phone || '').toString().trim().slice(0, 40);
    const lead_id = (body?.lead_id || '').toString().trim().slice(0, 64) || null;

    // Only primitives survive from the caller-supplied match summary; it is written
    // into internal notes, so it must not be able to carry unbounded content.
    const raw = body?.matched && typeof body.matched === 'object' ? body.matched : null;
    const amount = raw ? Number(raw.surplus_amount) || 0 : 0;
    const countyName = raw ? String(raw.county_name || '').slice(0, 120) : '';
    const matched = raw && (amount > 0 || countyName)
      ? {
          surplus_amount: amount,
          county_name: countyName,
          state: String(raw.state || '').slice(0, 40),
          deadline_date: String(raw.deadline_date || '').slice(0, 40),
        }
      : null;

    // Throttle before the service-role write: per-IP where the edge forwards one,
    // plus a global cap as the backstop.
    const ip = clientIp(req);
    if (ip && !(await consumeRateLimit(base44, `claimantinq:ip:${ip}`, 5, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many submissions. Please try again later.' }, { status: 429 });
    }
    if (!(await consumeRateLimit(base44, 'claimantinq:all', 100, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many submissions. Please try again later.' }, { status: 429 });
    }

    const parts = full_name.split(' ').filter(Boolean);
    const noteLines = [
      'Inbound inquiry from Claimant Portal lookup.',
      `Parcel ID: ${parcel_id}`,
      matched
        ? `Matched surplus: $${Number(matched.surplus_amount || 0).toLocaleString()} in ${matched.county_name || ''}, ${matched.state || ''}`
        : 'No match found in our records — follow up to research manually.',
    ];
    if (matched?.deadline_date) noteLines.push(`County deadline: ${matched.deadline_date}`);

    const claimant = await base44.asServiceRole.entities.Claimant.create({
      full_name,
      first_name: parts[0] || full_name,
      last_name: parts.slice(1).join(' '),
      email,
      phone: phone || undefined,
      claimant_type: 'individual',
      claimant_role: 'owner',
      status: 'active',
      lead_source: 'claimant_portal_lookup',
      lead_id: lead_id || undefined,
      notes: noteLines.join('\n'),
      internal_tags: ['portal_inquiry', matched ? 'matched_surplus' : 'no_match'],
    });

    return Response.json({ ok: true, claimant_id: claimant.id });
  } catch (error) {
    console.error('submitClaimantInquiry error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
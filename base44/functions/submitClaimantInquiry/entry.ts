import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Public (unauthenticated) intake for the Claimant Portal acquisition page.
// A visitor who found (or searched for) surplus funds on their parcel submits
// contact info; we capture it as an inbound Claimant lead for the team to triage.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const full_name = (body?.full_name || '').toString().trim();
    const email = (body?.email || '').toString().trim();
    const parcel_id = (body?.parcel_id || '').toString().trim();
    if (!full_name || !email || !parcel_id) {
      return Response.json({ error: 'Name, email, and parcel ID are required' }, { status: 400 });
    }
    const phone = (body?.phone || '').toString().trim();
    const lead_id = body?.lead_id || null;
    const matched = body?.matched || null;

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
    return Response.json({ error: error.message }, { status: 500 });
  }
}
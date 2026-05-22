import { base44 } from '@/api/base44Client';
import { logActivity } from '@/lib/activityLogger';

/**
 * Turn a normalized OSINT result into a flat claimant-style payload.
 */
export function resultToClaimantPayload(result) {
  const current = result.addresses?.find((a) => a.type === 'current') || result.addresses?.[0] || {};
  return {
    full_name: result.name,
    phone: result.phones?.[0]?.value,
    alt_phone: result.phones?.[1]?.value,
    email: result.emails?.[0]?.value,
    address: current.line1,
    city: current.city,
    state: current.state,
    zip: current.postalCode,
    skip_traced: true,
    verified: result.confidence === 'high',
    skip_trace_source: 'Enformion',
  };
}

/** A short one-line summary safe for notes / activity body. */
export function resultSummary(result) {
  const current = result.addresses?.find((a) => a.type === 'current') || result.addresses?.[0] || {};
  const parts = [
    result.name,
    result.phones?.[0]?.value,
    result.emails?.[0]?.value,
    [current.city, current.state].filter(Boolean).join(', '),
    `confidence: ${result.confidence || 'unknown'}`,
  ].filter(Boolean);
  return parts.join(' · ');
}

/** Attach to a lead: append to notes, link claimant, log Activity. */
export async function attachResultToLead({ lead, result, user }) {
  const payload = resultToClaimantPayload(result);
  const claimant = await base44.entities.Claimant.create({ ...payload, lead_id: lead.id });

  const newNote = `[OSINT] ${resultSummary(result)}`;
  const existing = lead.notes ? `${lead.notes}\n${newNote}` : newNote;
  await base44.entities.SurplusLead.update(lead.id, { notes: existing, enriched: true });
  return { claimant };
}

/** Attach to a claim: link claimant, log Activity on the claim's timeline. */
export async function attachResultToClaim({ claim, result, user }) {
  const payload = resultToClaimantPayload(result);
  const claimant = await base44.entities.Claimant.create(payload);
  await base44.entities.Claim.update(claim.id, { claimant_id: claimant.id });

  await logActivity({
    claim_id: claim.id,
    activity_type: 'osint_lookup',
    summary: `OSINT result attached: ${result.name}`,
    body: resultSummary(result),
    meta: { claimant_id: claimant.id, confidence: result.confidence, provider: 'enformion' },
    actor_email: user?.email,
    actor_name: user?.full_name,
  });
  return { claimant };
}

/** Save as standalone claimant (no lead/claim link). */
export async function saveResultAsClaimant({ result }) {
  const payload = resultToClaimantPayload(result);
  return base44.entities.Claimant.create(payload);
}
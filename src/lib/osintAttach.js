import { base44 } from '@/api/base44Client';
import { logActivity } from '@/lib/activityLogger';

/**
 * Slice 6B — granular OSINT attach.
 *
 * Callers pass a `selection` describing which result fields to save:
 *   {
 *     phones:    [{ value, line_type }],
 *     emails:    [{ value }],
 *     addresses: [{ line1, city, state, postalCode, type }],
 *   }
 *
 * Attachers MERGE rather than overwrite — they only fill empty fields on the
 * target record so existing user-entered data is never destroyed. Extra
 * phones / emails / addresses are appended into the `notes` field with a
 * timestamped OSINT block (single source of truth, easy to audit).
 */

// --- helpers ----------------------------------------------------------------

function pickPrimary(items = []) {
  return items[0] || null;
}

function pickPrimaryAddress(addresses = []) {
  return addresses.find((a) => a.type === 'current') || addresses[0] || null;
}

function osintNoteBlock({ result, selection }) {
  const lines = [`[OSINT] ${new Date().toLocaleDateString()} — ${result.name} (confidence: ${result.confidence || 'unknown'})`];
  selection.phones?.forEach((p) => lines.push(`  • phone: ${p.value}${p.line_type ? ` (${p.line_type})` : ''}`));
  selection.emails?.forEach((e) => lines.push(`  • email: ${e.value}`));
  selection.addresses?.forEach((a) => lines.push(`  • address: ${[a.line1, a.city, a.state, a.postalCode].filter(Boolean).join(', ')}`));
  if (result.relatives?.length) lines.push(`  • relatives: ${result.relatives.slice(0, 3).join(', ')}`);
  return lines.join('\n');
}

function appendNotes(existing, block) {
  return existing ? `${existing}\n\n${block}` : block;
}

/** Selection summary used in toasts + Activity. */
export function selectionSummary(selection) {
  const parts = [];
  if (selection.phones?.length) parts.push(`${selection.phones.length} phone${selection.phones.length > 1 ? 's' : ''}`);
  if (selection.emails?.length) parts.push(`${selection.emails.length} email${selection.emails.length > 1 ? 's' : ''}`);
  if (selection.addresses?.length) parts.push(`${selection.addresses.length} address${selection.addresses.length > 1 ? 'es' : ''}`);
  return parts.length ? parts.join(' · ') : 'no fields selected';
}

/**
 * Returns a research-completeness object derived from the selection + existing
 * record. Booleans only — easy to render as a checklist downstream.
 */
export function buildCompleteness({ existing = {}, selection = {} }) {
  const hasPhone = !!(existing.phone || selection.phones?.length);
  const hasEmail = !!(existing.email || selection.emails?.length);
  const hasAddress = !!(existing.address || selection.addresses?.length);
  const score = [hasPhone, hasEmail, hasAddress].filter(Boolean).length; // 0-3
  return {
    phone: hasPhone,
    email: hasEmail,
    address: hasAddress,
    score,
    updated_at: new Date().toISOString(),
  };
}

// --- attachers --------------------------------------------------------------

/** Save as a brand new claimant using the selection. */
export async function saveResultAsClaimant({ result, selection }) {
  const primaryPhone = pickPrimary(selection.phones);
  const primaryEmail = pickPrimary(selection.emails);
  const primaryAddr = pickPrimaryAddress(selection.addresses);

  const payload = {
    full_name: result.name,
    phone: primaryPhone?.value,
    alt_phone: selection.phones?.[1]?.value,
    email: primaryEmail?.value,
    address: primaryAddr?.line1,
    city: primaryAddr?.city,
    state: primaryAddr?.state,
    zip: primaryAddr?.postalCode,
    skip_traced: true,
    verified: result.confidence === 'high',
    skip_trace_source: 'Enformion',
    notes: osintNoteBlock({ result, selection }),
  };
  return base44.entities.Claimant.create(payload);
}

/**
 * Attach OSINT data to an existing LEAD:
 *  - create a claimant linked to the lead (using selection)
 *  - append an OSINT block to the lead's notes
 *  - flip lead.enriched = true
 */
export async function attachResultToLead({ lead, result, selection, user }) {
  const primaryPhone = pickPrimary(selection.phones);
  const primaryEmail = pickPrimary(selection.emails);
  const primaryAddr = pickPrimaryAddress(selection.addresses);

  const claimant = await base44.entities.Claimant.create({
    full_name: result.name,
    phone: primaryPhone?.value,
    alt_phone: selection.phones?.[1]?.value,
    email: primaryEmail?.value,
    address: primaryAddr?.line1,
    city: primaryAddr?.city,
    state: primaryAddr?.state,
    zip: primaryAddr?.postalCode,
    lead_id: lead.id,
    skip_traced: true,
    verified: result.confidence === 'high',
    skip_trace_source: 'Enformion',
  });

  await base44.entities.SurplusLead.update(lead.id, {
    notes: appendNotes(lead.notes, osintNoteBlock({ result, selection })),
    enriched: true,
  });

  return { claimant };
}

/**
 * Attach OSINT data to an existing CLAIM:
 *  - create/update claimant (only fills empty fields on existing if linked)
 *  - link claim.claimant_id
 *  - append OSINT block into claim.notes (preserving user notes)
 *  - log a rich Activity entry with the selection metadata
 */
export async function attachResultToClaim({ claim, result, selection, user }) {
  const primaryPhone = pickPrimary(selection.phones);
  const primaryEmail = pickPrimary(selection.emails);
  const primaryAddr = pickPrimaryAddress(selection.addresses);

  let claimant;
  if (claim.claimant_id) {
    // Merge into existing claimant — only fill blanks, never overwrite.
    const existing = await base44.entities.Claimant.get(claim.claimant_id).catch(() => null);
    if (existing) {
      const merged = {
        phone: existing.phone || primaryPhone?.value,
        alt_phone: existing.alt_phone || selection.phones?.[1]?.value || (existing.phone ? primaryPhone?.value : undefined),
        email: existing.email || primaryEmail?.value,
        address: existing.address || primaryAddr?.line1,
        city: existing.city || primaryAddr?.city,
        state: existing.state || primaryAddr?.state,
        zip: existing.zip || primaryAddr?.postalCode,
        skip_traced: true,
        verified: existing.verified || result.confidence === 'high',
        skip_trace_source: existing.skip_trace_source || 'Enformion',
      };
      claimant = await base44.entities.Claimant.update(existing.id, merged);
    }
  }

  if (!claimant) {
    claimant = await base44.entities.Claimant.create({
      full_name: result.name,
      phone: primaryPhone?.value,
      alt_phone: selection.phones?.[1]?.value,
      email: primaryEmail?.value,
      address: primaryAddr?.line1,
      city: primaryAddr?.city,
      state: primaryAddr?.state,
      zip: primaryAddr?.postalCode,
      skip_traced: true,
      verified: result.confidence === 'high',
      skip_trace_source: 'Enformion',
    });
    await base44.entities.Claim.update(claim.id, { claimant_id: claimant.id });
  }

  // Append OSINT block to claim notes (preserves user notes).
  await base44.entities.Claim.update(claim.id, {
    notes: appendNotes(claim.notes, osintNoteBlock({ result, selection })),
  });

  // Rich Activity entry — captures what was saved.
  await logActivity({
    claim_id: claim.id,
    contact_id: claimant?.id || null,
    activity_type: 'osint_lookup',
    summary: `OSINT attached to claim: ${selectionSummary(selection)}`,
    body: osintNoteBlock({ result, selection }),
    meta: {
      provider: 'enformion',
      confidence: result.confidence,
      phones_saved: selection.phones?.length || 0,
      emails_saved: selection.emails?.length || 0,
      addresses_saved: selection.addresses?.length || 0,
      claimant_id: claimant?.id,
    },
    actor_email: user?.email,
    actor_name: user?.full_name,
  });

  return { claimant };
}
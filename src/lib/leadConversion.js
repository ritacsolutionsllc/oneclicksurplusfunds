import { base44 } from '@/api/base44Client';
import { buildSeedDocs } from '@/lib/documentSeeds';
import { logActivity } from '@/lib/activityLogger';

// Starter tasks for a freshly-converted claim. Keeps the intake stage actionable.
const STARTER_TASKS = [
  { title: 'Verify surplus amount on the official county list', type: 'research' },
  { title: 'Pull parcel & assessor record', type: 'research' },
  { title: 'Run OSINT on the owner of record', type: 'research' },
  { title: 'Make first outreach attempt (call/letter)', type: 'contact' },
  { title: 'Prepare fee agreement for signature', type: 'document' },
];

/**
 * Convert a SurplusLead into a fully-seeded Claim:
 *   - Creates Claim (pre-filled from lead + county)
 *   - Creates / links a Claimant
 *   - Seeds starter Tasks
 *   - Seeds required ClaimDocuments (county-aware)
 *   - Marks the lead as `claimed` (admins only: the lead pool is shared by all customers)
 *   - Logs every step into Activity so the Timeline is populated on day one
 *
 * @param {object} args
 * @param {object} args.lead              - SurplusLead record
 * @param {object} args.county            - County record (or null)
 * @param {object} args.overrides         - User-editable fields from the dialog
 * @param {object} args.user              - Current user (for actor stamping)
 * @returns {{ claim: object, claimant: object, taskCount: number, docCount: number }}
 */
export async function convertLeadToClaim({ lead, county, overrides = {}, user }) {
  const actor = { actor_email: user?.email, actor_name: user?.full_name };

  // A lead already in this user's workspace opens the existing claim instead of a duplicate.
  if (user?.id) {
    const mine = await base44.entities.Claim.filter({ lead_id: lead.id, created_by_id: user.id }, '-created_date', 1);
    if (mine[0]) return { claim: mine[0], claimant: null, taskCount: 0, docCount: 0, existing: true };
  }

  // 1. Claim
  const claim = await base44.entities.Claim.create({
    county_name: county?.name || overrides.county_name || lead.county_name || '',
    county_slug: lead.county_slug || county?.slug || null,
    state: county?.state || overrides.state || lead.state || '',
    owner_name: overrides.owner_name || lead.owner_name || '',
    property_addr: overrides.property_addr || lead.property_addr || '',
    parcel_id: overrides.parcel_id || lead.parcel_id || '',
    amount: overrides.amount ?? lead.surplus_amount ?? null,
    deadline_date: overrides.deadline_date || lead.deadline_date || null,
    claim_stage: 'new_intake',
    priority: overrides.priority || 'medium',
    lead_id: lead.id,
    notes: overrides.notes || lead.notes || '',
    description: `Converted from lead · ${lead.owner_name || ''} · ${county?.name || ''}`.slice(0, 1000),
  });

  await logActivity({
    claim_id: claim.id,
    activity_type: 'system',
    summary: `Claim created from lead${county?.name ? ` (${county.name})` : ''}`,
    meta: { lead_id: lead.id, county_slug: lead.county_slug },
    ...actor,
  });

  // 2. Claimant (only if we have a name)
  let claimant = null;
  const ownerName = overrides.owner_name || lead.owner_name;
  if (ownerName) {
    claimant = await base44.entities.Claimant.create({
      full_name: ownerName,
      lead_id: lead.id,
      relationship: 'owner',
    });
    await base44.entities.Claim.update(claim.id, { claimant_id: claimant.id });
    await logActivity({
      claim_id: claim.id,
      activity_type: 'system',
      summary: `Claimant linked: ${ownerName}`,
      meta: { claimant_id: claimant.id, relationship: 'owner' },
      ...actor,
    });
  }

  // 3. Starter tasks
  let taskCount = 0;
  if (overrides.seedTasks !== false) {
    for (const t of STARTER_TASKS) {
      await base44.entities.Task.create({
        claim_id: claim.id,
        title: t.title,
        type: t.type,
        priority: 'medium',
      });
      taskCount++;
    }
    await logActivity({
      claim_id: claim.id,
      activity_type: 'task_created',
      summary: `Seeded ${taskCount} starter task${taskCount === 1 ? '' : 's'}`,
      meta: { count: taskCount },
      ...actor,
    });
  }

  // 4. Required documents (reuse the same county-driven logic as ClaimDocumentsPanel)
  let docCount = 0;
  if (overrides.seedDocs !== false) {
    const seeds = buildSeedDocs(county);
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      await base44.entities.ClaimDocument.create({
        claim_id: claim.id,
        name: s.name,
        kind: s.kind || 'other',
        status: 'missing',
        required: true,
        source: s.source || 'manual',
        order: i,
      });
      docCount++;
    }
    if (docCount > 0) {
      await base44.entities.Claim.update(claim.id, { missing_docs_count: docCount });
      await logActivity({
        claim_id: claim.id,
        activity_type: 'system',
        summary: `Seeded ${docCount} required document${docCount === 1 ? '' : 's'}${county?.recommended_docs ? ' from county rules' : ' from template'}`,
        meta: { count: docCount, source: county?.recommended_docs ? 'county_rule' : 'template' },
        ...actor,
      });
    }
  }

  // 5. The lead pool is shared, so only admins may change a lead's status.
  if (user?.role === 'admin') await base44.entities.SurplusLead.update(lead.id, { status: 'claimed' });

  return { claim, claimant, taskCount, docCount };
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Triggered by the "Claim Stage Change Alert" automation whenever a claim's
// claim_stage changes. Emails the claim owner so stakeholders stay informed
// without manual notifications.

const STAGE_LABEL = {
  new_intake: 'New Intake',
  claimant_qualified: 'Claimant Qualified',
  county_selected: 'County Selected',
  requirements_generated: 'Requirements Generated',
  docs_in_progress: 'Documents In Progress',
  docs_ready: 'Documents Ready',
  packet_generated: 'Packet Generated',
  sent_for_signature: 'Sent for Signature',
  ready_to_submit: 'Ready to Submit',
  submitted_to_county: 'Submitted to County',
  county_review: 'County Review',
  county_info_requested: 'County Requested Info',
  approved: 'Approved',
  denied: 'Denied',
  payment_pending: 'Payment Pending',
  paid: 'Paid',
  closed: 'Closed',
  expired: 'Expired',
  // legacy
  intake: 'Intake',
  researching: 'Researching',
  outreach: 'Outreach',
  packet_prep: 'Packet Prep',
  submitted: 'Submitted',
  awaiting_response: 'Awaiting Response',
  closed_lost: 'Closed (Lost)',
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const payload = await req.json();

    const { event, payload_too_large } = payload;
    let { data, old_data } = payload;

    if (payload_too_large && event?.entity_id) {
      data = await base44.asServiceRole.entities.Claim.get(event.entity_id);
      old_data = null;
    }
    if (!data) return Response.json({ skipped: 'no claim data' });

    const newStage = data.claim_stage;
    const oldStage = old_data?.claim_stage;
    if (!newStage || newStage === oldStage) {
      return Response.json({ skipped: 'stage unchanged' });
    }

    // Mail the account that created the claim. user_id can be edited by the customer, so it is
    // only a fallback, and only when it is the email of a real account.
    const users = base44.asServiceRole.entities.User;
    let owner = data.created_by_id ? (await users.filter({ id: data.created_by_id }))[0] : null;
    if (!owner && typeof data.user_id === 'string' && data.user_id.includes('@')) {
      owner = (await users.filter({ email: data.user_id }))[0];
    }
    const recipient = owner?.email || null;
    if (!recipient) return Response.json({ skipped: 'no recipient email found' });

    const oldLabel = oldStage ? (STAGE_LABEL[oldStage] || oldStage) : 'previous stage';
    const newLabel = STAGE_LABEL[newStage] || newStage;
    const claimName = `${data.owner_name || 'Unknown claimant'} — ${[data.county_name, data.state].filter(Boolean).join(', ')}`;
    const amount = data.amount ? `$${Number(data.amount).toLocaleString()}` : 'N/A';

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: recipient,
      from_name: 'OneClickSurplusFunds',
      subject: `Claim update: ${data.owner_name || 'Claim'} moved to ${newLabel}`,
      body:
`Your claim just moved to a new stage.

Claim: ${claimName}
Surplus amount: ${amount}
Stage: ${oldLabel} → ${newLabel}
${data.next_action ? `Next action: ${data.next_action}\n` : ''}${data.deadline_date ? `Deadline: ${data.deadline_date}\n` : ''}
View the claim in your workspace for full details.

— OneClickSurplusFunds`,
    });

    console.log(`Stage alert sent for claim ${event?.entity_id}: ${oldStage} → ${newStage}`);
    return Response.json({ sent: true, from: oldStage, to_stage: newStage });
  } catch (error) {
    console.error('sendStageChangeAlert error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
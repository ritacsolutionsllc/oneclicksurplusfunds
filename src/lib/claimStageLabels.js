// Centralized stage + priority labels for the 18-stage surplus funds CRM pipeline.

export const CLAIM_STAGES = [
  { value: 'new_intake',            label: 'New Intake' },
  { value: 'claimant_qualified',    label: 'Claimant Qualified' },
  { value: 'county_selected',       label: 'County Selected' },
  { value: 'requirements_generated',label: 'Requirements Generated' },
  { value: 'docs_in_progress',      label: 'Docs In Progress' },
  { value: 'docs_ready',            label: 'Docs Ready' },
  { value: 'packet_generated',      label: 'Packet Generated' },
  { value: 'sent_for_signature',    label: 'Sent for Signature' },
  { value: 'ready_to_submit',       label: 'Ready to Submit' },
  { value: 'submitted_to_county',   label: 'Submitted to County' },
  { value: 'county_review',         label: 'County Review' },
  { value: 'county_info_requested', label: 'County Info Requested' },
  { value: 'approved',              label: 'Approved' },
  { value: 'denied',                label: 'Denied' },
  { value: 'payment_pending',       label: 'Payment Pending' },
  { value: 'paid',                  label: 'Paid' },
  { value: 'closed',                label: 'Closed' },
  { value: 'expired',               label: 'Expired / Abandoned' },
];

export const CLAIM_STAGE_LABEL = Object.fromEntries(
  CLAIM_STAGES.map((s) => [s.value, s.label])
);

// Stage groups for visual pipeline / color coding
export const STAGE_GROUPS = {
  intake:     ['new_intake', 'claimant_qualified', 'county_selected'],
  prep:       ['requirements_generated', 'docs_in_progress', 'docs_ready', 'packet_generated', 'sent_for_signature'],
  submission: ['ready_to_submit', 'submitted_to_county', 'county_review', 'county_info_requested'],
  resolution: ['approved', 'denied', 'payment_pending', 'paid', 'closed', 'expired'],
};

export function getStageGroup(stage) {
  for (const [group, stages] of Object.entries(STAGE_GROUPS)) {
    if (stages.includes(stage)) return group;
  }
  return 'intake';
}

export const STAGE_GROUP_COLORS = {
  intake:     { bg: 'bg-info-soft',    text: 'text-info',    border: 'border-info-soft' },
  prep:       { bg: 'bg-new-soft',     text: 'text-status-new', border: 'border-new-soft' },
  submission: { bg: 'bg-warning-soft', text: 'text-warning', border: 'border-warning-soft' },
  resolution: { bg: 'bg-success-soft', text: 'text-success', border: 'border-success-soft' },
};

export const CLAIM_PRIORITIES = [
  { value: 'low',    label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high',   label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const CLAIM_PRIORITY_LABEL = Object.fromEntries(
  CLAIM_PRIORITIES.map((p) => [p.value, p.label])
);

export function legacyStatusToStage(status) {
  switch (status) {
    case 'open':        return 'new_intake';
    case 'in_progress': return 'docs_in_progress';
    case 'submitted':   return 'submitted_to_county';
    case 'paid':        return 'paid';
    case 'closed':      return 'closed';
    case 'rejected':    return 'denied';
    default:            return 'new_intake';
  }
}

// Stage names used before the 18-stage pipeline. Some saved claims still carry them.
const RETIRED_STAGES = {
  intake: 'new_intake',
  researching: 'county_selected',
  outreach: 'docs_in_progress',
  packet_prep: 'packet_generated',
  submitted: 'submitted_to_county',
  awaiting_response: 'county_review',
  closed_lost: 'closed',
};

/** Translate a retired stage name into its current one. */
export function normalizeStage(stage) {
  return RETIRED_STAGES[stage] || stage;
}

const ENDED_STAGES = ['paid', 'closed', 'expired', 'denied'];
const ENDED_STATUSES = ['paid', 'closed', 'rejected'];

/**
 * The stage a claim is really in. `new_intake` is the field default, so a claim
 * still on it falls back to its status, and an ended status always wins.
 */
export function currentStage(claim) {
  const stage = normalizeStage(claim?.claim_stage);
  if (ENDED_STAGES.includes(stage)) return stage;
  if (!stage || stage === 'new_intake' || ENDED_STATUSES.includes(claim?.status)) {
    return legacyStatusToStage(claim?.status);
  }
  return stage;
}

const STAGE_STATUS = {
  docs_in_progress: 'in_progress',
  docs_ready: 'in_progress',
  packet_generated: 'in_progress',
  sent_for_signature: 'in_progress',
  ready_to_submit: 'in_progress',
  submitted_to_county: 'submitted',
  county_review: 'submitted',
  county_info_requested: 'submitted',
  approved: 'submitted',
  payment_pending: 'submitted',
  paid: 'paid',
  denied: 'rejected',
  closed: 'closed',
  expired: 'closed',
};

/** Fields to save when a claim changes stage, so stage and status never disagree. */
export function stageUpdate(stage) {
  return { claim_stage: stage, status: STAGE_STATUS[stage] || 'open' };
}

// Which working guide (checklist, suggested action, lessons) fits each stage.
const STAGE_GUIDE = {
  new_intake: 'intake',
  claimant_qualified: 'researching',
  county_selected: 'researching',
  requirements_generated: 'researching',
  docs_in_progress: 'outreach',
  sent_for_signature: 'outreach',
  docs_ready: 'packet_prep',
  packet_generated: 'packet_prep',
  ready_to_submit: 'packet_prep',
  submitted_to_county: 'submitted',
  county_review: 'awaiting_response',
  county_info_requested: 'awaiting_response',
  approved: 'approved',
  payment_pending: 'approved',
  paid: 'paid',
  closed: 'closed_lost',
  expired: 'closed_lost',
  denied: 'closed_lost',
};

export function stageGuide(stage) {
  return STAGE_GUIDE[normalizeStage(stage)] || 'intake';
}

/** The next stage in the normal order, or null when the claim has ended. */
export function nextStage(stage) {
  if (ENDED_STAGES.includes(stage)) return null;
  if (stage === 'county_review') return 'approved';
  if (stage === 'county_info_requested') return 'county_review';
  if (stage === 'approved') return 'payment_pending';
  const i = CLAIM_STAGES.findIndex((s) => s.value === stage);
  return i >= 0 ? CLAIM_STAGES[i + 1].value : null;
}

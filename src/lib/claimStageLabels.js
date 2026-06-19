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
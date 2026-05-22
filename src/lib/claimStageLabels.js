// Centralized stage + priority labels for the new 9-stage CRM workflow.

export const CLAIM_STAGES = [
  { value: 'intake', label: 'Intake' },
  { value: 'researching', label: 'Researching' },
  { value: 'outreach', label: 'Outreach' },
  { value: 'packet_prep', label: 'Packet prep' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'awaiting_response', label: 'Awaiting response' },
  { value: 'approved', label: 'Approved' },
  { value: 'paid', label: 'Paid' },
  { value: 'closed_lost', label: 'Closed (lost)' },
];

export const CLAIM_STAGE_LABEL = Object.fromEntries(
  CLAIM_STAGES.map((s) => [s.value, s.label])
);

export const CLAIM_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const CLAIM_PRIORITY_LABEL = Object.fromEntries(
  CLAIM_PRIORITIES.map((p) => [p.value, p.label])
);

/**
 * Map legacy `status` enum to the new `claim_stage` enum.
 * Used when a claim doesn't yet have claim_stage set.
 */
export function legacyStatusToStage(status) {
  switch (status) {
    case 'open':
      return 'intake';
    case 'in_progress':
      return 'outreach';
    case 'submitted':
      return 'submitted';
    case 'paid':
      return 'paid';
    case 'closed':
      return 'closed_lost';
    case 'rejected':
      return 'closed_lost';
    default:
      return 'intake';
  }
}
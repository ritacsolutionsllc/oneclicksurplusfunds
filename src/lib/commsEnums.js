// Shared operational enums for OneClickSurplusFunds communications layer.
// All comms, payments, escalations, and audit modules import from here.

export const CLAIM_STAGE_ENUM = ['intake','docs','packet','submission','county_review','deficiency','approval','payment','closed'];

export const CLAIM_SUBSTATUS_ENUM = [
  'new_intake','awaiting_claimant','awaiting_docs','docs_under_review','packet_ready',
  'awaiting_signature','ready_to_submit','submitted_waiting_ack','county_review_active',
  'county_requested_more_info','approved_waiting_payment','payment_received_unreconciled',
  'reconciled_closed','denied_closed','expired_closed','abandoned_closed',
];

export const DOCUMENT_STATUS_ENUM = ['not_started','partial','review_needed','complete','blocked'];
export const PACKET_STATUS_ENUM = ['not_ready','checklist_ready','form_ready','packet_ready','generated','sent_for_signature'];
export const SUBMISSION_STATUS_ENUM = ['not_submitted','prepared','submitted','delivered','acknowledged','resubmission_needed'];
export const COUNTY_STATUS_ENUM = ['no_response','under_review','more_info_requested','approved','denied','payment_pending','closed'];
export const PAYMENT_STATUS_ENUM = ['none','expected','received_unreconciled','reconciled','issue_flagged'];
export const ESCALATION_STATUS_ENUM = ['none','warning','escalated','management_review'];
export const DEADLINE_STATUS_ENUM = ['on_track','due_soon','overdue','unknown'];
export const HEALTH_STATUS_ENUM = ['green','yellow','red','blocked'];

export const MESSAGE_CHANNEL_ENUM = ['email','sms','internal_note','call_log','voicemail_log'];
export const MESSAGE_CATEGORY_ENUM = [
  'welcome','document_request','missing_docs_reminder','intake_followup','packet_ready',
  'signature_needed','packet_submitted','county_update','deficiency_notice',
  'additional_docs_needed','approval_update','payment_pending','payment_received',
  'stale_claim_reminder','no_response_followup','internal_ops',
];
export const MESSAGE_STATUS_ENUM = ['draft','queued','sent','delivered','failed','replied','cancelled','needs_review'];

export const CONTACT_ROLE_ENUM = [
  'tax_collector','treasurer','clerk_of_court','tax_deed_department','excess_proceeds_desk',
  'legal_section','public_administrator','probate_contact','records_office','general_support',
];

export const CORRESPONDENCE_TYPE_ENUM = [
  'county_call','county_email','voicemail','mailed_packet','mailed_followup','portal_check',
  'in_person_note','deficiency_notice_received','award_letter_received',
  'payment_confirmation_received','wrong_department','returned_mail',
];

export const REMINDER_TYPE_ENUM = [
  'claimant_intake_reminder','missing_documents_reminder','signature_reminder',
  'county_ack_followup','deficiency_cure_reminder','status_check_reminder',
  'award_followup_reminder','payment_followup_reminder','stale_claim_review',
  'escalation_review','reconciliation_review',
];

export const REMINDER_STATUS_ENUM = ['scheduled','due_today','overdue','completed','cancelled','snoozed','escalated'];
export const ESCALATION_LEVEL_ENUM = ['info','warning','urgent','manager_review'];
export const PAYMENT_METHOD_ENUM = ['county_warrant','check','ach','wire','other','unknown'];
export const RECONCILIATION_STATUS_ENUM = ['pending','matched','partial_match','mismatch','missing_payment','resolved'];
export const ACTOR_TYPE_ENUM = ['user','automation','system'];
export const AUDIT_CATEGORY_ENUM = [
  'claim','claimant','document','packet','communication','reminder','submission',
  'deficiency','county_contact','payment','reconciliation','escalation','override',
];

// Human-readable labels
export const REMINDER_TYPE_LABELS = {
  claimant_intake_reminder: 'Claimant Intake',
  missing_documents_reminder: 'Missing Documents',
  signature_reminder: 'Signature',
  county_ack_followup: 'County Acknowledgment',
  deficiency_cure_reminder: 'Deficiency Cure',
  status_check_reminder: 'Status Check',
  award_followup_reminder: 'Award Follow-up',
  payment_followup_reminder: 'Payment Follow-up',
  stale_claim_review: 'Stale Claim Review',
  escalation_review: 'Escalation Review',
  reconciliation_review: 'Reconciliation Review',
};

export const ESCALATION_LEVEL_COLORS = {
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  urgent: 'bg-critical-soft text-critical',
  manager_review: 'bg-new-soft text-status-new',
};

export const RECONCILIATION_STATUS_COLORS = {
  pending: 'bg-muted text-muted-foreground',
  matched: 'bg-success-soft text-success',
  partial_match: 'bg-warning-soft text-warning',
  mismatch: 'bg-critical-soft text-critical',
  missing_payment: 'bg-critical-soft text-critical',
  resolved: 'bg-success-soft text-success',
};

export const HEALTH_STATUS_COLORS = {
  green: 'bg-success-soft text-success',
  yellow: 'bg-warning-soft text-warning',
  red: 'bg-critical-soft text-critical',
  blocked: 'bg-muted text-muted-foreground',
};

// Shared merge field registry
export const MERGE_FIELDS = [
  { key: 'claimant_first_name', label: 'Claimant First Name', example: 'Jane' },
  { key: 'claimant_last_name', label: 'Claimant Last Name', example: 'Smith' },
  { key: 'claimant_full_name', label: 'Claimant Full Name', example: 'Jane Smith' },
  { key: 'county_name', label: 'County Name', example: 'Riverside County' },
  { key: 'state_name', label: 'State Name', example: 'California' },
  { key: 'claim_reference', label: 'Claim Reference #', example: 'OCSF-1001' },
  { key: 'claim_type', label: 'Claim Type', example: 'Tax Sale Excess Proceeds' },
  { key: 'parcel_number', label: 'Parcel Number', example: '123-456-789' },
  { key: 'deadline_date', label: 'Deadline Date', example: 'March 15, 2025' },
  { key: 'missing_docs_list', label: 'Missing Docs List', example: '- Photo ID\n- Death Certificate' },
  { key: 'required_docs_summary', label: 'Required Docs Summary', example: 'Photo ID; Recorded Deed' },
  { key: 'submission_date', label: 'Submission Date', example: 'January 10, 2025' },
  { key: 'follow_up_date', label: 'Follow-up Date', example: 'February 1, 2025' },
  { key: 'approved_amount', label: 'Approved Amount', example: '$12,500.00' },
  { key: 'payment_expected_date', label: 'Payment Expected Date', example: 'April 2025' },
  { key: 'assigned_staff_name', label: 'Assigned Staff Name', example: 'Michael R.' },
  { key: 'county_contact_name', label: 'County Contact Name', example: 'Tax Collector Office' },
  { key: 'tracking_number', label: 'Tracking Number', example: '9400111899223456789012' },
  { key: 'documents_submitted_list', label: 'Documents Submitted List', example: '- Claim Form\n- Photo ID\n- Deed' },
  { key: 'support_email', label: 'Support Email', example: 'support@oneclicksurplusfunds.com' },
  { key: 'support_phone', label: 'Support Phone', example: '(800) 555-0100' },
];

export function resolveMergeFields(template, data = {}) {
  let text = template;
  for (const [key, value] of Object.entries(data)) {
    text = text.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value || '');
  }
  return text;
}

// Escalation seed rules
export const ESCALATION_RULE_SEEDS = [
  { name: 'No Claimant Response', trigger_key: 'no_claimant_response', threshold_days: 5, escalation_level: 'warning', create_reminder: true, create_draft_message: true, notify_owner: true, notify_admin: false, active: true },
  { name: 'No County Acknowledgment', trigger_key: 'no_county_ack', threshold_days: 7, escalation_level: 'warning', create_reminder: true, create_draft_message: true, notify_owner: true, notify_admin: false, active: true },
  { name: 'Deficiency Deadline Near', trigger_key: 'deficiency_due_soon', threshold_days: 7, escalation_level: 'urgent', create_reminder: true, create_draft_message: false, notify_owner: true, notify_admin: true, active: true },
  { name: 'Payment Missing After Approval', trigger_key: 'payment_missing_after_approval', threshold_days: 14, escalation_level: 'urgent', create_reminder: true, create_draft_message: true, notify_owner: true, notify_admin: true, active: true },
  { name: 'Claim Stale No Activity', trigger_key: 'stale_claim_no_activity', threshold_days: 10, escalation_level: 'warning', create_reminder: true, create_draft_message: false, notify_owner: true, notify_admin: false, active: true },
];
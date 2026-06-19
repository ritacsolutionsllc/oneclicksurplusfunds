// ─── County Ingestion + Change-Detection Enums ────────────────────────────────

export const MONITOR_TARGET_TYPE_LABELS = {
  county_page: 'County Page',
  county_pdf: 'County PDF',
  instruction_page: 'Instruction Page',
  claim_form_pdf: 'Claim Form PDF',
  assignment_form_pdf: 'Assignment Form PDF',
  tax_sale_page: 'Tax Sale Page',
  clerk_page: 'Clerk Page',
  state_guidance_pdf: 'State Guidance PDF',
  packet_template_source: 'Packet Template Source',
  other: 'Other',
};

export const MONITOR_CHECK_STATUS_LABELS = {
  scheduled: 'Scheduled',
  running: 'Running',
  success: 'Success',
  partial_success: 'Partial Success',
  failed: 'Failed',
  timed_out: 'Timed Out',
  blocked: 'Blocked',
};

export const MONITOR_CHECK_STATUS_COLORS = {
  scheduled: 'bg-muted text-muted-foreground',
  running: 'bg-blue-100 text-blue-800',
  success: 'bg-green-100 text-green-800',
  partial_success: 'bg-yellow-100 text-yellow-800',
  failed: 'bg-red-100 text-red-800',
  timed_out: 'bg-orange-100 text-orange-800',
  blocked: 'bg-gray-200 text-gray-600',
};

export const CHANGE_TYPE_LABELS = {
  no_change: 'No Change',
  link_change: 'Link Changed',
  checksum_change: 'Checksum Changed',
  revision_change: 'Revision Changed',
  text_change: 'Text Changed',
  structural_change: 'Structural Change',
  content_drift: 'Content Drift',
  access_change: 'Access Changed',
  broken_link: 'Broken Link',
  redirect_change: 'Redirect Changed',
};

export const CHANGE_TYPE_COLORS = {
  no_change: 'bg-muted text-muted-foreground',
  link_change: 'bg-yellow-100 text-yellow-800',
  checksum_change: 'bg-orange-100 text-orange-800',
  revision_change: 'bg-orange-100 text-orange-800',
  text_change: 'bg-yellow-100 text-yellow-800',
  structural_change: 'bg-orange-100 text-orange-800',
  content_drift: 'bg-red-100 text-red-800',
  access_change: 'bg-orange-100 text-orange-800',
  broken_link: 'bg-red-100 text-red-800',
  redirect_change: 'bg-yellow-100 text-yellow-800',
};

export const DRIFT_SEVERITY_LABELS = {
  info: 'Info',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const DRIFT_SEVERITY_COLORS = {
  info: 'bg-muted text-muted-foreground',
  low: 'bg-blue-100 text-blue-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-orange-100 text-orange-800',
  critical: 'bg-red-100 text-red-800',
};

export const REVIEW_TASK_TYPE_LABELS = {
  source_review: 'Source Review',
  form_reverification: 'Form Re-verification',
  rule_revalidation: 'Rule Revalidation',
  mapper_retest: 'Mapper Retest',
  packet_regeneration_review: 'Packet Regen Review',
  county_contact_recheck: 'County Contact Recheck',
  broken_link_repair: 'Broken Link Repair',
  deadline_rule_review: 'Deadline Rule Review',
};

export const REVIEW_TASK_TYPE_ICONS = {
  source_review: 'Search',
  form_reverification: 'FileCheck',
  rule_revalidation: 'Shield',
  mapper_retest: 'RefreshCw',
  packet_regeneration_review: 'Package',
  county_contact_recheck: 'Phone',
  broken_link_repair: 'Link2Off',
  deadline_rule_review: 'Clock',
};

export const REVIEW_TASK_STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  blocked: 'Blocked',
  completed: 'Completed',
  dismissed: 'Dismissed',
};

export const REVIEW_TASK_STATUS_COLORS = {
  open: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  blocked: 'bg-red-100 text-red-800',
  completed: 'bg-green-100 text-green-800',
  dismissed: 'bg-muted text-muted-foreground',
};

export const CRM_DOC_VERIFICATION_STATUS_LABELS = {
  not_started: 'Not Started',
  verified_current: 'Verified',
  verified_with_warning: 'Verified w/ Warning',
  stale_review_needed: 'Stale — Review Needed',
  source_changed_review_needed: 'Source Changed',
  broken_source: 'Broken Source',
  mapper_review_needed: 'Mapper Review',
  rules_review_needed: 'Rules Review',
  blocked: 'Blocked',
};

export const CRM_DOC_VERIFICATION_STATUS_COLORS = {
  not_started: 'bg-muted text-muted-foreground',
  verified_current: 'bg-green-100 text-green-800',
  verified_with_warning: 'bg-yellow-100 text-yellow-800',
  stale_review_needed: 'bg-orange-100 text-orange-800',
  source_changed_review_needed: 'bg-orange-100 text-orange-800',
  broken_source: 'bg-red-100 text-red-800',
  mapper_review_needed: 'bg-yellow-100 text-yellow-800',
  rules_review_needed: 'bg-yellow-100 text-yellow-800',
  blocked: 'bg-red-100 text-red-800',
};

export const READINESS_IMPACT_LABELS = {
  none: 'No Impact',
  info: 'Info Only',
  warning: 'Warning',
  blocking: 'Blocking',
};

export const READINESS_IMPACT_COLORS = {
  none: 'bg-muted text-muted-foreground',
  info: 'bg-blue-100 text-blue-800',
  warning: 'bg-yellow-100 text-yellow-800',
  blocking: 'bg-red-100 text-red-800',
};

// Derive severity from change type for auto-task creation logic
export function getAutoSeverity(changeType) {
  if (['broken_link'].includes(changeType)) return 'critical';
  if (['revision_change', 'checksum_change', 'content_drift'].includes(changeType)) return 'high';
  if (['text_change', 'structural_change', 'access_change'].includes(changeType)) return 'medium';
  if (['link_change', 'redirect_change'].includes(changeType)) return 'low';
  return 'info';
}

// Derive review task types from change type
export function getAutoTaskTypes(changeType) {
  switch (changeType) {
    case 'broken_link': return ['broken_link_repair'];
    case 'revision_change': return ['form_reverification', 'mapper_retest'];
    case 'checksum_change': return ['mapper_retest', 'form_reverification'];
    case 'content_drift': return ['rule_revalidation'];
    case 'text_change': return ['rule_revalidation'];
    case 'redirect_change': return ['source_review'];
    case 'access_change': return ['source_review'];
    case 'link_change': return ['source_review'];
    case 'structural_change': return ['rule_revalidation', 'source_review'];
    default: return [];
  }
}

// Map CRM doc status to readiness impact
export function getReadinessImpact(docStatus) {
  if (['blocked', 'broken_source'].includes(docStatus)) return 'blocking';
  if (['stale_review_needed', 'source_changed_review_needed', 'mapper_review_needed'].includes(docStatus)) return 'warning';
  if (['verified_with_warning', 'rules_review_needed'].includes(docStatus)) return 'info';
  if (['verified_current'].includes(docStatus)) return 'none';
  return 'info';
}
// ─── County Form Library + Source Verification Enums ─────────────────────────

export const SOURCE_TYPE_LABELS = {
  official_county_page: 'Official County Page',
  official_county_pdf: 'Official County PDF',
  official_state_guidance: 'Official State Guidance',
  official_state_form: 'Official State Form',
  clerk_page: 'Clerk of Court Page',
  tax_collector_page: 'Tax Collector Page',
  court_page: 'Court Page',
  county_help_page: 'County Help Page',
  third_party_reference: 'Third-Party Reference',
  archived_copy: 'Archived Copy',
  internal_upload: 'Internal Upload',
};

export const SOURCE_TYPE_PRIORITY = [
  'official_county_pdf',
  'official_county_page',
  'official_state_form',
  'official_state_guidance',
  'clerk_page',
  'tax_collector_page',
  'court_page',
  'county_help_page',
  'archived_copy',
  'third_party_reference',
  'internal_upload',
];

export const SOURCE_TYPE_COLORS = {
  official_county_page: 'bg-green-100 text-green-800',
  official_county_pdf: 'bg-green-100 text-green-800',
  official_state_guidance: 'bg-blue-100 text-blue-800',
  official_state_form: 'bg-blue-100 text-blue-800',
  clerk_page: 'bg-teal-100 text-teal-800',
  tax_collector_page: 'bg-teal-100 text-teal-800',
  court_page: 'bg-teal-100 text-teal-800',
  county_help_page: 'bg-yellow-100 text-yellow-800',
  third_party_reference: 'bg-orange-100 text-orange-800',
  archived_copy: 'bg-gray-100 text-gray-700',
  internal_upload: 'bg-purple-100 text-purple-800',
};

export const FORM_CATEGORY_LABELS = {
  claim_form: 'Claim Form',
  assignment_form: 'Assignment Form',
  instruction_sheet: 'Instruction Sheet',
  identity_verification_form: 'Identity Verification Form',
  statement_of_amount_due_template: 'Statement of Amount Due',
  w9: 'IRS W-9',
  affidavit: 'Affidavit',
  declaration: 'Declaration',
  mailing_instruction: 'Mailing Instruction',
  packet_cover: 'Packet Cover Sheet',
  other_support_form: 'Other Support Form',
};

export const FORM_STATUS_LABELS = {
  draft: 'Draft',
  candidate: 'Candidate',
  verified_current: 'Verified Current',
  verified_superseded: 'Superseded',
  stale_needs_review: 'Stale – Needs Review',
  broken_link: 'Broken Link',
  archived: 'Archived',
  rejected: 'Rejected',
};

export const FORM_STATUS_COLORS = {
  draft: 'bg-muted text-muted-foreground',
  candidate: 'bg-yellow-100 text-yellow-800',
  verified_current: 'bg-green-100 text-green-800',
  verified_superseded: 'bg-gray-200 text-gray-600',
  stale_needs_review: 'bg-orange-100 text-orange-800',
  broken_link: 'bg-red-100 text-red-800',
  archived: 'bg-gray-100 text-gray-500',
  rejected: 'bg-red-200 text-red-900',
};

export const VERIFICATION_STATUS_LABELS = {
  unverified: 'Unverified',
  pending_review: 'Pending Review',
  verified: 'Verified',
  needs_manual_check: 'Needs Manual Check',
  superseded: 'Superseded',
  broken: 'Broken',
  disputed: 'Disputed',
};

export const VERIFICATION_STATUS_COLORS = {
  unverified: 'bg-muted text-muted-foreground',
  pending_review: 'bg-yellow-100 text-yellow-800',
  verified: 'bg-green-100 text-green-800',
  needs_manual_check: 'bg-orange-100 text-orange-800',
  superseded: 'bg-gray-200 text-gray-600',
  broken: 'bg-red-100 text-red-800',
  disputed: 'bg-red-200 text-red-900',
};

export const CONFIDENCE_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const CONFIDENCE_COLORS = {
  low: 'bg-red-100 text-red-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-green-100 text-green-800',
};

export const REVISION_DATE_TYPE_LABELS = {
  filename_inferred: 'Filename Inferred',
  document_body_found: 'Document Body',
  page_last_updated: 'Page Last Updated',
  manually_entered: 'Manually Entered',
  unknown: 'Unknown',
};

export const EVIDENCE_TYPE_LABELS = {
  rule_support: 'Rule Support',
  deadline_support: 'Deadline Support',
  mailing_support: 'Mailing Instructions',
  form_support: 'Form Support',
  notarization_support: 'Notarization Requirement',
  identity_requirement_support: 'Identity Requirement',
  lienholder_requirement_support: 'Lienholder Requirement',
  assignment_requirement_support: 'Assignment Requirement',
  trust_requirement_support: 'Trust Requirement',
  entity_requirement_support: 'Entity Requirement',
  county_warning_support: 'County Warning',
};

export const SYNC_STATUS_LABELS = {
  synced: 'Synced',
  mapper_missing: 'Mapper Missing',
  rule_missing: 'Rule Missing',
  stale_source: 'Stale Source',
  verification_needed: 'Verification Needed',
  template_mismatch: 'Template Mismatch',
  broken_dependency: 'Broken Dependency',
};

export const SYNC_STATUS_COLORS = {
  synced: 'bg-green-100 text-green-800',
  mapper_missing: 'bg-yellow-100 text-yellow-800',
  rule_missing: 'bg-orange-100 text-orange-800',
  stale_source: 'bg-orange-100 text-orange-800',
  verification_needed: 'bg-yellow-100 text-yellow-800',
  template_mismatch: 'bg-red-100 text-red-800',
  broken_dependency: 'bg-red-100 text-red-800',
};

export const MAPPER_STATUS_LABELS = {
  not_tested: 'Not Tested',
  ready: 'Ready',
  needs_review: 'Needs Review',
  broken: 'Broken',
  drift_detected: 'Drift Detected',
};

export const MAPPER_STATUS_COLORS = {
  not_tested: 'bg-muted text-muted-foreground',
  ready: 'bg-green-100 text-green-800',
  needs_review: 'bg-yellow-100 text-yellow-800',
  broken: 'bg-red-100 text-red-800',
  drift_detected: 'bg-orange-100 text-orange-800',
};

export const VERIFICATION_METHOD_LABELS = {
  manual_official_site_review: 'Manual Official Site Review',
  source_url_matched_county_domain: 'Source URL Matched County Domain',
  pdf_revision_text_found: 'PDF Revision Text Found',
  page_last_updated_checked: 'Page Last-Updated Checked',
  checksum_changed: 'Checksum Changed',
  admin_confirmed_by_phone: 'Admin Confirmed by Phone',
  admin_confirmed_by_email: 'Admin Confirmed by Email',
  imported_from_prior_verified_library: 'Imported from Prior Verified Library',
  other: 'Other',
};

export const ACCESS_STATUS_LABELS = {
  accessible: 'Accessible',
  broken: 'Broken',
  redirected: 'Redirected',
  requires_login: 'Requires Login',
  unknown: 'Unknown',
};

export const ACCESS_STATUS_COLORS = {
  accessible: 'bg-green-100 text-green-800',
  broken: 'bg-red-100 text-red-800',
  redirected: 'bg-yellow-100 text-yellow-800',
  requires_login: 'bg-orange-100 text-orange-800',
  unknown: 'bg-muted text-muted-foreground',
};

// Compute sync status from form record + related data
export function computeSyncStatus(form, sources, syncCheck, templateLinks) {
  if (!form) return 'verification_needed';
  if (form.current_form_status === 'broken_link') return 'broken_dependency';
  if (form.stale_review_flag) return 'stale_source';
  const hasMapper = templateLinks?.some(t => t.county_form_id === form.id && t.packet_export_enabled);
  const hasVerifiedSource = sources?.some(s => s.county_form_id === form.id && s.is_preferred);
  if (!hasVerifiedSource && form.current_verification_status !== 'verified') return 'verification_needed';
  if (!hasMapper) return 'mapper_missing';
  const driftMapper = templateLinks?.some(t => t.county_form_id === form.id && t.drift_detected);
  if (driftMapper) return 'template_mismatch';
  return syncCheck?.sync_status || 'verification_needed';
}
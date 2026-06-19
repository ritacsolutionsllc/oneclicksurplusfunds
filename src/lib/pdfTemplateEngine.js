// ─── PDF Template Engine ──────────────────────────────────────────────────────
// Manages pdf_template_json on County records.
// Handles template validation, test-fill simulation, and export capability assessment.

export const TEMPLATE_TYPES = {
  acroform: { label: 'AcroForm (fillable)', capability: 'auto-fill ready', color: 'success' },
  xfa: { label: 'XFA Form', capability: 'partial fill', color: 'warning' },
  overlay: { label: 'Overlay (scanned/non-fillable)', capability: 'partial fill', color: 'warning' },
  hybrid: { label: 'Hybrid (fillable + overlay)', capability: 'auto-fill ready', color: 'success' },
  download_only: { label: 'Download only (blank official form)', capability: 'download only', color: 'muted' },
};

export const QA_STATUSES = {
  draft: { label: 'Draft', color: 'muted', desc: 'Not yet configured' },
  mapped: { label: 'Mapped', color: 'info', desc: 'Fields mapped, not yet tested' },
  test_passed: { label: 'Test Passed', color: 'success', desc: 'Test fill completed successfully' },
  needs_review: { label: 'Needs Review', color: 'warning', desc: 'Issues found during testing' },
  production_ready: { label: 'Production Ready', color: 'success', desc: 'Verified and approved for production' },
  broken: { label: 'Broken', color: 'critical', desc: 'Template has critical issues' },
};

export const PACKET_GEN_STATUSES = {
  not_started: { label: 'Not Started', color: 'muted' },
  checklist_only: { label: 'Checklist Only', color: 'info' },
  form_ready: { label: 'Form Ready', color: 'warning' },
  packet_ready: { label: 'Packet Ready', color: 'success' },
  generation_failed: { label: 'Generation Failed', color: 'critical' },
  admin_review_required: { label: 'Admin Review Required', color: 'warning' },
};

export const SOURCE_KEYS = [
  { key: 'claimant.first_name', label: 'First Name' },
  { key: 'claimant.last_name', label: 'Last Name' },
  { key: 'claimant.full_name', label: 'Full Name' },
  { key: 'claimant.phone', label: 'Phone' },
  { key: 'claimant.email', label: 'Email' },
  { key: 'claimant.address_line_1', label: 'Address Line 1' },
  { key: 'claimant.city', label: 'City' },
  { key: 'claimant.state', label: 'State' },
  { key: 'claimant.zip', label: 'ZIP Code' },
  { key: 'claim.parcel_number', label: 'Parcel Number' },
  { key: 'claim.sale_date', label: 'Sale Date' },
  { key: 'claim.deed_recording_date', label: 'Deed Recording Date' },
  { key: 'claim.claim_type', label: 'Claim Type' },
  { key: 'claim.role_owner', label: 'Role: Owner (checkbox)' },
  { key: 'claim.role_heir', label: 'Role: Heir (checkbox)' },
  { key: 'claim.role_lienholder', label: 'Role: Lienholder (checkbox)' },
  { key: 'claim.role_assignee', label: 'Role: Assignee (checkbox)' },
  { key: 'claim.role_poa', label: 'Role: POA (checkbox)' },
  { key: 'claim.deadline_rule', label: 'Deadline Rule' },
  { key: 'claim.county_name', label: 'County Name' },
  { key: 'claim.state_name', label: 'State Name' },
];

export const FIELD_TYPES = ['text', 'checkbox', 'radio', 'date', 'multiline', 'static_value'];

export const DEFAULT_TEMPLATE = {
  enabled: false,
  template_name: '',
  template_source_url: '',
  template_type: 'download_only',
  template_version: 'v1',
  flatten_after_fill: true,
  signature_mode: 'wet_signature_required',
  requires_notary_block: false,
  output_file_name_pattern: '{{county_name}}-{{claimant_last_name}}-claim-form.pdf',
  field_map: [],
  overlay_fields: [],
  admin_test_values: {
    'claimant.full_name': 'John Sample',
    'claimant.first_name': 'John',
    'claimant.last_name': 'Sample',
    'claim.parcel_number': '123-456-78',
    'claim.county_name': 'Sample County',
  },
  last_tested_at: '',
  last_tested_by: '',
  qa_status: 'draft',
  qa_notes: '',
};

/**
 * Parse and merge pdf_template_json from a County record.
 * Returns { template, error }
 */
export function resolveTemplate(county) {
  if (!county) return { template: null, error: null };
  const raw = county.pdf_template_json;
  if (!raw) return { template: null, error: null };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return { template: { ...DEFAULT_TEMPLATE, ...parsed }, error: null };
  } catch (e) {
    return { template: null, error: `Invalid pdf_template_json: ${e.message}` };
  }
}

/**
 * Determine overall generation capability for a county.
 * Returns: 'auto_fill' | 'partial_fill' | 'download_only' | 'not_configured' | 'broken'
 */
export function getGenerationCapability(template, rules) {
  if (!template || !template.enabled) return 'not_configured';
  if (template.qa_status === 'broken') return 'broken';
  if (!rules?.enabled) return 'not_configured';

  const autoFillReady = ['production_ready', 'test_passed'].includes(template.qa_status);
  const type = template.template_type;

  if (type === 'download_only') return 'download_only';
  if (type === 'xfa' || type === 'overlay') return 'partial_fill';
  if (type === 'acroform' || type === 'hybrid') {
    return autoFillReady ? 'auto_fill' : 'partial_fill';
  }
  return 'download_only';
}

export const CAPABILITY_LABELS = {
  auto_fill: { label: 'Auto-fill ready', color: 'success', desc: 'Can generate a pre-filled PDF packet' },
  partial_fill: { label: 'Partial fill', color: 'warning', desc: 'Some fields fillable; manual steps required' },
  download_only: { label: 'Download only', color: 'muted', desc: 'Official blank form + checklist provided' },
  not_configured: { label: 'Not configured', color: 'muted', desc: 'Template not yet set up' },
  broken: { label: 'Broken', color: 'critical', desc: 'Template has errors — admin review required' },
};

/**
 * Validate a template config. Returns array of { label, status, note }.
 */
export function validateTemplate(template) {
  if (!template) return [];
  const t = template;
  const needsFieldMap = ['acroform', 'hybrid'].includes(t.template_type);
  const needsOverlay = ['overlay', 'hybrid'].includes(t.template_type);

  return [
    { label: 'Template enabled', status: t.enabled ? 'pass' : 'fail', note: t.enabled ? '' : 'Set enabled: true to activate' },
    { label: 'Template source URL', status: t.template_source_url ? 'pass' : 'fail', note: t.template_source_url ? '' : 'Missing — users cannot access the county form' },
    { label: 'Template type selected', status: t.template_type ? 'pass' : 'fail', note: t.template_type ? '' : 'No template type set' },
    { label: 'Field map exists', status: !needsFieldMap ? 'pass' : t.field_map?.length > 0 ? 'pass' : 'fail', note: !needsFieldMap ? 'N/A for this type' : t.field_map?.length > 0 ? '' : 'Required for acroform/hybrid templates' },
    { label: 'Overlay config exists', status: !needsOverlay ? 'pass' : t.overlay_fields?.length > 0 ? 'pass' : 'warning', note: !needsOverlay ? 'N/A for this type' : t.overlay_fields?.length > 0 ? '' : 'Recommended for overlay/hybrid templates' },
    { label: 'Output filename pattern', status: t.output_file_name_pattern ? 'pass' : 'warning', note: t.output_file_name_pattern ? '' : 'Recommend setting a filename pattern' },
    { label: 'Signature mode set', status: t.signature_mode ? 'pass' : 'warning', note: t.signature_mode ? '' : 'Not set — defaults to wet signature required' },
    { label: 'QA status set', status: t.qa_status && t.qa_status !== 'draft' ? 'pass' : 'warning', note: t.qa_status === 'draft' ? 'Still in draft — run a test fill before promoting' : '' },
    { label: 'Last tested date', status: ['production_ready', 'test_passed'].includes(t.qa_status) ? (t.last_tested_at ? 'pass' : 'fail') : 'warning', note: t.last_tested_at ? '' : 'No test record — required before marking production-ready' },
  ];
}

/**
 * Simulate a test fill using admin_test_values.
 * Returns a test result summary object.
 */
export function simulateTestFill(template) {
  if (!template) return null;

  const testVals = template.admin_test_values || {};
  const fieldMap = template.field_map || [];
  const overlayFields = template.overlay_fields || [];

  const mapped = [];
  const failed = [];
  const missing = [];

  for (const f of fieldMap) {
    const val = testVals[f.source_key];
    if (val !== undefined && val !== '') {
      mapped.push({ pdf_field: f.pdf_field, source_key: f.source_key, value: val });
    } else {
      if (f.type === 'checkbox') {
        mapped.push({ pdf_field: f.pdf_field, source_key: f.source_key, value: false });
      } else {
        missing.push(f.source_key);
        failed.push({ pdf_field: f.pdf_field, source_key: f.source_key, reason: 'No test value provided' });
      }
    }
  }

  for (const o of overlayFields) {
    const val = testVals[o.source_key];
    if (!val && o.source_key) {
      missing.push(o.source_key);
    }
  }

  const outputProduced = failed.length === 0 && (fieldMap.length > 0 || overlayFields.length > 0);
  const qaRecommendation = failed.length === 0
    ? 'Test passed — promote to test_passed or production_ready'
    : `${failed.length} field(s) failed — review mappings before promoting`;

  return {
    template_type: template.template_type,
    fields_total: fieldMap.length,
    fields_mapped: mapped.length,
    fields_failed: failed.length,
    missing_source_keys: [...new Set(missing)],
    output_produced: outputProduced,
    flattened: template.flatten_after_fill,
    signature_mode: template.signature_mode,
    qa_recommendation: qaRecommendation,
    mapped,
    failed,
    timestamp: new Date().toISOString(),
  };
}

// Seed template metadata for the 4 priority counties
export const SEED_TEMPLATES = {
  'fresno-ca': {
    enabled: true,
    template_name: 'Claim for Excess Proceeds of Tax Sale',
    template_source_url: 'https://www.co.fresno.ca.us/departments/treasurer-tax-collector/property-tax/tax-defaulted-property/excess-proceeds',
    template_type: 'download_only',
    template_version: 'v1',
    flatten_after_fill: false,
    signature_mode: 'wet_signature_required',
    requires_notary_block: true,
    output_file_name_pattern: 'fresno-ca-{{claimant_last_name}}-excess-proceeds.pdf',
    field_map: [],
    overlay_fields: [],
    admin_test_values: { 'claimant.full_name': 'John Sample', 'claimant.last_name': 'Sample', 'claim.parcel_number': '123-456-78-0', 'claim.county_name': 'Fresno County' },
    last_tested_at: '',
    last_tested_by: '',
    qa_status: 'needs_review',
    qa_notes: 'County form is a download-only PDF. Field mapping not yet possible. Verify if AcroForm version is available from the county office.',
  },
  'kern-ca': {
    enabled: true,
    template_name: 'Claim for Excess Proceeds',
    template_source_url: 'https://www.kerncounty.com/government/tax-collector/excess-proceeds',
    template_type: 'download_only',
    template_version: 'v1',
    flatten_after_fill: false,
    signature_mode: 'wet_signature_required',
    requires_notary_block: true,
    output_file_name_pattern: 'kern-ca-{{claimant_last_name}}-excess-proceeds.pdf',
    field_map: [],
    overlay_fields: [],
    admin_test_values: { 'claimant.full_name': 'John Sample', 'claimant.last_name': 'Sample', 'claim.parcel_number': '456-789-12', 'claim.county_name': 'Kern County' },
    last_tested_at: '',
    last_tested_by: '',
    qa_status: 'needs_review',
    qa_notes: 'County form is a download-only PDF. Confirm whether a fillable AcroForm exists before upgrading template type.',
  },
  'orange-ca': {
    enabled: true,
    template_name: 'Excess Proceeds Claim Form for Parties of Interest',
    template_source_url: 'https://www.octreasurer.com/ttc/property-tax/defaulted-property-tax-sale/excess-proceeds-claim',
    template_type: 'download_only',
    template_version: 'v1',
    flatten_after_fill: false,
    signature_mode: 'wet_signature_required',
    requires_notary_block: true,
    output_file_name_pattern: 'orange-ca-{{claimant_last_name}}-excess-proceeds.pdf',
    field_map: [],
    overlay_fields: [],
    admin_test_values: { 'claimant.full_name': 'John Sample', 'claimant.last_name': 'Sample', 'claim.parcel_number': '789-012-34', 'claim.county_name': 'Orange County' },
    last_tested_at: '',
    last_tested_by: '',
    qa_status: 'needs_review',
    qa_notes: 'Orange County uses their own specific form — confirm whether a fillable AcroForm version is available directly from the county office before attempting field mapping.',
  },
  'brevard-fl': {
    enabled: true,
    template_name: 'Claim for Surplus Funds (Tax Deed)',
    template_source_url: 'https://www.brevardclerk.us/tax-deeds',
    template_type: 'download_only',
    template_version: 'v1',
    flatten_after_fill: false,
    signature_mode: 'wet_signature_required',
    requires_notary_block: true,
    output_file_name_pattern: 'brevard-fl-{{claimant_last_name}}-surplus-claim.pdf',
    field_map: [],
    overlay_fields: [],
    admin_test_values: { 'claimant.full_name': 'John Sample', 'claimant.last_name': 'Sample', 'claim.parcel_number': '24-36-16-00-00266.0-0000', 'claim.county_name': 'Brevard County' },
    last_tested_at: '',
    last_tested_by: '',
    qa_status: 'draft',
    qa_notes: 'Brevard County Clerk form is submitted in-person or by mail. Template mapping not yet configured. Requires investigation of available form format.',
  },
};
// ─── Packet Rules Engine ──────────────────────────────────────────────────────
// Reads packet_rules_json from a County record, merges with defaults,
// and exposes resolved rules for the wizard and packet output.
//
// County seed rules live in lib/packetSeedRules.js — edit there to add counties.
export { SEED_RULES } from './packetSeedRules.js';

export const DEFAULT_RULES = {
  enabled: false,
  claim_type: 'tax_sale_excess_proceeds',
  official_form_url: '',
  instructions_url: '',
  assignment_form_url: '',
  deadline_rule: '',
  deadline_type: 'manual_review_required',
  deadline_days: null,
  notary_required: false,
  photo_id_required: true,
  requires_separate_form_per_parcel: false,
  requires_separate_form_per_owner: false,
  allows_assignment: false,
  filing_methods: ['mail'],
  filing_office: '',
  filing_address: '',
  filing_email: '',
  filing_phone: '',
  state_law: '',
  allowed_roles: ['owner', 'heir', 'lienholder'],
  restricted_roles: [],
  restricted_roles_notes: '',
  county_warnings: [],
  red_flags: [],
  required_docs_by_role: {
    owner: [
      { doc: 'Government-issued photo ID', why: 'Identity verification required before any disbursement' },
    ],
    heir: [
      { doc: 'Government-issued photo ID', why: 'Identity verification required before any disbursement' },
      { doc: 'Death certificate', why: 'Establishes the owner is deceased and you have heirship standing' },
    ],
    lienholder: [
      { doc: 'Government-issued photo ID', why: 'Identity verification required before any disbursement' },
      { doc: 'Recorded lien or mortgage', why: 'Only recorded liens are eligible — unrecorded liens will be rejected' },
    ],
    assignee: [
      { doc: 'Government-issued photo ID', why: 'Identity verification required before any disbursement' },
      { doc: 'Notarized assignment agreement', why: 'County requires a notarized assignment from the original party of interest' },
    ],
    poa: [
      { doc: 'Government-issued photo ID', why: 'Identity verification required before any disbursement' },
      { doc: 'Power of Attorney document', why: 'County must verify your legal authority to act on behalf of the principal' },
    ],
  },
  conditional_docs: [],
  field_help: {},
  last_verified_at: '',
  verified_by: '',
  verification_notes: '',
};

/**
 * Parse and merge packet_rules_json from a County record with defaults.
 * Returns { rules, error } — error is non-null only if JSON is malformed.
 */
export function resolveCountyRules(county) {
  if (!county) return { rules: DEFAULT_RULES, error: null };

  const raw = county.packet_rules_json;
  if (!raw) return { rules: null, error: null }; // no config yet

  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (e) {
    return { rules: null, error: `Invalid JSON: ${e.message}` };
  }

  // Deep merge: county JSON wins over defaults
  const rules = {
    ...DEFAULT_RULES,
    ...parsed,
    required_docs_by_role: {
      ...DEFAULT_RULES.required_docs_by_role,
      ...(parsed.required_docs_by_role || {}),
    },
    field_help: {
      ...DEFAULT_RULES.field_help,
      ...(parsed.field_help || {}),
    },
  };

  return { rules, error: null };
}

/**
 * Compute the final document checklist for a given role + wizard answers.
 * Returns array of { doc, why, conditional } objects.
 */
export function computeChecklist(rules, role, answers) {
  if (!rules || !role) return [];

  const base = (rules.required_docs_by_role?.[role] || []).map(d =>
    typeof d === 'string' ? { doc: d, why: '' } : d
  );

  const extras = [];

  // Evaluate conditional_docs
  for (const cond of (rules.conditional_docs || [])) {
    const when = cond.when || '';
    let triggered = false;

    if (when === 'deceased_owner == true' && answers.owner_deceased === 'yes') triggered = true;
    if (when === 'has_probate == true' && answers.has_probate === 'yes') triggered = true;
    if (when === 'is_homestead == true' && answers.is_homestead === 'yes') triggered = true;
    if (when === 'lien_not_recorded == true' && answers.lien_recorded === 'no') triggered = true;
    if (when === 'assignment_not_notarized == true' && answers.claim_assigned === 'no') triggered = true;

    if (triggered) {
      for (const docKey of (cond.add_docs || [])) {
        const label = DOC_LABELS[docKey] || docKey;
        const why = cond.warning || '';
        if (!base.some(b => b.doc === label) && !extras.some(e => e.doc === label)) {
          extras.push({ doc: label, why, conditional: true });
        }
      }
    }
  }

  // Legacy answer-based extras (backward compat with old wizard state)
  if (answers.owner_deceased === 'yes' && !base.some(d => d.doc?.toLowerCase().includes('death certificate'))) {
    if (!extras.some(e => e.doc?.toLowerCase().includes('death certificate'))) {
      extras.push({ doc: 'Death certificate of former owner', why: 'Owner is deceased — required to establish heirship standing', conditional: true });
    }
  }
  if (answers.has_probate === 'yes' && !base.some(d => d.doc?.toLowerCase().includes('letters'))) {
    if (!extras.some(e => e.doc?.toLowerCase().includes('letters'))) {
      extras.push({ doc: 'Letters Testamentary or Letters of Administration', why: 'Probate opened — court authority document required', conditional: true });
    }
  }
  if (answers.is_homestead === 'yes' && !base.some(d => d.doc?.toLowerCase().includes('homestead'))) {
    if (!extras.some(e => e.doc?.toLowerCase().includes('homestead'))) {
      extras.push({ doc: 'Homestead documentation (if applicable)', why: 'Homestead status may affect priority in competing claims', conditional: true });
    }
  }

  return [...base, ...extras];
}

/**
 * Run the red flag engine for a role + answers + rules.
 * Returns array of { message, severity } — severity: 'critical' | 'warning'
 */
export function computeRedFlags(rules, role, answers) {
  const flags = [];
  if (!rules) return flags;

  if (rules.notary_required) {
    flags.push({ message: 'Notarization is required — do not submit without a notary seal', severity: 'warning' });
  }
  if (rules.requires_separate_form_per_parcel) {
    flags.push({ message: 'Separate complete packet required per parcel — one combined filing will be rejected', severity: 'critical' });
  }
  if (rules.requires_separate_form_per_owner) {
    flags.push({ message: 'Separate form required per owner — each party of interest must file individually', severity: 'critical' });
  }
  if (role === 'assignee' && !rules.allows_assignment) {
    flags.push({ message: 'This county does not allow third-party assignment claims — consult an attorney', severity: 'critical' });
  }
  if (rules.restricted_roles?.includes(role)) {
    flags.push({ message: `Your role (${role}) may be restricted in this county. ${rules.restricted_roles_notes || 'Contact the county office before filing.'}`, severity: 'critical' });
  }
  if (answers.lien_recorded === 'no' && role === 'lienholder') {
    flags.push({ message: 'Unrecorded liens are typically not eligible — verify your lien was recorded before the sale', severity: 'critical' });
  }
  if (answers.claim_assigned === 'no' && role === 'assignee') {
    flags.push({ message: 'Assignment agreement has not been notarized — this is typically required before the county will accept the claim', severity: 'warning' });
  }

  // Add county-level red flags from JSON
  for (const flag of (rules.red_flags || [])) {
    if (typeof flag === 'string') {
      flags.push({ message: flag, severity: 'warning' });
    } else if (flag.message) {
      flags.push({ message: flag.message, severity: flag.severity || 'warning' });
    }
  }

  return flags;
}

/**
 * Run QA validation on a resolved rules object.
 * Returns array of { label, status: 'pass'|'warning'|'fail', note }
 */
export function validateCountyRules(rules) {
  if (!rules) return [];
  const checks = [
    { label: 'County is enabled', status: rules.enabled ? 'pass' : 'fail', note: rules.enabled ? '' : 'Set enabled: true to activate for Pro users' },
    { label: 'Official form URL', status: rules.official_form_url ? 'pass' : 'fail', note: rules.official_form_url ? '' : 'Missing — users cannot download the claim form' },
    { label: 'Instructions URL', status: rules.instructions_url ? 'pass' : 'warning', note: rules.instructions_url ? '' : 'Recommended — helps users understand the filing process' },
    { label: 'Deadline rule', status: rules.deadline_rule ? 'pass' : 'fail', note: rules.deadline_rule ? '' : 'Missing — filers will not know when to file' },
    { label: 'Allowed roles not empty', status: rules.allowed_roles?.length > 0 ? 'pass' : 'fail', note: rules.allowed_roles?.length > 0 ? '' : 'No roles defined — wizard will show no options' },
    { label: 'Docs exist for all allowed roles', status: (() => {
        const missing = (rules.allowed_roles || []).filter(r => !(rules.required_docs_by_role?.[r]?.length > 0));
        return missing.length === 0 ? 'pass' : 'warning';
      })(), note: (() => {
        const missing = (rules.allowed_roles || []).filter(r => !(rules.required_docs_by_role?.[r]?.length > 0));
        return missing.length > 0 ? `No docs for: ${missing.join(', ')}` : '';
      })() },
    { label: 'Filing method set', status: rules.filing_methods?.length > 0 ? 'pass' : 'fail', note: rules.filing_methods?.length > 0 ? '' : 'Missing — users will not know how to submit' },
    { label: 'Notary rule explicit', status: typeof rules.notary_required === 'boolean' ? 'pass' : 'warning', note: typeof rules.notary_required === 'boolean' ? '' : 'Not explicitly set — defaults to false' },
    { label: 'Last verified date', status: rules.last_verified_at ? 'pass' : 'warning', note: rules.last_verified_at ? '' : 'No verification date — filers cannot assess data freshness' },
    { label: 'Restricted role notes present', status: (() => {
        if (!rules.restricted_roles?.length) return 'pass';
        return rules.restricted_roles_notes ? 'pass' : 'warning';
      })(), note: (() => {
        if (!rules.restricted_roles?.length) return '';
        return rules.restricted_roles_notes ? '' : 'Restricted roles listed but no explanation provided';
      })() },
  ];
  return checks;
}

// Human-readable labels for doc keys used in conditional_docs
export const DOC_LABELS = {
  photo_id: 'Government-issued photo ID',
  recorded_deed: 'Recorded deed showing ownership',
  recorded_lien: 'Recorded lien or deed of trust',
  death_certificate: 'Death certificate of former owner',
  probate_docs: 'Letters Testamentary or Letters of Administration',
  trust_docs: 'Trust documentation',
  assignment_agreement: 'Notarized assignment agreement',
  assignor_id: "Assignor's proof of ownership or interest",
  statement_of_amount_due: 'Statement of amount due (payoff statement)',
  poa_document: 'Power of Attorney document',
  corporate_authority_docs: 'Corporate authority documentation',
  utility_bills: 'Utility bills or residency evidence',
  repair_receipts: 'Repair or improvement receipts',
  homestead_support: 'Homestead documentation',
  w9: 'IRS W-9 form',
};

// QA sample scenario presets
export const QA_SCENARIOS = {
  owner_basic: { claimant_role: 'owner', owner_deceased: 'no', has_probate: 'no', lien_recorded: '', claim_assigned: '', is_homestead: 'no', ownership_recorded: 'yes', has_poa: '' },
  heir_probate: { claimant_role: 'heir', owner_deceased: 'yes', has_probate: 'yes', lien_recorded: '', claim_assigned: '', is_homestead: 'no', ownership_recorded: '', has_poa: '' },
  lienholder_recorded: { claimant_role: 'lienholder', owner_deceased: 'no', has_probate: 'no', lien_recorded: 'yes', claim_assigned: '', is_homestead: 'no', ownership_recorded: '', has_poa: '' },
  assignee_with_assignment: { claimant_role: 'assignee', owner_deceased: 'no', has_probate: 'no', lien_recorded: '', claim_assigned: 'yes', is_homestead: 'no', ownership_recorded: '', has_poa: '' },
  poa_representative: { claimant_role: 'poa', owner_deceased: 'no', has_probate: 'no', lien_recorded: '', claim_assigned: '', is_homestead: 'no', ownership_recorded: '', has_poa: 'yes' },
};
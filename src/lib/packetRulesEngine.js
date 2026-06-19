// ─── Packet Rules Engine ──────────────────────────────────────────────────────
// Reads packet_rules_json from a County record, merges with defaults,
// and exposes resolved rules for the wizard and packet output.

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

// Seed packet_rules_json values for the 4 priority counties
export const SEED_RULES = {
  'fresno-ca': {
    enabled: true,
    claim_type: 'tax_sale_excess_proceeds',
    official_form_url: 'https://www.co.fresno.ca.us/departments/treasurer-tax-collector/property-tax/tax-defaulted-property/excess-proceeds',
    instructions_url: 'https://www.co.fresno.ca.us/departments/treasurer-tax-collector/property-tax/tax-defaulted-property/excess-proceeds',
    assignment_form_url: '',
    deadline_rule: 'Claims must be filed within 1 year from the date of the tax sale.',
    deadline_type: 'relative_to_deed_recording',
    deadline_days: 365,
    notary_required: true,
    photo_id_required: true,
    requires_separate_form_per_parcel: false,
    requires_separate_form_per_owner: true,
    allows_assignment: true,
    filing_methods: ['mail', 'in_person'],
    filing_office: 'Fresno County Tax Collector — Excess Proceeds',
    filing_address: '2281 Tulare St, Hall of Records Rm 105, Fresno, CA 93721',
    filing_email: '',
    filing_phone: '(559) 600-3482',
    state_law: 'California Revenue & Taxation Code §4674–4676',
    allowed_roles: ['owner', 'heir', 'lienholder', 'assignee', 'poa'],
    restricted_roles: [],
    restricted_roles_notes: '',
    county_warnings: ['Each party of interest must file a separate claim — one combined filing is not accepted'],
    red_flags: ['Filing window is strictly 1 year — no extensions are granted', 'Notarization required on all claim forms', 'Lienholders must provide recorded lien documentation'],
    required_docs_by_role: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county before any disbursement' },
        { doc: 'Recorded deed showing ownership', why: 'Proves your legal interest in the property at the time of the tax sale' },
        { doc: 'Completed Excess Proceeds claim form (notarized)', why: 'Fresno County requires notarization — unnotarized submissions are rejected' },
        { doc: 'IRS W-9 form', why: 'Required for IRS reporting on any funds paid out by the county' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county' },
        { doc: 'Death certificate of former owner', why: 'Establishes the original owner is deceased and you have heirship standing' },
        { doc: 'Letters Testamentary or Letters of Administration', why: 'Proves you are the court-authorized representative of the estate' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form' },
        { doc: 'IRS W-9 form', why: 'Required for IRS reporting on funds paid out by the county' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county' },
        { doc: 'Recorded deed of trust or mortgage', why: 'Proves your recorded interest — unrecorded liens are not eligible' },
        { doc: 'Statement of amount due (payoff statement)', why: 'County disburses only up to the outstanding lien balance' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form' },
        { doc: 'IRS W-9 form', why: 'Required for IRS reporting on funds paid out by the county' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county' },
        { doc: 'Original notarized assignment agreement from the owner/heir', why: 'Without a notarized assignment the county will not recognize your right to claim' },
        { doc: "Assignor's proof of ownership or lien", why: 'The county must verify that the assignor had a valid interest to assign' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form' },
        { doc: 'IRS W-9 form', why: 'Required for IRS reporting on funds paid out by the county' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county' },
        { doc: 'Original or certified copy of Power of Attorney', why: 'County must verify your legal authority to act on behalf of the principal' },
        { doc: "Principal's proof of interest (deed or lien)", why: 'Proves the principal has a valid claim you are authorized to pursue' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form' },
        { doc: 'IRS W-9 form', why: 'Required for IRS reporting on funds paid out by the county' },
      ],
    },
    conditional_docs: [
      { when: 'deceased_owner == true', add_docs: ['death_certificate', 'probate_docs'], warning: 'Owner is deceased — death certificate and probate court order required' },
      { when: 'is_homestead == true', add_docs: ['homestead_support'], warning: 'Homestead status may affect your priority in competing claims — document it' },
    ],
    field_help: {
      claim_type_note: 'California tax-defaulted property sales governed by Rev. & Tax Code §4674–4676',
      assignment_note: 'Assignment is accepted but the assignment agreement must be notarized',
    },
    last_verified_at: '2026-06-18',
    verified_by: 'OneClickSurplusFunds ops',
    verification_notes: 'Confirmed form URL and office contact via county website June 2026',
  },
  'kern-ca': {
    enabled: true,
    claim_type: 'tax_sale_excess_proceeds',
    official_form_url: 'https://www.kerncounty.com/government/tax-collector/excess-proceeds',
    instructions_url: 'https://www.kerncounty.com/government/tax-collector/excess-proceeds',
    assignment_form_url: '',
    deadline_rule: 'Claims must be filed within 1 year from the date of the tax sale.',
    deadline_type: 'relative_to_deed_recording',
    deadline_days: 365,
    notary_required: true,
    photo_id_required: true,
    requires_separate_form_per_parcel: false,
    requires_separate_form_per_owner: false,
    allows_assignment: true,
    filing_methods: ['mail', 'in_person'],
    filing_office: 'Kern County Treasurer-Tax Collector',
    filing_address: '1115 Truxtun Ave, Bakersfield, CA 93301',
    filing_email: '',
    filing_phone: '(661) 868-3490',
    state_law: 'California Revenue & Taxation Code §4674–4676',
    allowed_roles: ['owner', 'heir', 'lienholder', 'assignee', 'poa'],
    restricted_roles: [],
    restricted_roles_notes: '',
    county_warnings: [],
    red_flags: ['1-year hard deadline from date of sale — no extensions', 'Notarization is mandatory for all filers', 'No online filing — mail or in-person only'],
    required_docs_by_role: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded deed (chain of title)', why: 'Proves your ownership interest in the property at the time of sale' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Death certificate', why: 'Establishes the former owner is deceased and you have standing as an heir' },
        { doc: 'Probate court order or Letters Testamentary', why: 'Proves your authority to represent the estate' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded lien or deed of trust', why: 'Only recorded liens qualify — verify recording before filing' },
        { doc: 'Current payoff/amount-due statement', why: 'County disburses only up to your documented lien balance' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Notarized assignment from original party of interest', why: 'Kern County will not recognize an unnotarized assignment' },
        { doc: 'Underlying proof of interest', why: 'The assignor must have had a valid claim — the county will verify this' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded or certified Power of Attorney', why: 'County must verify your legal authority to act on behalf of the principal' },
        { doc: "Principal's interest documentation", why: 'Shows the principal has a valid underlying claim you are authorized to pursue' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
    },
    conditional_docs: [
      { when: 'deceased_owner == true', add_docs: ['death_certificate'], warning: 'Owner is deceased — death certificate required' },
    ],
    field_help: {},
    last_verified_at: '2026-06-18',
    verified_by: 'OneClickSurplusFunds ops',
    verification_notes: 'Confirmed via county website June 2026',
  },
  'orange-ca': {
    enabled: true,
    claim_type: 'tax_sale_excess_proceeds',
    official_form_url: 'https://www.octreasurer.com/ttc/property-tax/defaulted-property-tax-sale/excess-proceeds-claim',
    instructions_url: 'https://www.octreasurer.com/ttc/property-tax/defaulted-property-tax-sale/excess-proceeds-claim',
    assignment_form_url: 'https://www.octreasurer.com/ttc/property-tax/defaulted-property-tax-sale/excess-proceeds-claim',
    deadline_rule: 'Claims must be filed within 1 year from the date the tax deed is recorded.',
    deadline_type: 'relative_to_deed_recording',
    deadline_days: 365,
    notary_required: true,
    photo_id_required: true,
    requires_separate_form_per_parcel: true,
    requires_separate_form_per_owner: false,
    allows_assignment: true,
    filing_methods: ['mail', 'in_person'],
    filing_office: 'Orange County Treasurer-Tax Collector',
    filing_address: '12 Civic Center Plaza, Room 104, Santa Ana, CA 92701',
    filing_email: 'ttc@ttc.ocgov.com',
    filing_phone: '(714) 834-3411',
    state_law: 'California Revenue & Taxation Code §4674–4676',
    allowed_roles: ['owner', 'heir', 'lienholder', 'assignee', 'poa'],
    restricted_roles: [],
    restricted_roles_notes: '',
    county_warnings: ['Orange County uses their own specific claim form — generic forms are not accepted', 'Contact the office to confirm the current form version before filing'],
    red_flags: ['Deadline runs from deed recordation date, not sale date', 'Separate complete packet required per parcel', 'Notarization required for all roles', 'County form only — confirm current version with office'],
    required_docs_by_role: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded deed or other title evidence', why: 'Proves your legal ownership interest at the time of sale' },
        { doc: 'Orange County "Excess Proceeds Claim Form for Parties of Interest" (notarized)', why: 'Orange County does NOT accept generic forms — use only their specific form, notarized' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Death certificate', why: 'Establishes the former owner is deceased and you have heirship standing' },
        { doc: 'Letters Testamentary or probate documentation', why: 'Proves court-authorized authority to represent the estate' },
        { doc: 'Orange County claim form (notarized)', why: 'Orange County does NOT accept generic forms' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded deed of trust or judgment lien', why: 'Only recorded liens qualify — confirm recording date precedes the tax sale' },
        { doc: 'Beneficiary statement or amount-due statement', why: 'County disburses only up to your documented lien balance' },
        { doc: 'Orange County claim form (notarized)', why: 'Orange County does NOT accept generic forms' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Notarized assignment agreement', why: 'Assignment must be notarized — county will reject unnotarized transfers' },
        { doc: "Assignor's original proof of interest", why: 'Proves the assignor had a valid claim that can legally be transferred' },
        { doc: 'Orange County claim form (notarized)', why: 'Orange County does NOT accept generic forms' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Durable Power of Attorney (recorded or certified)', why: 'County must verify your authority to act — a non-durable POA may be rejected' },
        { doc: "Principal's proof of interest", why: 'Proves the principal has a valid underlying claim you are authorized to pursue' },
        { doc: 'Orange County claim form (notarized)', why: 'Orange County does NOT accept generic forms' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
    },
    conditional_docs: [
      { when: 'deceased_owner == true', add_docs: ['death_certificate', 'probate_docs'], warning: 'Owner is deceased — additional heirship documentation required' },
    ],
    field_help: {
      assignment_note: 'Orange County accepts assignment claims — include the county-provided assignment form if available',
    },
    last_verified_at: '2026-06-18',
    verified_by: 'OneClickSurplusFunds ops',
    verification_notes: 'Confirmed form URL and office details via county website June 2026',
  },
  'brevard-fl': {
    enabled: true,
    claim_type: 'tax_deed_surplus',
    official_form_url: 'https://www.brevardclerk.us/tax-deeds',
    instructions_url: 'https://www.brevardclerk.us/tax-deeds',
    assignment_form_url: '',
    deadline_rule: 'Claims must be filed within 120 days of the date the tax deed is issued.',
    deadline_type: 'relative_to_notice_mail_date',
    deadline_days: 120,
    notary_required: true,
    photo_id_required: true,
    requires_separate_form_per_parcel: true,
    requires_separate_form_per_owner: false,
    allows_assignment: true,
    filing_methods: ['mail', 'in_person'],
    filing_office: 'Brevard County Clerk of Courts',
    filing_address: '700 S. Park Ave, Titusville, FL 32780',
    filing_email: '',
    filing_phone: '(321) 637-5413',
    state_law: 'Florida Statute §197.582',
    allowed_roles: ['owner', 'heir', 'lienholder', 'assignee', 'poa'],
    restricted_roles: [],
    restricted_roles_notes: '',
    county_warnings: ['Surplus is held by the Clerk of Courts, not the Tax Collector — file with the Clerk', 'Competing claims are adjudicated — lienholders and owners may both have valid claims'],
    red_flags: ['120-day deadline from tax deed issuance — much shorter than California', 'Court adjudication may be required if multiple parties file', 'Notarization required; originals may be required in person', 'Separate packet required per parcel'],
    required_docs_by_role: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts before any disbursement' },
        { doc: 'Evidence of ownership (recorded deed or title search)', why: 'Establishes your legal interest in the property at the time the tax deed was issued' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim — the Clerk will reject unnotarized submissions' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds paid by the Clerk' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts' },
        { doc: 'Death certificate', why: 'Establishes the former owner is deceased and you have heirship standing' },
        { doc: 'Letters of Administration or court order establishing heirship', why: 'Florida courts require formal authority to act for an estate — informal claims are typically rejected' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts' },
        { doc: 'Recorded mortgage, lien, or judgment', why: 'Only recorded liens qualify — recording date must precede tax deed issuance' },
        { doc: 'Amount-due statement / payoff figure', why: 'Clerk disburses only up to your documented lien balance — competing claimants may challenge a higher figure' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts' },
        { doc: 'Notarized assignment of rights from former owner or heir', why: 'The Clerk requires a notarized assignment — verbal or unsigned transfers are not recognized' },
        { doc: "Assignor's proof of ownership", why: 'The Clerk must verify the assignor had a valid, transferable interest' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts' },
        { doc: 'Original Power of Attorney (durable, notarized)', why: 'Florida requires a durable, notarized POA — non-durable or unnotarized POAs will be rejected' },
        { doc: "Principal's evidence of interest", why: 'Proves the principal has a valid underlying claim you are authorized to pursue' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim' },
        { doc: 'IRS W-9 form', why: 'Required for IRS 1099 reporting' },
      ],
    },
    conditional_docs: [
      { when: 'deceased_owner == true', add_docs: ['death_certificate', 'probate_docs'], warning: 'Owner is deceased — Florida courts typically require formal probate or heirship documentation' },
      { when: 'is_homestead == true', add_docs: ['homestead_support'], warning: 'Homestead status may affect priority in competing claims — document it if applicable' },
    ],
    field_help: {
      claim_type_note: 'Florida tax deed surplus governed by Florida Statute §197.582',
      homestead_note: 'Homestead status may affect disbursement priority when multiple parties file',
    },
    last_verified_at: '2026-06-18',
    verified_by: 'OneClickSurplusFunds ops',
    verification_notes: 'Confirmed via Brevard County Clerk website June 2026',
  },
};
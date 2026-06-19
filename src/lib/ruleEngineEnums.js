// ─── Rule Engine Shared Enums ─────────────────────────────────────────────────

export const RULE_SCOPE = {
  global_default: 'Global Default',
  state_default: 'State Default',
  county_override: 'County Override',
};

export const CLAIM_TYPE_LABELS = {
  tax_sale_excess_proceeds: 'Tax Sale Excess Proceeds',
  tax_deed_surplus: 'Tax Deed Surplus',
  foreclosure_surplus: 'Foreclosure Surplus',
  unclaimed_funds_other: 'Unclaimed Funds (Other)',
};

export const CLAIMANT_ROLE_LABELS = {
  owner: 'Owner / Titleholder',
  heir: 'Heir',
  lienholder: 'Lienholder / Creditor',
  assignee: 'Assignee',
  trustee: 'Trustee',
  poa: 'Attorney-in-Fact (POA)',
  corporation: 'Corporation',
  llc: 'LLC',
  partnership: 'Partnership',
  estate_representative: 'Estate Representative',
  third_party_representative: 'Third-Party Representative',
};

export const REQUIREMENT_TYPE_LABELS = {
  document: 'Document',
  form: 'Form',
  signature: 'Signature',
  notarization: 'Notarization',
  filing_deadline: 'Filing Deadline',
  mailing_instruction: 'Mailing Instruction',
  identity_verification: 'Identity Verification',
  county_warning: 'County Warning',
  role_restriction: 'Role Restriction',
  packet_rule: 'Packet Rule',
};

export const REQUIREMENT_STATUS_LABELS = {
  required: 'Required',
  conditional: 'Conditional',
  optional: 'Optional',
  prohibited: 'Prohibited',
  informational: 'Informational',
};

export const REQUIREMENT_STATUS_COLORS = {
  required: 'bg-red-100 text-red-800 border-red-200',
  conditional: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  optional: 'bg-blue-100 text-blue-800 border-blue-200',
  prohibited: 'bg-gray-100 text-gray-700 border-gray-200',
  informational: 'bg-muted text-muted-foreground border-border',
};

export const DEADLINE_TRIGGER_LABELS = {
  tax_deed_recording_date: 'Tax Deed Recording Date',
  notice_mailed_date: 'Notice Mailed Date',
  sale_date: 'Sale Date',
  county_decision_date: 'County Decision Date',
  manual: 'Manual (Verify with County)',
  unknown: 'Unknown',
};

export const RULE_OPERATOR_LABELS = {
  equals: 'equals',
  not_equals: 'does not equal',
  in_list: 'is one of',
  not_in_list: 'is not one of',
  exists: 'exists',
  not_exists: 'does not exist',
  boolean_true: 'is true',
  boolean_false: 'is false',
};

export const RULE_PRIORITY_LABELS = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  critical: 'Critical',
};

export const RULE_PRIORITY_COLORS = {
  low: 'bg-muted text-muted-foreground',
  normal: 'bg-blue-100 text-blue-800',
  high: 'bg-orange-100 text-orange-800',
  critical: 'bg-red-100 text-red-800',
};

export const VALIDATION_STATUS_LABELS = {
  draft: 'Draft',
  reviewed: 'Reviewed',
  production_ready: 'Production Ready',
  deprecated: 'Deprecated',
  broken: 'Broken',
};

export const VALIDATION_STATUS_COLORS = {
  draft: 'bg-muted text-muted-foreground',
  reviewed: 'bg-blue-100 text-blue-800',
  production_ready: 'bg-green-100 text-green-800',
  deprecated: 'bg-gray-200 text-gray-600',
  broken: 'bg-red-100 text-red-800',
};

// Canonical requirement key catalog
export const REQUIREMENT_KEY_LABELS = {
  claim_form: 'Claim Form',
  photo_id: 'Government-Issued Photo ID',
  notarized_identity_verification: 'Notarized Identity Verification',
  recorded_deed: 'Recorded Deed / Title Evidence',
  recorded_lien: 'Recorded Lien / Deed of Trust',
  trust_deed: 'Trust Deed',
  promissory_note: 'Promissory Note',
  assignment_form: 'Assignment Form',
  assignment_disclosure_affidavit: 'Assignment Disclosure Affidavit',
  death_certificate: 'Death Certificate',
  probate_docs: 'Letters Testamentary / Probate Docs',
  will_copy: 'Copy of Will',
  birth_certificate: 'Birth Certificate',
  marriage_certificate: 'Marriage Certificate',
  divorce_document: 'Divorce / Dissolution Document',
  statement_of_amount_due: 'Statement of Amount Due',
  trust_agreement: 'Trust Agreement',
  certification_of_trust: 'Certification of Trust',
  declaration_of_trustee: 'Declaration of Trustee',
  articles_of_incorporation: 'Articles of Incorporation',
  corporate_bylaws: 'Corporate Bylaws',
  board_resolution: 'Board Resolution',
  certificate_of_status: 'Certificate of Status / Good Standing',
  foreign_registration: 'Foreign Entity Registration',
  partnership_agreement: 'Partnership Agreement',
  authority_letter: 'Authority Letter',
  fictitious_business_name_statement: 'Fictitious Business Name Statement',
  w9: 'IRS W-9 Form',
  supporting_occupancy_docs: 'Supporting Occupancy Documents',
  repair_receipts: 'Repair / Improvement Receipts',
  utility_bills: 'Utility Bills',
  court_order: 'Court Order',
  poa_document: 'Power of Attorney Document',
  representative_affidavit: 'Representative Affidavit',
  other: 'Other',
};

// Supported condition fields
export const CONDITION_FIELDS = [
  { value: 'claim.claim_type', label: 'Claim Type' },
  { value: 'claimant.role', label: 'Claimant Role' },
  { value: 'claimant.entity_type', label: 'Entity Type' },
  { value: 'claim.has_assignment', label: 'Has Assignment' },
  { value: 'claim.has_deceased_owner', label: 'Deceased Owner' },
  { value: 'claim.ownership_type', label: 'Ownership Type' },
  { value: 'claim.parcel_count', label: 'Parcel Count' },
  { value: 'claim.state_code', label: 'State Code' },
  { value: 'claim.county_name', label: 'County Name' },
  { value: 'claim.has_trust', label: 'Has Trust' },
  { value: 'claim.has_poa', label: 'Has POA' },
  { value: 'claim.has_business_claimant', label: 'Business Claimant' },
  { value: 'claim.is_joint_owner_case', label: 'Joint Owners' },
  { value: 'claim.is_foreign_entity', label: 'Foreign Entity' },
  { value: 'claim.has_lien', label: 'Has Lien' },
  { value: 'claim.notice_mailed_date', label: 'Notice Mailed Date' },
  { value: 'claim.tax_deed_recording_date', label: 'Tax Deed Recording Date' },
];

export const INSTRUCTION_TYPE_LABELS = {
  mailing_instructions: 'Mailing Instructions',
  county_warning: 'County Warning',
  filing_note: 'Filing Note',
  cover_sheet_note: 'Cover Sheet Note',
  submission_prep: 'Submission Prep',
  claimant_communication: 'Claimant Communication',
  deadline_note: 'Deadline Note',
  general: 'General',
};
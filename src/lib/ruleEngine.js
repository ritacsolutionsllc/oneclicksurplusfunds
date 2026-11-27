// ─── County Packet Requirement Rule Engine ────────────────────────────────────
// Evaluates CountyRuleSet + CountyRequirementRule records against a claim/claimant
// context, producing a structured requirement output for downstream modules.

import { base44 } from '@/api/base44Client';

// ─── Condition evaluator ──────────────────────────────────────────────────────

function resolveField(field, ctx) {
  const parts = field.split('.');
  let cur = ctx;
  for (const p of parts) {
    if (cur == null) return undefined;
    cur = cur[p];
  }
  return cur;
}

function evalConditionItem(item, ctx) {
  const val = resolveField(item.field, ctx);
  switch (item.operator) {
    case 'equals':        return String(val) === String(item.value);
    case 'not_equals':    return String(val) !== String(item.value);
    case 'in_list':       return Array.isArray(item.value) ? item.value.includes(val) : String(val) === String(item.value);
    case 'not_in_list':   return Array.isArray(item.value) ? !item.value.includes(val) : String(val) !== String(item.value);
    case 'exists':        return val !== undefined && val !== null && val !== '';
    case 'not_exists':    return val === undefined || val === null || val === '';
    case 'boolean_true':  return val === true || val === 'true' || val === 1;
    case 'boolean_false': return val === false || val === 'false' || val === 0 || val === null || val === undefined;
    default: return false;
  }
}

export function evaluateCondition(conditionJson, ctx) {
  if (!conditionJson) return true; // no condition → always applies
  let parsed;
  try {
    parsed = typeof conditionJson === 'string' ? JSON.parse(conditionJson) : conditionJson;
  } catch {
    return false;
  }

  if (parsed.all) return parsed.all.every(c => evalConditionItem(c, ctx));
  if (parsed.any) return parsed.any.some(c => evalConditionItem(c, ctx));
  if (parsed.none) return !parsed.none.some(c => evalConditionItem(c, ctx));
  // Flat single condition
  if (parsed.field) return evalConditionItem(parsed, ctx);
  return true;
}

// ─── Rule set loader ──────────────────────────────────────────────────────────

/**
 * Load all applicable rule sets for a county+state+claimType, ordered by precedence:
 * county_override > state_default > global_default
 */
export async function loadRuleSets({ countySlug, state, claimType }) {
  if (!claimType) return []; // every rule set is claim-type scoped; without one nothing can match

  // Scope, county and state are the predicates the query can express — read only those sets.
  const scoped = [];
  if (countySlug) scoped.push(base44.entities.CountyRuleSet.filter({ active: true, scope: 'county_override', county_slug: countySlug }));
  if (state) scoped.push(base44.entities.CountyRuleSet.filter({ active: true, scope: 'state_default', state }));
  scoped.push(base44.entities.CountyRuleSet.filter({ active: true, scope: 'global_default' }));

  const all = (await Promise.all(scoped)).flat();
  const scored = all
    // An unset claim_type on a rule set applies to every claim type, so it stays a local check.
    .filter(rs => !rs.claim_type || rs.claim_type === claimType)
    .map(rs => ({
      ...rs,
      _precedence: rs.scope === 'county_override' ? 3 : rs.scope === 'state_default' ? 2 : 1,
    }))
    .sort((a, b) => b._precedence - a._precedence);
  return scored;
}

/**
 * Load requirement rules for an array of rule set IDs
 */
export async function loadRules(ruleSetIds) {
  if (!ruleSetIds.length) return [];
  const all = await base44.entities.CountyRequirementRule.filter({ active: true, rule_set_id: { $in: ruleSetIds } });
  return all.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
}

/**
 * Load deadline rules for an array of rule set IDs
 */
export async function loadDeadlineRules(ruleSetIds) {
  if (!ruleSetIds.length) return [];
  const all = await base44.entities.CountyDeadlineRule.filter({ active: true, rule_set_id: { $in: ruleSetIds } });
  return all;
}

/**
 * Load instruction blocks for an array of rule set IDs
 */
export async function loadInstructionBlocks(ruleSetIds) {
  if (!ruleSetIds.length) return [];
  const all = await base44.entities.CountyInstructionBlock.filter({ active: true, rule_set_id: { $in: ruleSetIds } });
  return all.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
}

// ─── Context builder ──────────────────────────────────────────────────────────

/**
 * Build evaluation context from a Claim + Claimant record pair.
 * Downstream: pass this to evaluateCondition().
 */
export function buildEvalContext({ claim, claimant }) {
  return {
    claim: {
      claim_type: claim?.claim_type || 'tax_sale_excess_proceeds',
      state_code: claim?.state || '',
      county_name: claim?.county_name || '',
      parcel_count: claim?.parcel_count || 1,
      ownership_type: claim?.ownership_type || 'individual',
      has_assignment: !!claim?.has_assignment,
      has_deceased_owner: !!claim?.has_deceased_owner || claimant?.claimant_role === 'heir',
      has_trust: !!claim?.has_trust || claimant?.claimant_type === 'trust',
      has_poa: !!claim?.has_poa || claimant?.claimant_role === 'poa',
      has_business_claimant: ['trust', 'business', 'heir_group'].includes(claimant?.claimant_type),
      is_joint_owner_case: !!claim?.is_joint_owner_case,
      is_foreign_entity: !!claim?.is_foreign_entity,
      has_lien: claimant?.claimant_role === 'lienholder' || !!claim?.has_lien,
      notice_mailed_date: claim?.notice_mailing_date || null,
      tax_deed_recording_date: claim?.deed_recording_date || null,
    },
    claimant: {
      role: claimant?.claimant_role || claim?.claimant_role || 'owner',
      entity_type: claimant?.claimant_type || 'individual',
    },
  };
}

// ─── Main evaluator ───────────────────────────────────────────────────────────

/**
 * Full rule engine evaluation.
 * Returns a structured EngineResult object consumed by downstream modules.
 */
export async function evaluateRules({ claim, claimant }) {
  const countySlug = claim?.county_slug || '';
  const state = claim?.state || '';
  const claimType = claim?.claim_type || 'tax_sale_excess_proceeds';

  const ruleSets = await loadRuleSets({ countySlug, state, claimType });
  if (!ruleSets.length) return buildEmptyResult({ claim, claimant });

  const ruleSetIds = ruleSets.map(rs => rs.id);
  const [rules, deadlineRules, instructionBlocks] = await Promise.all([
    loadRules(ruleSetIds),
    loadDeadlineRules(ruleSetIds),
    loadInstructionBlocks(ruleSetIds),
  ]);

  const ctx = buildEvalContext({ claim, claimant });
  const primaryRuleSet = ruleSets[0]; // highest precedence

  // Deduplicate rules: county_override wins over state_default wins over global
  const seenKeys = new Set();
  const effectiveRules = [];
  for (const rs of ruleSets) {
    const rsRules = rules.filter(r => r.rule_set_id === rs.id);
    for (const rule of rsRules) {
      const key = `${rule.requirement_key}:${rule.requirement_type}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        effectiveRules.push({ ...rule, _source_scope: rs.scope });
      }
    }
  }

  // Evaluate each rule against context
  const outputs = [];
  for (const rule of effectiveRules) {
    const applies = evaluateCondition(rule.condition_json, ctx);
    if (!applies && rule.status !== 'conditional') continue;
    if (!applies && rule.status === 'conditional') continue; // conditional but condition not met → skip
    if (applies) {
      let out = {};
      try { out = rule.output_json ? JSON.parse(rule.output_json) : {}; } catch {}
      outputs.push({
        requirement_key: rule.requirement_key,
        requirement_type: rule.requirement_type,
        status: rule.status,
        priority: rule.priority || 'normal',
        display_label: out.display_label || rule.rule_name,
        help_text: out.help_text || '',
        blocking: out.blocking ?? (rule.priority === 'critical'),
        notarization_required: out.notarization_required ?? false,
        show_in_checklist: out.show_in_checklist ?? true,
        show_in_packet: out.show_in_packet ?? true,
        show_in_intake: out.show_in_intake ?? true,
        warning_text: out.warning_text || '',
        separate_per_parcel: out.separate_per_parcel ?? false,
        generated_from_rule: rule.id,
        source_scope: rule._source_scope,
        sort_order: rule.sort_order || 0,
      });
    }
  }

  outputs.sort((a, b) => a.sort_order - b.sort_order);

  // Compute deadline
  const deadlineResult = computeDeadline(deadlineRules, claim);

  // Compute packet blockers
  const blockers = outputs.filter(o => o.blocking && o.status === 'required');
  const warnings = collectWarnings(primaryRuleSet, instructionBlocks, outputs);

  return {
    rule_sets: ruleSets,
    primary_rule_set: primaryRuleSet,
    effective_rules: effectiveRules,
    outputs,
    required_docs: outputs.filter(o => o.status === 'required' && o.show_in_checklist),
    optional_docs: outputs.filter(o => o.status === 'optional' && o.show_in_checklist),
    informational: outputs.filter(o => o.status === 'informational'),
    packet_blockers: blockers,
    county_warnings: warnings,
    notarization_required: primaryRuleSet.notarized_claim_form_required || outputs.some(o => o.notarization_required),
    separate_per_parcel: primaryRuleSet.separate_claim_per_parcel,
    files_reviewed_only_after_deadline: primaryRuleSet.files_reviewed_only_after_deadline,
    originals_required: primaryRuleSet.originals_required,
    filing_instructions: buildFilingInstructions(primaryRuleSet),
    deadline: deadlineResult,
    instruction_blocks: instructionBlocks,
    ctx,
    evaluated_at: new Date().toISOString(),
  };
}

function buildEmptyResult({ claim, claimant }) {
  return {
    rule_sets: [],
    primary_rule_set: null,
    effective_rules: [],
    outputs: [],
    required_docs: [],
    optional_docs: [],
    informational: [],
    packet_blockers: [],
    county_warnings: ['No rule set found for this county/claim type. Configure rules in the Admin Rule Editor.'],
    notarization_required: false,
    separate_per_parcel: false,
    files_reviewed_only_after_deadline: false,
    originals_required: false,
    filing_instructions: null,
    deadline: null,
    instruction_blocks: [],
    ctx: buildEvalContext({ claim, claimant }),
    evaluated_at: new Date().toISOString(),
  };
}

function computeDeadline(deadlineRules, claim) {
  if (!deadlineRules.length) return null;
  const rule = deadlineRules[0]; // primary deadline rule
  let triggerDate = null;
  if (rule.trigger_type === 'tax_deed_recording_date') triggerDate = claim?.deed_recording_date;
  else if (rule.trigger_type === 'notice_mailed_date') triggerDate = claim?.notice_mailing_date;
  else if (rule.trigger_type === 'sale_date') triggerDate = claim?.sale_date;

  let deadlineDate = null;
  let daysRemaining = null;
  let urgencyLevel = 'none';

  if (triggerDate && rule.trigger_offset_days) {
    const trigger = new Date(triggerDate);
    deadlineDate = new Date(trigger.getTime() + rule.trigger_offset_days * 86400000);
    daysRemaining = Math.ceil((deadlineDate - new Date()) / 86400000);
    if (daysRemaining <= 0) urgencyLevel = 'expired';
    else if (daysRemaining <= (rule.critical_threshold_days || 7)) urgencyLevel = 'critical';
    else if (daysRemaining <= (rule.warning_threshold_days || 30)) urgencyLevel = 'warning';
    else urgencyLevel = 'ok';
  }

  return {
    rule,
    trigger_date: triggerDate,
    deadline_date: deadlineDate ? deadlineDate.toISOString().split('T')[0] : null,
    days_remaining: daysRemaining,
    urgency_level: urgencyLevel,
    description: rule.deadline_description,
    filing_window_type: rule.filing_window_type,
  };
}

function collectWarnings(ruleSet, instructionBlocks, outputs) {
  const warnings = [];
  if (ruleSet?.separate_claim_per_parcel) warnings.push('Separate complete packet required per parcel — one combined filing will be rejected.');
  if (ruleSet?.files_reviewed_only_after_deadline) warnings.push('County cannot begin review until the full filing period has expired.');
  if (ruleSet?.originals_required) warnings.push('Original documents required — do not submit photocopies.');
  if (ruleSet?.notarized_claim_form_required) warnings.push('Claim form must be notarized before submission.');
  if (ruleSet?.must_be_postmarked_by_deadline) warnings.push('Must be postmarked by the deadline date.');
  if (ruleSet?.must_be_received_by_deadline) warnings.push('Must be received by the county by the deadline date — allow mail time.');
  for (const block of instructionBlocks.filter(b => b.instruction_type === 'county_warning')) {
    warnings.push(block.body);
  }
  return warnings;
}

function buildFilingInstructions(ruleSet) {
  if (!ruleSet) return null;
  return {
    office: ruleSet.filing_office,
    department: ruleSet.filing_department,
    address: ruleSet.filing_address,
    phone: ruleSet.filing_phone,
    email: ruleSet.filing_email,
    portal_url: ruleSet.filing_portal_url,
    methods: ruleSet.filing_methods || [],
    in_person_allowed: ruleSet.in_person_allowed,
    portal_allowed: ruleSet.portal_allowed,
    originals_required: ruleSet.originals_required,
    notary_required: ruleSet.notarized_claim_form_required,
    disclaimer: ruleSet.county_disclaimer_text,
    state_law: ruleSet.state_law_citation,
  };
}

// ─── Validation engine ────────────────────────────────────────────────────────

export function validateRuleSet(ruleSet, rules, deadlineRules, instructionBlocks) {
  const checks = [];

  checks.push({ label: 'County slug set', status: ruleSet.county_slug || ruleSet.scope === 'global_default' ? 'pass' : 'fail', note: 'County slug required for county_override scope' });
  checks.push({ label: 'Claim type set', status: ruleSet.claim_type ? 'pass' : 'fail', note: 'Claim type must be specified' });
  checks.push({ label: 'At least one requirement rule', status: rules.length > 0 ? 'pass' : 'fail', note: 'No requirement rules defined' });
  checks.push({ label: 'Claim form rule exists', status: rules.some(r => r.requirement_key === 'claim_form') ? 'pass' : 'warning', note: 'No claim form rule found' });
  checks.push({ label: 'Photo ID rule exists', status: rules.some(r => r.requirement_key === 'photo_id') ? 'pass' : 'warning', note: 'No photo ID rule found' });
  checks.push({ label: 'At least one deadline rule', status: deadlineRules.length > 0 ? 'pass' : 'fail', note: 'No deadline rules defined' });
  checks.push({ label: 'Mailing instructions exist', status: ruleSet.filing_address || instructionBlocks.some(b => b.instruction_type === 'mailing_instructions') ? 'pass' : 'warning', note: 'No mailing address or instruction block' });
  checks.push({ label: 'All active rules have display labels', status: rules.filter(r => r.active).every(r => {
    try { const o = JSON.parse(r.output_json || '{}'); return !!o.display_label; } catch { return false; }
  }) ? 'pass' : 'warning', note: 'Some rules are missing display labels in output_json' });
  checks.push({ label: 'All blocking rules have help text', status: rules.filter(r => {
    try { const o = JSON.parse(r.output_json || '{}'); return o.blocking; } catch { return false; }
  }).every(r => {
    try { const o = JSON.parse(r.output_json || '{}'); return !!o.help_text; } catch { return false; }
  }) ? 'pass' : 'warning', note: 'Blocking rules should have help text' });
  checks.push({ label: 'Last reviewed date set', status: ruleSet.last_reviewed_at ? 'pass' : 'warning', note: 'No last reviewed date — filers cannot assess data freshness' });
  checks.push({ label: 'Validation status', status: ruleSet.validation_status === 'production_ready' ? 'pass' : ruleSet.validation_status === 'broken' ? 'fail' : 'warning', note: `Current status: ${ruleSet.validation_status}` });

  return checks;
}

// ─── Seed rule templates ──────────────────────────────────────────────────────
// Used by admin editor to populate new rule sets from templates

export const RULE_TEMPLATES = {
  ca_state_default: {
    ruleSet: {
      scope: 'state_default',
      state: 'CA',
      claim_type: 'tax_sale_excess_proceeds',
      version_label: 'CA-Default-v1',
      notarized_claim_form_required: true,
      originals_required: false,
      separate_claim_per_parcel: false,
      files_reviewed_only_after_deadline: false,
      allows_assignment: true,
      state_law_citation: 'California Revenue & Taxation Code §4674–4676',
      notes: 'California state default for tax sale excess proceeds. Counties may override.',
    },
    deadlineRules: [
      {
        deadline_name: 'CA 1-Year Tax Deed Recording Deadline',
        trigger_type: 'tax_deed_recording_date',
        trigger_offset_days: 365,
        filing_window_type: 'received',
        deadline_description: 'Claim must be filed within one year of the date the tax deed was recorded.',
        warning_threshold_days: 60,
        critical_threshold_days: 14,
      },
    ],
    requirements: buildCAStateRequirements(),
  },
  fl_state_default: {
    ruleSet: {
      scope: 'state_default',
      state: 'FL',
      claim_type: 'tax_deed_surplus',
      version_label: 'FL-Default-v1',
      notarized_claim_form_required: true,
      originals_required: false,
      separate_claim_per_parcel: true,
      files_reviewed_only_after_deadline: false,
      allows_assignment: true,
      state_law_citation: 'Florida Statute §197.582',
      notes: 'Florida state default for tax deed surplus. Counties may override.',
    },
    deadlineRules: [
      {
        deadline_name: 'FL Notice Mailed Deadline',
        trigger_type: 'notice_mailed_date',
        trigger_offset_days: 120,
        filing_window_type: 'received',
        deadline_description: 'Claim must be filed within 120 days of the date the surplus notice was mailed.',
        warning_threshold_days: 30,
        critical_threshold_days: 7,
      },
    ],
    requirements: buildFLStateRequirements(),
  },
};

function buildCAStateRequirements() {
  return [
    { requirement_key: 'claim_form', rule_name: 'CA Claim Form', requirement_type: 'form', status: 'required', priority: 'critical', sort_order: 1,
      output_json: JSON.stringify({ display_label: 'Completed Excess Proceeds Claim Form (notarized)', help_text: 'California requires a notarized claim form. Unnotarized submissions are rejected.', blocking: true, show_in_checklist: true, show_in_packet: true, notarization_required: true }) },
    { requirement_key: 'photo_id', rule_name: 'Photo ID', requirement_type: 'identity_verification', status: 'required', priority: 'critical', sort_order: 2,
      output_json: JSON.stringify({ display_label: 'Government-Issued Photo ID', help_text: 'Required for identity verification before any county disbursement.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'w9', rule_name: 'IRS W-9', requirement_type: 'document', status: 'required', priority: 'high', sort_order: 3,
      output_json: JSON.stringify({ display_label: 'IRS W-9 Form', help_text: 'Required for IRS 1099 reporting on surplus proceeds paid by the county.', blocking: false, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'recorded_deed', rule_name: 'Owner Recorded Deed', requirement_type: 'document', status: 'conditional', priority: 'high', sort_order: 4,
      condition_json: JSON.stringify({ any: [{ field: 'claimant.role', operator: 'equals', value: 'owner' }, { field: 'claimant.role', operator: 'equals', value: 'estate_representative' }] }),
      output_json: JSON.stringify({ display_label: 'Recorded Deed / Title Evidence', help_text: 'Proves your legal ownership interest in the property at the time of the tax sale.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'death_certificate', rule_name: 'Death Certificate for Heir', requirement_type: 'document', status: 'conditional', priority: 'critical', sort_order: 5,
      condition_json: JSON.stringify({ any: [{ field: 'claimant.role', operator: 'equals', value: 'heir' }, { field: 'claim.has_deceased_owner', operator: 'boolean_true' }] }),
      output_json: JSON.stringify({ display_label: 'Death Certificate of Former Owner', help_text: 'Establishes the original owner is deceased and you have heirship standing.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'probate_docs', rule_name: 'Probate / Letters for Heir', requirement_type: 'document', status: 'conditional', priority: 'critical', sort_order: 6,
      condition_json: JSON.stringify({ any: [{ field: 'claimant.role', operator: 'equals', value: 'heir' }, { field: 'claimant.role', operator: 'equals', value: 'estate_representative' }] }),
      output_json: JSON.stringify({ display_label: 'Letters Testamentary or Letters of Administration', help_text: 'Proves court-authorized authority to represent the estate.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'recorded_lien', rule_name: 'Recorded Lien for Lienholder', requirement_type: 'document', status: 'conditional', priority: 'critical', sort_order: 7,
      condition_json: JSON.stringify({ field: 'claimant.role', operator: 'equals', value: 'lienholder' }),
      output_json: JSON.stringify({ display_label: 'Recorded Lien / Deed of Trust / Judgment', help_text: 'Only recorded liens qualify. Verify your lien was recorded before the sale date.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'statement_of_amount_due', rule_name: 'Statement of Amount Due for Lienholder', requirement_type: 'document', status: 'conditional', priority: 'high', sort_order: 8,
      condition_json: JSON.stringify({ field: 'claimant.role', operator: 'equals', value: 'lienholder' }),
      output_json: JSON.stringify({ display_label: 'Statement of Amount Due (Payoff Statement)', help_text: 'County disburses only up to your documented lien balance. Must state original amount, payments received, and amount still due.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'assignment_form', rule_name: 'Assignment Form for Assignee', requirement_type: 'document', status: 'conditional', priority: 'critical', sort_order: 9,
      condition_json: JSON.stringify({ field: 'claimant.role', operator: 'equals', value: 'assignee' }),
      output_json: JSON.stringify({ display_label: 'Notarized Assignment Agreement', help_text: 'Assignment must be notarized. The county will not recognize unsigned or unnotarized transfers.', blocking: true, show_in_checklist: true, show_in_packet: true, notarization_required: true }) },
    { requirement_key: 'poa_document', rule_name: 'POA Document', requirement_type: 'document', status: 'conditional', priority: 'critical', sort_order: 10,
      condition_json: JSON.stringify({ any: [{ field: 'claimant.role', operator: 'equals', value: 'poa' }, { field: 'claim.has_poa', operator: 'boolean_true' }] }),
      output_json: JSON.stringify({ display_label: 'Power of Attorney Document', help_text: 'County must verify your legal authority to act on behalf of the principal.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'trust_agreement', rule_name: 'Trust Agreement for Trustee', requirement_type: 'document', status: 'conditional', priority: 'high', sort_order: 11,
      condition_json: JSON.stringify({ any: [{ field: 'claimant.role', operator: 'equals', value: 'trustee' }, { field: 'claim.has_trust', operator: 'boolean_true' }] }),
      output_json: JSON.stringify({ display_label: 'Trust Agreement or Certification of Trust', help_text: 'County requires trust documentation to verify trustee authority and trust terms.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'articles_of_incorporation', rule_name: 'Corp/LLC Authority Docs', requirement_type: 'document', status: 'conditional', priority: 'high', sort_order: 12,
      condition_json: JSON.stringify({ any: [{ field: 'claimant.role', operator: 'equals', value: 'corporation' }, { field: 'claimant.role', operator: 'equals', value: 'llc' }] }),
      output_json: JSON.stringify({ display_label: 'Articles of Incorporation / LLC Formation Docs', help_text: 'Establishes the entity\'s legal existence and authority to file a claim.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'certificate_of_status', rule_name: 'Certificate of Good Standing', requirement_type: 'document', status: 'conditional', priority: 'normal', sort_order: 13,
      condition_json: JSON.stringify({ any: [{ field: 'claimant.role', operator: 'equals', value: 'corporation' }, { field: 'claimant.role', operator: 'equals', value: 'llc' }, { field: 'claimant.role', operator: 'equals', value: 'partnership' }] }),
      output_json: JSON.stringify({ display_label: 'Certificate of Status / Good Standing', help_text: 'Some counties require proof the entity is in good standing with the state.', blocking: false, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'foreign_registration', rule_name: 'Foreign Entity Registration', requirement_type: 'document', status: 'conditional', priority: 'normal', sort_order: 14,
      condition_json: JSON.stringify({ field: 'claim.is_foreign_entity', operator: 'boolean_true' }),
      output_json: JSON.stringify({ display_label: 'Foreign Entity Registration / Qualification', help_text: 'Required if the claimant entity is registered in a state other than where the property is located.', blocking: false, show_in_checklist: true, show_in_packet: true }) },
    { requirement_key: 'partnership_agreement', rule_name: 'Partnership Agreement', requirement_type: 'document', status: 'conditional', priority: 'normal', sort_order: 15,
      condition_json: JSON.stringify({ field: 'claimant.role', operator: 'equals', value: 'partnership' }),
      output_json: JSON.stringify({ display_label: 'Partnership Agreement', help_text: 'Establishes the partnership\'s existence and the filing party\'s authority.', blocking: true, show_in_checklist: true, show_in_packet: true }) },
  ];
}

function buildFLStateRequirements() {
  const base = buildCAStateRequirements();
  // Override statement_of_amount_due to require notarization in FL
  return base.map(r => {
    if (r.requirement_key === 'statement_of_amount_due') {
      const out = JSON.parse(r.output_json);
      out.notarization_required = true;
      out.help_text = 'Florida counties typically require the statement of amount due to be notarized.';
      return { ...r, output_json: JSON.stringify(out) };
    }
    if (r.requirement_key === 'w9') {
      const out = JSON.parse(r.output_json);
      out.help_text = 'W-9 required before distribution in Florida counties.';
      return { ...r, output_json: JSON.stringify(out) };
    }
    return r;
  });
}
// Template library for the surplus-funds claim workflow.
// Free users can browse titles + a short preview.
// Pro users get the full body + copy actions.
//
// Schema: { id, category, title, body, placeholders?, isPro, stageTrigger? }

export const TEMPLATE_CATEGORIES = [
  { key: 'initial_outreach', label: 'Initial Outreach', description: 'First-touch messages introducing a possible surplus claim.' },
  { key: 'qualification', label: 'Lead Qualification', description: 'Confirm interest, eligibility, and role of the claimant.' },
  { key: 'verification', label: 'Identity & Ownership', description: 'Request ID, ownership proof, and heirship documentation.' },
  { key: 'doc_requests', label: 'Document Requests', description: 'Notary, missing documents, and packet-completion requests.' },
  { key: 'status_updates', label: 'Status Updates', description: 'Filing, pending, approval, payout, and closure updates.' },
  { key: 'reminders', label: 'Reminders & Follow-ups', description: 'Gentle nudges and deadline reminders for pending claimants.' },
  { key: 'client_comms', label: 'Client Communications', description: 'Welcome, authorization, document receipt, and county follow-up.' },
  { key: 'internal_sops', label: 'Internal SOPs', description: 'Review, intake QA, assignment, and escalation checklists.' },
  { key: 'county_checklists', label: 'County Checklists', description: 'Pre-filing packet checklists by claimant type.' },
  { key: 'county_variants', label: 'State / County Variants', description: 'State-specific wording for CA, NY, PA, NC, FL, and federal.' },
];

export const TEMPLATES = [
  // 1) INITIAL OUTREACH
  {
    id: 't01-initial-outreach',
    category: 'initial_outreach',
    title: 'Possible Surplus Funds Match Found',
    description: 'First-touch message introducing the opportunity.',
    placeholders: ['claimant_name', 'county_or_property'],
    isPro: false,
    stageTrigger: 'intake',
    body: `Hi {claimant_name}, we found a possible surplus funds opportunity connected to {county_or_property}. If you'd like us to review it, reply to this message and we'll send the next steps and required documents.`,
  },

  // 2) LEAD QUALIFICATION
  {
    id: 't02-confirm-relationship',
    category: 'qualification',
    title: 'Confirm Your Relationship to the Claim',
    description: 'Identify whether the contact is owner, heir, beneficiary, or rep.',
    placeholders: ['claimant_name'],
    isPro: false,
    stageTrigger: 'researching',
    body: `Hi {claimant_name}, before we move forward, please confirm whether you are the former owner, heir, beneficiary, or authorized representative for this claim. This helps us route your case correctly.`,
  },

  // 3) IDENTITY VERIFICATION
  {
    id: 't03-government-id',
    category: 'verification',
    title: 'Government ID Needed',
    description: 'Request a valid government-issued photo ID.',
    placeholders: ['claimant_name'],
    isPro: false,
    stageTrigger: 'researching',
    body: `To continue with your claim, please send a clear copy of a valid government-issued photo ID for {claimant_name}. Once received, we'll review it and move to the next step.`,
  },

  // 4) OWNERSHIP PROOF
  {
    id: 't04-ownership-proof',
    category: 'verification',
    title: 'Proof of Connection to Property',
    description: 'Request deed, tax bill, or other county-accepted proof.',
    placeholders: [],
    isPro: true,
    stageTrigger: 'researching',
    body: `Please send any document that helps show your connection to the property, such as a deed, mortgage statement, tax bill, title record, or other county-accepted proof.`,
  },

  // 5) HEIR / ESTATE
  {
    id: 't05-heir-estate-docs',
    category: 'verification',
    title: 'Heirship or Estate Documents Needed',
    description: 'Request estate / probate / heirship documents.',
    placeholders: [],
    isPro: true,
    stageTrigger: 'researching',
    body: `If you are claiming on behalf of a deceased owner, please send the death certificate, proof of heirship or probate documentation, and any county-required estate papers.`,
  },

  // 6) NOTARY REQUEST
  {
    id: 't06-notary-request',
    category: 'doc_requests',
    title: 'Notarized Signature Required',
    description: 'Ask the claimant to notarize and return the packet.',
    placeholders: [],
    isPro: true,
    stageTrigger: 'packet_prep',
    body: `The county requires a notarized signature on the claim packet. Please complete the attached form, sign it in front of a notary, and return the notarized copy.`,
  },

  // 7) MISSING DOCS FOLLOW-UP
  {
    id: 't07-missing-docs',
    category: 'doc_requests',
    title: 'One or More Items Are Still Missing',
    description: 'Polite nudge listing remaining required items.',
    placeholders: ['claimant_name'],
    isPro: false,
    stageTrigger: 'packet_prep',
    body: `Hi {claimant_name}, we're close to finishing your claim, but we still need one or more documents before we can submit it. Please review the list below and send the missing items when ready.`,
  },

  // 8) FILING CONFIRMATION
  {
    id: 't08-filing-confirmation',
    category: 'status_updates',
    title: 'Your Claim Has Been Submitted',
    description: 'Confirm to the claimant that the packet has been filed.',
    placeholders: [],
    isPro: false,
    stageTrigger: 'submitted',
    body: `Good news — your claim packet has been completed and submitted for filing. We'll keep tracking the case and send you an update when we receive the next response.`,
  },

  // 9) PENDING STATUS
  {
    id: 't09-pending-status',
    category: 'status_updates',
    title: 'Claim Status Is Pending Review',
    description: 'Hold-pattern update while waiting for the county.',
    placeholders: [],
    isPro: false,
    stageTrigger: 'awaiting_response',
    body: `Your claim is currently pending review with the county. At this stage, we're waiting for processing or a response from the relevant office.`,
  },

  // 10) ADDITIONAL INFO REQUEST
  {
    id: 't10-additional-info',
    category: 'status_updates',
    title: 'Additional Information Requested',
    description: 'Relay a county request for more information.',
    placeholders: [],
    isPro: true,
    stageTrigger: 'awaiting_response',
    body: `The county has requested more information before continuing the claim. Please review the request below and send the needed item(s) as soon as possible.`,
  },

  // 11) APPROVAL UPDATE
  {
    id: 't11-approval-update',
    category: 'status_updates',
    title: 'Claim Advanced to the Next Stage',
    description: 'Notify the claimant that approval or payout is in motion.',
    placeholders: [],
    isPro: false,
    stageTrigger: 'approved',
    body: `Great news — your claim has advanced to the next stage and may be approved or queued for payout. We'll continue monitoring it and share the next update as soon as it becomes available.`,
  },

  // 12) PAYOUT UPDATE
  {
    id: 't12-payout-update',
    category: 'status_updates',
    title: 'Payout Processing Update',
    description: 'Update during payout processing or final disbursement.',
    placeholders: [],
    isPro: true,
    stageTrigger: 'paid',
    body: `Your claim has reached payout processing or final disbursement review. We'll keep tracking it until payment is complete.`,
  },

  // 13) CLOSURE
  {
    id: 't13-claim-closure',
    category: 'status_updates',
    title: 'Claim Closed',
    description: 'Final closure note to the claimant.',
    placeholders: [],
    isPro: true,
    stageTrigger: 'closed_lost',
    body: `Your claim has been finalized and closed in our system. If you receive any future notices about this case, please forward them to us so we can review them.`,
  },

  // 14) INTERNAL REVIEW CHECKLIST
  {
    id: 't14-internal-review',
    category: 'internal_sops',
    title: 'Review the Claim Before Filing',
    description: 'Operator-side checklist before submitting a packet.',
    placeholders: [],
    isPro: true,
    body: `Verify claimant identity, confirm county, confirm ownership or heirship, check required documents, and mark any missing items. Do not file until all required county documents are present.`,
  },

  // 15) INTAKE QA
  {
    id: 't15-intake-qa',
    category: 'internal_sops',
    title: 'Intake Quality Check',
    description: 'QA checklist after intake, before document requests.',
    placeholders: [],
    isPro: true,
    body: `Confirm the claimant record is complete, source county is correct, contact information is valid, and the file is ready for document request or filing.`,
  },

  // 16) REMINDER — NO RESPONSE
  {
    id: 't16-reminder-no-response',
    category: 'reminders',
    title: 'Following Up on Your Claim',
    description: 'First gentle reminder when the claimant goes quiet.',
    placeholders: ['claimant_name'],
    isPro: false,
    body: `Hi {claimant_name}, just following up on your claim. We're still waiting on the documents below so we can move your file forward.`,
  },

  // 17) REMINDER — DEADLINE
  {
    id: 't17-reminder-deadline',
    category: 'reminders',
    title: 'Your Claim Packet Still Needs Attention',
    description: 'Urgency-flavored reminder when filing window is closing.',
    placeholders: ['claimant_name'],
    isPro: true,
    body: `Hi {claimant_name}, this is a reminder that your claim packet still has a few items pending. Please send the missing documents as soon as possible so we can avoid delays in filing.`,
  },

  // 18) AUTHORIZATION REQUEST
  {
    id: 't18-authorization-request',
    category: 'client_comms',
    title: 'Authorization to Proceed Needed',
    description: 'Get written authorization to prepare and communicate with county.',
    placeholders: [],
    isPro: true,
    body: `Please confirm that you authorize us to continue preparing your claim packet and communicate with the county on your behalf.`,
  },

  // 19) CLIENT WELCOME
  {
    id: 't19-client-welcome',
    category: 'client_comms',
    title: 'Welcome — Here\'s How the Process Works',
    description: 'Welcome message that sets expectations end-to-end.',
    placeholders: ['claimant_name'],
    isPro: false,
    body: `Welcome, {claimant_name}. We'll guide you step by step: review your claim, collect documents, prepare the packet, file with the county, and track the result until completion.`,
  },

  // 20) DOC RECEIPT CONFIRMATION
  {
    id: 't20-doc-receipt',
    category: 'client_comms',
    title: 'We Received Your Documents',
    description: 'Acknowledge receipt of submitted documents.',
    placeholders: [],
    isPro: true,
    body: `Thanks — we received your documents and will now review them for completeness and county requirements.`,
  },

  // 21) EXTRA DOCS REQUEST
  {
    id: 't21-extra-docs',
    category: 'doc_requests',
    title: 'We Need One More Document',
    description: 'Targeted request for one additional item before filing.',
    placeholders: [],
    isPro: true,
    body: `We're almost ready, but one additional item is needed before we can move ahead. Please see the request below.`,
  },

  // 22) COUNTY FOLLOW-UP
  {
    id: 't22-county-followup',
    category: 'client_comms',
    title: 'County Follow-Up in Progress',
    description: 'Let claimant know you have followed up with the county.',
    placeholders: [],
    isPro: true,
    body: `We've followed up with the county regarding your claim and are waiting for their response. We'll update you as soon as we hear back.`,
  },

  // 23) ASSIGNMENT TO REVIEWER
  {
    id: 't23-assignment-reviewer',
    category: 'internal_sops',
    title: 'Your Claim Is Being Reviewed',
    description: 'Internal/external note when claim is assigned for review.',
    placeholders: [],
    isPro: true,
    body: `Your file has been assigned to our team for review. We're checking the documents and claim details before the next step.`,
  },

  // 24) ASSIGNMENT TO FILER
  {
    id: 't24-assignment-filer',
    category: 'internal_sops',
    title: 'Claim Is Ready for Filing',
    description: 'Note when packet is complete and queued for filing.',
    placeholders: [],
    isPro: true,
    body: `Your claim packet is complete and has been assigned for filing. We'll submit it once final checks are finished.`,
  },

  // 25) INTERNAL ESCALATION
  {
    id: 't25-internal-escalation',
    category: 'internal_sops',
    title: 'Escalate This Claim',
    description: 'Escalation note for complex or stuck files.',
    placeholders: [],
    isPro: true,
    body: `Escalate this file for review because it requires additional attention due to missing docs, county issues, or complex ownership history.`,
  },

  // 26) COUNTY CHECKLIST — STANDARD
  {
    id: 't26-checklist-standard',
    category: 'county_checklists',
    title: 'Standard County Claim Packet Checklist',
    description: 'Baseline packet contents for most counties.',
    placeholders: [],
    isPro: false,
    body: `Most counties require a completed claim form, government-issued photo ID, proof of ownership or entitlement, and notarized signatures when applicable. Always confirm county-specific instructions before filing.`,
  },

  // 27) COUNTY CHECKLIST — FORMER OWNER
  {
    id: 't27-checklist-former-owner',
    category: 'county_checklists',
    title: 'Former Owner Claim Checklist',
    description: 'Packet items for prior owner claims.',
    placeholders: [],
    isPro: true,
    body: `For former owner claims, include the signed claim form, photo ID, and any ownership proof requested by the county such as deed records, tax documents, or foreclosure paperwork.`,
  },

  // 28) COUNTY CHECKLIST — HEIR / ESTATE
  {
    id: 't28-checklist-heir-estate',
    category: 'county_checklists',
    title: 'Heir or Estate Claim Checklist',
    description: 'Packet items for heir and estate claims.',
    placeholders: [],
    isPro: true,
    body: `For heir or estate claims, include the claim form, photo ID, death certificate, probate or estate documentation, and any additional county instructions for heirs or beneficiaries.`,
  },

  // 29) COUNTY CHECKLIST — THIRD PARTY
  {
    id: 't29-checklist-third-party',
    category: 'county_checklists',
    title: 'Third-Party Representative Checklist',
    description: 'Packet items for third-party representative claims.',
    placeholders: [],
    isPro: true,
    body: `Third-party claims usually require the claimant's signed authorization, proof of relationship or assignment, notary acknowledgment, and any contract or representation paperwork required by the county.`,
  },

  // 30) COUNTY CHECKLIST — FEDERAL / COURT
  {
    id: 't30-checklist-federal-court',
    category: 'county_checklists',
    title: 'Court or Federal Funds Claim Packet Checklist',
    description: 'Packet items for court or federal unclaimed funds.',
    placeholders: [],
    isPro: true,
    body: `Some court or federal unclaimed funds claims require a notarized application, W-9, certificate of service, proposed order, and supporting entity or estate documents. Verify the specific filing rules before submission.`,
  },

  // ─────────── COUNTY / STATE VARIANTS ───────────
  {
    id: 'v01-california',
    category: 'county_variants',
    title: 'California Variant',
    description: 'CA-specific wording for surplus/unclaimed funds claims.',
    placeholders: [],
    isPro: true,
    stateVariant: 'CA',
    body: `California surplus or unclaimed funds claims often require the county claim form, photo ID, proof of entitlement, and notarized signatures when applicable. For court or controller claims, confirm whether electronic filing is allowed or whether the packet must be mailed.`,
  },
  {
    id: 'v02-new-york',
    category: 'county_variants',
    title: 'New York Variant',
    description: 'NY-specific wording for unclaimed funds claims.',
    placeholders: [],
    isPro: true,
    stateVariant: 'NY',
    body: `New York unclaimed funds claims commonly require the claim form plus supporting documentation such as proof of identity, proof of relationship, and any estate or heirship records required by the Comptroller's office.`,
  },
  {
    id: 'v03-pennsylvania',
    category: 'county_variants',
    title: 'Pennsylvania Variant',
    description: 'PA-specific wording for surplus fund filings.',
    placeholders: [],
    isPro: true,
    stateVariant: 'PA',
    body: `Pennsylvania surplus fund filings may require a notarized affidavit, photo ID, and documentation showing entitlement to the funds, with county-specific service or filing instructions.`,
  },
  {
    id: 'v04-north-carolina',
    category: 'county_variants',
    title: 'North Carolina Variant',
    description: 'NC-specific wording for surplus proceeds claims.',
    placeholders: [],
    isPro: true,
    stateVariant: 'NC',
    body: `North Carolina surplus proceeds claims often require a verified claim, affidavit, proof of entitlement, ID, W-9, notice to lienholders, and a proposed order before distribution.`,
  },
  {
    id: 'v05-florida',
    category: 'county_variants',
    title: 'Florida Variant',
    description: 'FL-specific wording for surplus claims.',
    placeholders: [],
    isPro: true,
    stateVariant: 'FL',
    body: `Florida surplus claims may require a claim form, proof of identity, and proof of entitlement, with additional county instructions depending on the foreclosure process and local clerk practices.`,
  },
  {
    id: 'v06-federal-court',
    category: 'county_variants',
    title: 'Federal Court Funds Variant',
    description: 'Federal-specific wording for unclaimed funds.',
    placeholders: [],
    isPro: true,
    stateVariant: 'FED',
    body: `Federal unclaimed funds claims often require a notarized application, W-9, certificate of service, proposed order, and documentation proving the applicant's legal standing.`,
  },
];

export function templatesByCategory(categoryKey) {
  return TEMPLATES.filter((t) => t.category === categoryKey);
}

// Build a short preview (~140 chars) for free users.
export function previewBody(body) {
  if (!body) return '';
  const clean = body.replace(/\s+/g, ' ').trim();
  if (clean.length <= 140) return clean;
  return clean.slice(0, 140).trimEnd() + '…';
}
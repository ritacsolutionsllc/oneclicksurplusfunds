// Seed data for built-in communication templates
// resolveMergeFields and MERGE_FIELDS are now canonical in lib/commsEnums.js
// This file is kept for the CommTemplatesManager "Load Starter Templates" button.
export { resolveMergeFields, MERGE_FIELDS } from './commsEnums.js';

export const COMM_TEMPLATE_SEEDS = [
  {
    name: 'Welcome — New Claimant Intake',
    category: 'welcome_intake',
    audience: 'claimant',
    channel: 'email',
    subject: 'We have started your surplus funds claim — next steps inside',
    body: `Hi {{claimant_first_name}},

Thank you for working with us. We have opened a claim file for the surplus funds at {{parcel_number}} in {{county_name}}, {{state_name}}.

Here is what happens next:

1. We will gather the required documents for your claim.
2. We will prepare your filing packet for {{county_name}}.
3. Once submitted, we will follow up with the county and keep you updated.

Your assigned staff contact is {{assigned_staff_name}}. Feel free to reach out at {{support_email}} with any questions.

We will be in touch soon.`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'parcel_number', 'county_name', 'state_name', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'Document Request — Initial',
    category: 'document_request',
    audience: 'claimant',
    channel: 'email',
    subject: 'Documents needed for your {{county_name}} surplus funds claim',
    body: `Hi {{claimant_first_name}},

To move your claim forward, we need the following documents:

{{required_docs_summary}}

Please send these to us at your earliest convenience. The filing deadline for this claim is {{deadline_date}}.

If you have questions about any item on this list, reply to this email or call us directly.

Thank you,
{{assigned_staff_name}}`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'required_docs_summary', 'deadline_date', 'assigned_staff_name'],
  },
  {
    name: 'Missing Documents Reminder',
    category: 'missing_docs_reminder',
    audience: 'claimant',
    channel: 'email',
    subject: 'Reminder: We still need documents for your claim',
    body: `Hi {{claimant_first_name}},

Just a quick reminder — we are still waiting on the following documents to complete your {{county_name}} claim:

{{missing_docs_list}}

Without these, we will not be able to submit your packet. The deadline is {{deadline_date}}.

Please send them as soon as possible. Reply to this email or contact {{assigned_staff_name}} at {{support_email}}.`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'missing_docs_list', 'deadline_date', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'Missing Documents — SMS Reminder',
    category: 'missing_docs_reminder',
    audience: 'claimant',
    channel: 'sms',
    subject: '',
    body: `Hi {{claimant_first_name}}, we still need documents for your {{county_name}} claim. Deadline: {{deadline_date}}. Reply or contact us at {{support_email}}.`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'deadline_date', 'support_email'],
  },
  {
    name: 'Signature Needed — Packet Ready',
    category: 'signature_needed',
    audience: 'claimant',
    channel: 'email',
    subject: 'Action required: Your claim packet is ready for your signature',
    body: `Hi {{claimant_first_name}},

Great news — your claim packet for {{county_name}} is complete and ready for your review and signature.

Please sign and return the enclosed documents by {{follow_up_date}} so we can submit your claim on time.

Your claim is for parcel {{parcel_number}} in {{county_name}}, {{state_name}}.

Questions? Contact {{assigned_staff_name}} at {{support_email}}.`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'follow_up_date', 'parcel_number', 'state_name', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'Claim Submitted — County Confirmation',
    category: 'packet_submitted',
    audience: 'claimant',
    channel: 'email',
    subject: 'Your surplus funds claim has been submitted to {{county_name}}',
    body: `Hi {{claimant_first_name}},

We have submitted your claim to {{county_name}} on {{submission_date}}.

What happens next:
- The county will review your claim and supporting documents.
- This process typically takes several weeks to months depending on the county.
- We will follow up with the county and keep you informed of any updates.

You will hear from us as soon as we have news. Thank you for your patience.

{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'submission_date', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'Deficiency Notice Received — Review Required',
    category: 'deficiency_notice',
    audience: 'claimant',
    channel: 'email',
    subject: 'Update on your {{county_name}} claim — county has requested information',
    body: `Hi {{claimant_first_name}},

We received a request from {{county_name}} regarding your claim. They have asked for some additional information or corrections.

Our team is reviewing the request and will be in touch with the specific items needed from you.

Please watch for our follow-up communication. Acting promptly is important to protect your claim timeline.

{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: true,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'Claim Approved — Payment Update',
    category: 'approval_update',
    audience: 'claimant',
    channel: 'email',
    subject: 'Your surplus funds claim has been approved',
    body: `Hi {{claimant_first_name}},

We have great news. Your claim for surplus funds in {{county_name}} has been approved for {{approved_amount}}.

Payment is expected around {{payment_expected_date}}. We will notify you as soon as funds are confirmed received.

Thank you for your patience throughout this process.

{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: true,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'approved_amount', 'payment_expected_date', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'Payment Received',
    category: 'payment_received',
    audience: 'claimant',
    channel: 'email',
    subject: 'Payment received on your surplus funds claim',
    body: `Hi {{claimant_first_name}},

We are pleased to confirm that payment has been received on your surplus funds claim for {{county_name}}.

Our team will process disbursement according to the terms of your agreement. You will receive further communication shortly.

Thank you for working with us.

{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'County — Submission Cover Email',
    category: 'county_submission_cover',
    audience: 'county',
    channel: 'email',
    subject: 'Surplus Funds Claim Submission — {{claimant_full_name}} / Parcel {{parcel_number}}',
    body: `Dear {{county_contact_name}},

Please find enclosed the surplus funds claim for:

Claimant: {{claimant_full_name}}
Parcel Number: {{parcel_number}}
Claim Reference: {{claim_reference}}
Submission Date: {{submission_date}}

Documents included:
{{documents_submitted_list}}

Please confirm receipt at your earliest convenience. If you have any questions or require additional information, please contact us directly.

Respectfully,
{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: true,
    is_shared: true,
    merge_fields_used: ['county_contact_name', 'claimant_full_name', 'parcel_number', 'claim_reference', 'submission_date', 'documents_submitted_list', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'County — Status Update Request',
    category: 'county_status_request',
    audience: 'county',
    channel: 'email',
    subject: 'Status Inquiry — Claim {{claim_reference}} / {{claimant_full_name}}',
    body: `Dear {{county_contact_name}},

We are following up on the surplus funds claim submitted on {{submission_date}} for:

Claimant: {{claimant_full_name}}
Parcel Number: {{parcel_number}}
Claim Reference: {{claim_reference}}
Tracking Number: {{tracking_number}}

Could you please provide a status update on this claim? We want to ensure everything is in order and assist with any outstanding requirements.

Thank you for your time.

{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: true,
    is_shared: true,
    merge_fields_used: ['county_contact_name', 'submission_date', 'claimant_full_name', 'parcel_number', 'claim_reference', 'tracking_number', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'County — Deficiency Response',
    category: 'county_deficiency_response',
    audience: 'county',
    channel: 'email',
    subject: 'Response to Information Request — Claim {{claim_reference}}',
    body: `Dear {{county_contact_name}},

Thank you for your communication regarding the claim for {{claimant_full_name}}, Parcel {{parcel_number}}.

We are submitting the requested information and/or corrected documents as follows:

[STAFF: INSERT SPECIFIC RESPONSE HERE]

Please confirm receipt and let us know if any additional information is needed.

{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: true,
    is_shared: true,
    merge_fields_used: ['county_contact_name', 'claimant_full_name', 'parcel_number', 'claim_reference', 'assigned_staff_name', 'support_email'],
  },
  {
    name: 'Stale Claim — No Activity Reminder',
    category: 'stale_claim_reminder',
    audience: 'claimant',
    channel: 'email',
    subject: 'Update needed on your surplus funds claim',
    body: `Hi {{claimant_first_name}},

We noticed there has not been recent activity on your surplus funds claim for {{county_name}}.

We want to make sure we are still moving forward. Please reply to confirm you would like to continue, or let us know if your situation has changed.

If we do not hear back, we will reach out by phone.

{{assigned_staff_name}}
{{support_email}}`,
    requires_human_review: false,
    is_shared: true,
    merge_fields_used: ['claimant_first_name', 'county_name', 'assigned_staff_name', 'support_email'],
  },
];
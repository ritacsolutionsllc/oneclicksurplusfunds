// Catalog of operator-ready templates for Pro members.
// Each template is plain text/markdown with {placeholders} the user fills in.
// Categories drive the tab navigation in /templates.

export const TEMPLATE_CATEGORIES = [
  { key: 'initial_outreach', label: 'Initial Outreach', description: 'First-touch messages introducing a possible surplus claim.' },
  { key: 'qualification', label: 'Lead Qualification', description: 'Confirm interest, eligibility, and role of the claimant.' },
  { key: 'verification', label: 'Identity & Ownership', description: 'Request ID, ownership proof, and heirship documentation.' },
  { key: 'doc_requests', label: 'Document Requests', description: 'Notary, missing documents, and packet-completion requests.' },
  { key: 'status_updates', label: 'Status Updates', description: 'Filing confirmation, county status, approval, and payout updates.' },
  { key: 'reminders', label: 'Reminders & Follow-ups', description: 'Gentle nudges and deadline reminders for pending claimants.' },
  { key: 'county_checklists', label: 'County Checklists', description: 'Pre-filing checklists by claimant type.' },
  { key: 'internal_sops', label: 'Internal SOPs', description: 'Operator checklists for review, filing, and quality control.' },
  { key: 'outreach_email', label: 'Outreach Emails', description: 'Long-form first-touch and follow-up emails.' },
  { key: 'outreach_sms', label: 'SMS & Texts', description: 'Short, friendly opener and follow-up texts.' },
  { key: 'phone_scripts', label: 'Phone & Voicemail', description: 'Cold call openers, objection handlers, and voicemails.' },
  { key: 'claim_docs', label: 'Claim Documents', description: 'Fee agreements, assignments, POAs, and cover letters.' },
  { key: 'county_letters', label: 'County Letters', description: 'Formal letters to county offices, treasurers, and courts.' },
  { key: 'client_comms', label: 'Client Updates', description: 'Long-form claimant updates through the process.' },
];

export const TEMPLATES = [
  // ─────────────── INITIAL OUTREACH ───────────────
  {
    id: 'initial-outreach-possible-claim',
    category: 'initial_outreach',
    title: 'Initial Outreach — Possible Claim Found',
    description: 'Short opener for a newly identified surplus opportunity.',
    placeholders: ['claimant_name', 'county_or_property'],
    content: `Hi {claimant_name}, we found a possible surplus funds opportunity connected to {county_or_property}. If you'd like us to review it, reply to this message and we'll send the next steps and documents needed to move forward.`,
  },

  // ─────────────── LEAD QUALIFICATION ───────────────
  {
    id: 'qualification-confirm-interest',
    category: 'qualification',
    title: 'Lead Qualification — Confirm Interest',
    description: 'Confirm whether the contact is the right party before investing time.',
    placeholders: ['claimant_name'],
    content: `Hi {claimant_name}, thanks for your interest. Before we proceed, please confirm whether you are the former owner, heir, beneficiary, or authorized representative for this claim. This helps us make sure we route your case correctly.`,
  },

  // ─────────────── IDENTITY & OWNERSHIP ───────────────
  {
    id: 'verification-photo-id',
    category: 'verification',
    title: 'Identity Verification — Photo ID Request',
    description: 'Request a valid government-issued ID from the claimant.',
    placeholders: ['claimant_name'],
    content: `To continue with your claim, please send a clear copy of a valid government-issued photo ID for {claimant_name}. Once received, we'll review it and move to the next step.`,
  },
  {
    id: 'verification-ownership-proof',
    category: 'verification',
    title: 'Ownership Proof — Property Connection Request',
    description: 'Request documentation showing the claimant\'s tie to the property.',
    placeholders: [],
    content: `Please send any document that helps show your connection to the property, such as a deed, mortgage statement, tax bill, title record, or other county-accepted proof. If you're not sure which document is best, send what you have and we'll review it.`,
  },
  {
    id: 'verification-heir-estate',
    category: 'verification',
    title: 'Heir / Estate Request',
    description: 'Request estate and heirship documentation for deceased owners.',
    placeholders: [],
    content: `If you are claiming on behalf of a deceased owner, please send the death certificate, proof of heirship or probate documentation, and any county-required estate papers. If you have letters testamentary, short certificate, or court appointment documents, please include those as well.`,
  },

  // ─────────────── DOCUMENT REQUESTS ───────────────
  {
    id: 'doc-request-notary',
    category: 'doc_requests',
    title: 'Notary Request',
    description: 'Ask the claimant to notarize and return the claim packet.',
    placeholders: [],
    content: `The county requires a notarized signature on the claim packet. Please complete the attached form, sign it in front of a notary, and return the notarized copy so we can continue.`,
  },
  {
    id: 'doc-request-missing-followup',
    category: 'doc_requests',
    title: 'Missing Document Follow-Up',
    description: 'Polite nudge listing remaining required items.',
    placeholders: ['claimant_name'],
    content: `Hi {claimant_name}, we're close to finishing your claim, but we still need one or more documents before we can submit it. Please review the list below and send the missing items when ready.`,
  },

  // ─────────────── STATUS UPDATES ───────────────
  {
    id: 'status-filing-confirmation',
    category: 'status_updates',
    title: 'Filing Confirmation',
    description: 'Confirm to the claimant that the packet has been filed.',
    placeholders: [],
    content: `Good news — your claim packet has been completed and submitted for filing. We'll keep tracking the case and send you an update when we receive the next response.`,
  },
  {
    id: 'status-county-pending',
    category: 'status_updates',
    title: 'County Status Update — Pending',
    description: 'Hold-pattern update while waiting for the county.',
    placeholders: [],
    content: `Your claim is currently pending review with the county. At this stage, we're waiting for processing or a response from the relevant office. We'll let you know as soon as the status changes.`,
  },
  {
    id: 'status-approval-payout',
    category: 'status_updates',
    title: 'Approval / Payout Update',
    description: 'Notify the claimant that approval or payout is in motion.',
    placeholders: [],
    content: `Great news — your claim has advanced to the next stage and may be approved or queued for payout. We'll continue monitoring it and share the next update as soon as it becomes available.`,
  },

  // ─────────────── REMINDERS & FOLLOW-UPS ───────────────
  {
    id: 'reminder-no-response',
    category: 'reminders',
    title: 'Reminder — No Response',
    description: 'First gentle reminder when the claimant goes quiet.',
    placeholders: ['claimant_name'],
    content: `Hi {claimant_name}, just following up on your claim. We're still waiting on the documents below so we can move your file forward. Once you send them, we'll continue with the next step.`,
  },
  {
    id: 'reminder-deadline-approaching',
    category: 'reminders',
    title: 'Reminder — Deadline Approaching',
    description: 'Urgency-flavored reminder when filing window is closing.',
    placeholders: ['claimant_name'],
    content: `Hi {claimant_name}, this is a reminder that your claim packet still has a few items pending. Please send the missing documents as soon as possible so we can avoid delays in filing.`,
  },

  // ─────────────── COUNTY CHECKLISTS ───────────────
  {
    id: 'checklist-standard',
    category: 'county_checklists',
    title: 'County Checklist — Standard Claim Packet',
    description: 'Baseline packet contents for most counties.',
    placeholders: [],
    content: `Most counties require a completed claim form, government-issued photo ID, proof of ownership or entitlement, and notarized signatures when applicable. Always confirm county-specific instructions before filing.`,
  },
  {
    id: 'checklist-former-owner',
    category: 'county_checklists',
    title: 'County Checklist — Former Owner',
    description: 'Packet items for prior owner claims.',
    placeholders: [],
    content: `For former owner claims, include the signed claim form, photo ID, and any ownership proof requested by the county such as deed records, tax documents, or foreclosure paperwork.`,
  },
  {
    id: 'checklist-heir-estate',
    category: 'county_checklists',
    title: 'County Checklist — Heir / Estate',
    description: 'Packet items for heir and estate claims.',
    placeholders: [],
    content: `For heir or estate claims, include the claim form, photo ID, death certificate, probate or estate documentation, and any additional county instructions for heirs or beneficiaries.`,
  },
  {
    id: 'checklist-third-party',
    category: 'county_checklists',
    title: 'County Checklist — Third Party Representative',
    description: 'Packet items for third-party representative claims.',
    placeholders: [],
    content: `Third-party claims usually require the claimant's signed authorization, proof of relationship or assignment, notary acknowledgment, and any contract or representation paperwork required by the county.`,
  },
  {
    id: 'checklist-pre-filing',
    category: 'county_checklists',
    title: 'County Checklist — Pre-Filing',
    description: 'Final spot-check before mailing or filing the packet.',
    placeholders: [],
    content: `Before filing, confirm the county form is complete, the claim is notarized if required, photo ID is attached, ownership or heirship proof is included, and any additional county documents are present.`,
  },

  // ─────────────── INTERNAL SOPs ───────────────
  {
    id: 'sop-claim-review',
    category: 'internal_sops',
    title: 'Internal SOP — Claim Review Checklist',
    description: 'Operator-side QA checklist before submitting a packet.',
    placeholders: [],
    content: `Review the claimant's identity, verify county, confirm ownership or heirship, check required documents, and mark any missing items. Do not file until all required county documents are present.`,
  },

  // ─────────────── OUTREACH EMAILS ───────────────
  {
    id: 'email-first-touch',
    category: 'outreach_email',
    title: 'First-touch email — surplus notification',
    description: 'Friendly intro to a verified property owner with surplus funds owed.',
    placeholders: ['claimant_first_name', 'county_name', 'property_address', 'amount', 'your_name', 'your_phone'],
    content: `Subject: {county_name} owes you money — let me help you claim it

Hi {claimant_first_name},

My name is {your_name}. I work with property owners across {county_name} to recover surplus funds from tax and foreclosure sales.

Public records show that the sale of {property_address} generated surplus funds — money the county is holding that belongs to the prior owner. Based on what I see, the amount owed back is approximately \${amount}.

These funds don't get released automatically. There's a claim process with specific paperwork and a filing window, and most counties keep unclaimed money after the deadline passes.

I'd be glad to walk you through the process — no cost or obligation. If you'd like to talk for 5 minutes, just reply to this email or call/text me at {your_phone}.

Best,
{your_name}
`,
  },
  {
    id: 'email-followup-1',
    category: 'outreach_email',
    title: 'Follow-up #1 — 5 days after first touch',
    description: 'Short, warm bump-up if there was no response to the first email.',
    placeholders: ['claimant_first_name', 'amount', 'your_name'],
    content: `Subject: Quick follow-up — \${amount} still waiting

Hi {claimant_first_name},

Just bumping this up in case my first note got buried. The county is still holding the surplus funds (~\${amount}), but there's a filing window — once it closes, the money is gone.

Even if you don't want to work with me, I'd encourage you to file. Happy to point you to the right form for free.

— {your_name}
`,
  },
  {
    id: 'email-followup-2',
    category: 'outreach_email',
    title: 'Follow-up #2 — final touch',
    description: 'Polite final email closing out the lead if still no reply.',
    placeholders: ['claimant_first_name', 'your_name'],
    content: `Subject: Last note from me

{claimant_first_name},

I won't keep filling your inbox. If you'd like help recovering the surplus funds owed to you, just reply — otherwise I'll close out the file and you can reach me anytime if it comes up later.

Wishing you well,
{your_name}
`,
  },
  {
    id: 'email-heir',
    category: 'outreach_email',
    title: 'Heir / family member outreach',
    description: 'For when the verified owner is deceased and you reach next of kin.',
    placeholders: ['claimant_first_name', 'deceased_name', 'county_name', 'amount', 'your_name', 'your_phone'],
    content: `Subject: Funds owed to the estate of {deceased_name}

Hi {claimant_first_name},

I'm reaching out because public records show that {county_name} is holding surplus funds (~\${amount}) tied to a property previously owned by {deceased_name}.

If you're a relative or estate representative, those funds may be claimable through the estate. The process is straightforward but does have a filing window.

I help families recover these funds on a contingency basis — I only get paid if the claim succeeds. Could we hop on a brief call?

Call/text: {your_phone}
— {your_name}
`,
  },

  // ─────────────── SMS / TEXT ───────────────
  {
    id: 'sms-first',
    category: 'outreach_sms',
    title: 'First SMS — opener',
    description: 'Short, friendly intro under 320 chars. Identifies clearly.',
    placeholders: ['claimant_first_name', 'county_name', 'your_name'],
    content: `Hi {claimant_first_name}, this is {your_name}. {county_name} is holding surplus funds from a property sale in your name. I help owners recover them — no upfront cost. OK if I send you the details by email or text? Reply STOP to opt out.`,
  },
  {
    id: 'sms-followup',
    category: 'outreach_sms',
    title: 'SMS follow-up',
    description: 'Bump-up 3-4 days after the opener.',
    placeholders: ['claimant_first_name', 'amount'],
    content: `Hi {claimant_first_name} — just following up. The county is still holding ~\${amount} for you. Filing window closes soon. Want me to send the one-page summary? Reply YES.`,
  },
  {
    id: 'sms-warm-handoff',
    category: 'outreach_sms',
    title: 'SMS — calendar handoff',
    description: 'Send after a "yes" reply to schedule a quick call.',
    placeholders: ['your_calendar_link'],
    content: `Great — easiest way is a 10-min call. Grab any open slot here: {your_calendar_link}. If none of those work, just text me a couple times that do.`,
  },

  // ─────────────── PHONE / VOICEMAIL ───────────────
  {
    id: 'phone-opener',
    category: 'phone_scripts',
    title: 'Cold call opener',
    description: 'First 20 seconds — earn permission to keep talking.',
    placeholders: ['claimant_first_name', 'your_name', 'county_name'],
    content: `"Hi, is this {claimant_first_name}? — Great. My name is {your_name}, I'm not selling anything. I work with property owners in {county_name} to recover surplus funds the county is holding after tax and foreclosure sales. Your name came up on the public list with funds owed back to you. Do you have 60 seconds for me to explain how it works?"

If yes → walk through process.
If "what funds?" → "The county sold a property tied to your name and there was more money raised than was owed. That extra amount belongs to you — but there's a filing process and a deadline."
If "not interested" → "Totally understand. Mind if I email you a one-pager so you have it on file in case you want to claim it yourself?"
`,
  },
  {
    id: 'phone-objections',
    category: 'phone_scripts',
    title: 'Objection handlers',
    description: 'Plain-language responses to the 4 most common objections.',
    placeholders: [],
    content: `**"How much will this cost me?"**
"Nothing out of pocket. I work on contingency — I only get paid if the claim is approved and paid by the county. My fee is a percentage of what's recovered, and it's spelled out in writing before we start."

**"How do I know you're legit?"**
"Fair question. I can send you my business info, the public county listing showing your funds, and a copy of the agreement before you sign anything. You can also call the county directly to confirm the funds exist — I'd encourage you to."

**"Why don't I just file myself?"**
"You absolutely can, and if you'd like, I'll point you to the form. Most people work with me because the paperwork has to be exactly right or they reject it and you lose your window. I do this every week."

**"I need to think about it."**
"Of course. The only thing I'd say is the filing window is {deadline} — after that the money goes back to the county. Would it help if I send you everything in writing so you can review it tonight?"`,
  },
  {
    id: 'voicemail-1',
    category: 'phone_scripts',
    title: 'Voicemail — first attempt',
    description: 'Leave a hook, not a pitch. Under 25 seconds.',
    placeholders: ['claimant_first_name', 'your_name', 'your_phone'],
    content: `"Hi {claimant_first_name}, this is {your_name}. I'm not selling anything — I'm calling because the county is holding some money that's owed to you from a property sale. There's a filing window and I wanted to make sure you knew before it closed. Give me a quick call back at {your_phone}. Thanks."`,
  },
  {
    id: 'voicemail-2',
    category: 'phone_scripts',
    title: 'Voicemail — second attempt',
    description: 'Reference the first call, add urgency without being pushy.',
    placeholders: ['claimant_first_name', 'your_name', 'your_phone'],
    content: `"Hey {claimant_first_name}, {your_name} again. Still trying to reach you about the surplus funds. I'll send a quick text too so you have my number. {your_phone}. Talk soon."`,
  },

  // ─────────────── CLAIM DOCUMENTS ───────────────
  {
    id: 'doc-fee-agreement',
    category: 'claim_docs',
    title: 'Fee agreement — contingency',
    description: 'Plain-English contingency fee agreement. Have an attorney review for your state.',
    placeholders: ['claimant_name', 'your_business_name', 'fee_percent', 'county_name', 'property_address', 'date'],
    content: `**SURPLUS FUNDS RECOVERY AGREEMENT**

This Agreement is entered into on {date} between {claimant_name} ("Claimant") and {your_business_name} ("Recovery Agent").

**1. Purpose.** Claimant authorizes Recovery Agent to assist in identifying, preparing, and submitting a claim for surplus funds held by {county_name} in connection with the sale of the property at {property_address}.

**2. Fee.** Recovery Agent's fee is **{fee_percent}%** of any funds successfully recovered and paid to Claimant or the estate. No fee is owed unless funds are recovered.

**3. Out-of-Pocket Costs.** Claimant is responsible for any third-party costs (notary, certified mail, court filing fees). Recovery Agent will obtain Claimant's written approval before incurring any cost over $50.

**4. Cooperation.** Claimant agrees to provide truthful information, identification documents, and signatures necessary to file the claim. Recovery Agent does not provide legal advice and recommends Claimant consult an attorney if desired.

**5. Termination.** Either party may terminate this Agreement in writing at any time. If Claimant terminates after a claim has been filed, Recovery Agent's fee remains owed on any funds eventually recovered tied to this matter.

**6. Governing Law.** This Agreement is governed by the laws of the state where the property is located.

________________________________
{claimant_name} — Claimant       Date

________________________________
{your_business_name} — Recovery Agent       Date

*Disclaimer: This template is provided for informational purposes only and is not legal advice. Have an attorney licensed in your state review before using.*`,
  },
  {
    id: 'doc-assignment',
    category: 'claim_docs',
    title: 'Assignment of rights',
    description: 'Assigns the right to receive surplus funds. Use only where state law permits.',
    placeholders: ['claimant_name', 'your_business_name', 'county_name', 'property_address', 'date'],
    content: `**ASSIGNMENT OF RIGHTS TO SURPLUS FUNDS**

For good and valuable consideration, the receipt of which is acknowledged, {claimant_name} ("Assignor") hereby assigns, transfers, and conveys to {your_business_name} ("Assignee") all right, title, and interest in and to any surplus funds held by {county_name} arising from the sale of {property_address}.

Assignor warrants that they are the lawful owner of these rights, that they have not been previously assigned, and that no other party has a competing claim known to Assignor.

Executed this _____ day of __________, 20___.

________________________________
{claimant_name} — Assignor

State of __________, County of __________

Subscribed and sworn before me this _____ day of __________, 20___.

________________________________
Notary Public

*Some states (including CA, FL, GA, TX) restrict or regulate assignments of surplus funds. Confirm enforceability with counsel before using.*`,
  },
  {
    id: 'doc-poa',
    category: 'claim_docs',
    title: 'Limited Power of Attorney',
    description: 'Narrow LPOA authorizing claim submission only.',
    placeholders: ['claimant_name', 'your_name', 'county_name', 'property_address'],
    content: `**LIMITED POWER OF ATTORNEY**

I, {claimant_name}, hereby appoint {your_name} as my attorney-in-fact for the limited purpose of preparing, signing, and submitting a claim for surplus funds held by {county_name} relating to the sale of {property_address}, and to receive correspondence and status updates from the county on my behalf.

This Limited Power of Attorney is **expressly limited** to the surplus funds claim described above and does not authorize my attorney-in-fact to receive funds, sell or encumber property, or act in any other matter.

This Limited Power of Attorney terminates upon payment of the surplus funds claim or upon written revocation by me.

Signed this _____ day of __________, 20___.

________________________________
{claimant_name}

State of __________, County of __________
Subscribed and sworn before me this _____ day of __________, 20___.

________________________________
Notary Public`,
  },
  {
    id: 'doc-cover-letter',
    category: 'claim_docs',
    title: 'Claim packet cover letter',
    description: 'Goes on top of the filing packet to the county.',
    placeholders: ['date', 'county_office_name', 'county_office_address', 'claimant_name', 'parcel_id', 'sale_date'],
    content: `{date}

{county_office_name}
{county_office_address}

**Re: Claim for surplus funds — Parcel {parcel_id}, sale date {sale_date}**

Dear Sir or Madam,

Enclosed please find the completed claim packet for surplus funds owed to {claimant_name} arising from the tax/foreclosure sale of Parcel {parcel_id}, sold on {sale_date}.

The enclosed packet contains:

  □ Completed and notarized claim form
  □ Government-issued photo ID
  □ Proof of ownership (deed or title)
  □ Assignment of rights / Limited Power of Attorney (as applicable)
  □ W-9 form
  □ Self-addressed stamped envelope for status updates

Please confirm receipt and let me know if any additional documentation is required. I can be reached at the contact information below.

Sincerely,

{claimant_name}
(Contact info)
`,
  },

  // ─────────────── COUNTY LETTERS ───────────────
  {
    id: 'letter-status-request',
    category: 'county_letters',
    title: 'Status request — 30 days after filing',
    description: 'Polite written follow-up to the county office.',
    placeholders: ['date', 'county_office_name', 'claimant_name', 'parcel_id', 'filing_date'],
    content: `{date}

{county_office_name}

**Re: Status of surplus funds claim — Parcel {parcel_id}, filed {filing_date}**

Dear Sir or Madam,

I am writing to request a status update on the surplus funds claim filed by {claimant_name} on {filing_date} regarding Parcel {parcel_id}.

If there is any additional documentation or information needed to complete processing, please let me know at your earliest convenience.

Thank you for your time.

Sincerely,
{claimant_name}
`,
  },
  {
    id: 'letter-records-request',
    category: 'county_letters',
    title: 'Public records request',
    description: 'For surplus list or specific sale records.',
    placeholders: ['date', 'county_office_name', 'state', 'your_name'],
    content: `{date}

{county_office_name}

**Re: Public Records Request**

Dear Records Custodian,

Pursuant to the {state} public records law, I request the following records:

1. The current list of unclaimed surplus funds held by your office from tax and/or foreclosure sales, including: owner name, parcel ID, sale date, surplus amount, and claim deadline.
2. Any internal forms, instructions, or filing requirements for claimants seeking these funds.

I am willing to pay reasonable copying or processing fees up to $50. If the cost exceeds that, please contact me before fulfilling the request.

Please provide the records electronically if possible. I can be reached at the contact information below.

Sincerely,
{your_name}
`,
  },
  {
    id: 'letter-court-petition-intro',
    category: 'county_letters',
    title: 'Court-supervised process — intro note',
    description: 'For counties where surplus claims require a court motion.',
    placeholders: ['date', 'court_clerk_name', 'case_number', 'claimant_name'],
    content: `{date}

{court_clerk_name}

**Re: Motion for Disbursement of Surplus Funds — Case {case_number}**

Dear Clerk,

Enclosed please find a Motion for Disbursement of Surplus Funds filed on behalf of {claimant_name}, the prior owner of record in the above-referenced case.

I respectfully request that this motion be set for hearing at the Court's earliest convenience. Notice has been provided to all parties of record as required.

Please contact me if any additional documentation is needed.

Sincerely,
{claimant_name} (or counsel)
`,
  },

  // ─────────────── CLIENT COMMUNICATIONS ───────────────
  {
    id: 'client-welcome',
    category: 'client_comms',
    title: 'Welcome / agreement signed',
    description: 'First email after the claimant signs the fee agreement.',
    placeholders: ['claimant_first_name', 'county_name', 'your_name'],
    content: `Subject: We're official — here's what happens next

Hi {claimant_first_name},

Thanks for signing — I'm officially representing you in the surplus funds claim against {county_name}. Here's what to expect:

1. **This week** — I'll prepare your full claim packet (claim form, notarized ID, supporting docs).
2. **Next 1–2 weeks** — You'll sign and notarize the final forms. I'll provide a checklist and pre-paid notary if needed.
3. **Filing** — I submit the packet to the county and confirm receipt in writing.
4. **Processing** — Counties take anywhere from 30 to 120 days. I'll update you every 2–3 weeks even when there's no news.
5. **Payment** — When approved, funds typically come as a county check. I'll let you know the moment it lands.

Quickest way to reach me is to reply to this email. I'll always answer within one business day.

Talk soon,
{your_name}
`,
  },
  {
    id: 'client-status-update',
    category: 'client_comms',
    title: 'Bi-weekly status update',
    description: 'Keep the claimant warm during the long processing window.',
    placeholders: ['claimant_first_name', 'county_name', 'days_since_filing', 'your_name'],
    content: `Subject: Quick update — your claim with {county_name}

Hi {claimant_first_name},

Quick check-in: it's been {days_since_filing} days since we filed your packet. No new movement from the county yet, which is normal at this stage.

I'll continue to monitor and follow up directly with the office if we don't hear anything by [date]. Nothing for you to do right now.

Hope you're well,
{your_name}
`,
  },
  {
    id: 'client-approved',
    category: 'client_comms',
    title: 'Approval — check is coming',
    description: 'Send the moment you confirm county has approved disbursement.',
    placeholders: ['claimant_first_name', 'gross_amount', 'fee_amount', 'net_amount', 'your_name'],
    content: `Subject: 🎉 Approved — your check is on the way

{claimant_first_name},

Great news — the county approved your claim. Here's the breakdown:

  • Gross surplus recovered: **\${gross_amount}**
  • My fee (per our agreement): \${fee_amount}
  • **Your net amount: \${net_amount}**

I'll send a final settlement statement with this email. Once the county check clears, I'll issue your portion within 3 business days.

This is exactly why you didn't let that money go back to the county. Congrats.

— {your_name}
`,
  },
  {
    id: 'client-not-approved',
    category: 'client_comms',
    title: 'Denied / additional info requested',
    description: 'When the county pushes back or denies — keep it factual and forward-looking.',
    placeholders: ['claimant_first_name', 'reason', 'your_name'],
    content: `Subject: Update on your claim — next steps

Hi {claimant_first_name},

I heard back from the county. They're requesting additional documentation before they can move forward. The specific issue is: {reason}.

This is common and usually fixable. Here's what I'm doing on my end this week:

1. Pulling the additional records they asked for.
2. Drafting a response letter for your signature.
3. Resubmitting within 7 days.

Nothing for you to handle right now — I'll be in touch shortly with anything I need from you.

— {your_name}
`,
  },
];

export function templatesByCategory(categoryKey) {
  return TEMPLATES.filter((t) => t.category === categoryKey);
}
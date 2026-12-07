// Document template definitions for the claim document generator.
// Each template has: id, label, description, category, fields[], required_fields[], and a render() function.

export const DOC_TEMPLATES = [
  // ─── CLAIM FORMS ───
  {
    id: 'general_claim_letter',
    label: 'General Claim Letter',
    description: 'A formal letter to the county asserting your right to claim excess proceeds.',
    category: 'Claim',
    required_fields: ['claimant_name', 'county_name', 'surplus_amount'],
    fields: [
      { key: 'today', label: 'Date', type: 'text', required: true },
      { key: 'claimant_name', label: 'Claimant Full Name', type: 'text', required: true },
      { key: 'claimant_address', label: 'Claimant Mailing Address', type: 'text', required: true },
      { key: 'claimant_phone', label: 'Claimant Phone', type: 'text' },
      { key: 'claimant_email', label: 'Claimant Email', type: 'email' },
      { key: 'county_name', label: 'County Name', type: 'text', required: true },
      { key: 'state', label: 'State', type: 'text', required: true },
      { key: 'property_address', label: 'Property Address', type: 'text', required: true },
      { key: 'parcel_number', label: 'Parcel / APN Number', type: 'text' },
      { key: 'surplus_amount', label: 'Claimed Surplus Amount', type: 'text', required: true },
      { key: 'sale_date', label: 'Sale Date', type: 'text' },
      { key: 'claimant_role', label: 'Claimant Role (e.g. Former Owner, Heir)', type: 'text' },
      { key: 'filing_office', label: 'Filing Office Name', type: 'text' },
      { key: 'filing_address', label: 'Filing Office Address', type: 'text' },
    ],
    render(f) {
      return `
<h1>CLAIM FOR EXCESS PROCEEDS / SURPLUS FUNDS</h1>
<div class="section">
  <p>${f.today}</p>
  <p>${f.filing_office || f.county_name + ' County Clerk / Tax Collector'}<br>${f.filing_address || f.county_name + ' County, ' + f.state}</p>
</div>
<div class="section">
  <p><strong>RE: Claim for Excess Proceeds</strong><br>
  Property Address: ${f.property_address}<br>
  Parcel / APN: ${f.parcel_number || '_______________________'}<br>
  Sale Date: ${f.sale_date || '_______________________'}</p>
</div>
<div class="section">
  <p>Dear ${f.filing_office || f.county_name + ' County'} Surplus Funds Department,</p>
  <p>I, the undersigned, hereby submit this claim for the excess proceeds / surplus funds in the amount of <strong>${f.surplus_amount}</strong> resulting from the above-referenced property sale.</p>
  <p>I am the <strong>${f.claimant_role || 'former owner'}</strong> of the property at <strong>${f.property_address}</strong>, located in ${f.county_name} County, ${f.state}.</p>
  <p>I understand and affirm that I am entitled to claim these funds under applicable state law. I am submitting this claim along with all required supporting documentation.</p>
  <p>Please contact me at the information below if you require any additional documentation or information to process this claim.</p>
</div>
<div class="section">
  <p>Respectfully submitted,</p>
  <br><br>
  <div class="sig-line"></div>
  <div class="sig-label">Claimant Signature</div>
  <br>
  <p><strong>${f.claimant_name}</strong><br>
  ${f.claimant_address}<br>
  Phone: ${f.claimant_phone || '_______________________'}<br>
  Email: ${f.claimant_email || '_______________________'}</p>
</div>
<div class="section">
  <p><em>I declare under penalty of perjury that the foregoing is true and correct to the best of my knowledge and belief.</em></p>
  <br>
  <div class="sig-line"></div>
  <div class="sig-label">Signature &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Date</div>
</div>`;
    }
  },

  // ─── FEE AGREEMENT ───
  {
    id: 'fee_agreement',
    label: 'Fee Agreement',
    description: 'A signed fee agreement between the claimant and recovery agent.',
    category: 'Agreement',
    required_fields: ['claimant_name', 'agent_name', 'surplus_amount'],
    fields: [
      { key: 'today', label: 'Agreement Date', type: 'text', required: true },
      { key: 'claimant_name', label: 'Claimant Full Name', type: 'text', required: true },
      { key: 'claimant_address', label: 'Claimant Address', type: 'text' },
      { key: 'property_address', label: 'Property Address', type: 'text', required: true },
      { key: 'county_name', label: 'County', type: 'text', required: true },
      { key: 'state', label: 'State', type: 'text', required: true },
      { key: 'surplus_amount', label: 'Estimated Surplus Amount', type: 'text', required: true },
      { key: 'fee_percent', label: 'Agent Fee Percentage (%)', type: 'text', required: true, default: '30', placeholder: 'e.g. 30' },
      { key: 'agent_name', label: 'Agent / Company Name', type: 'text', required: true },
      { key: 'agent_email', label: 'Agent Email', type: 'email' },
      { key: 'deadline_date', label: 'Filing Deadline', type: 'text' },
    ],
    render(f) {
      return `
<h1>SURPLUS FUNDS RECOVERY — FEE AGREEMENT</h1>
<div class="section">
  <p>This Fee Agreement ("Agreement") is entered into as of <strong>${f.today}</strong>, between:</p>
  <p><strong>Claimant:</strong> ${f.claimant_name}<br>
  Address: ${f.claimant_address || '_______________________'}</p>
  <p><strong>Recovery Agent:</strong> ${f.agent_name}<br>
  Email: ${f.agent_email || '_______________________'}</p>
</div>
<div class="section">
  <h2>1. Property and Claim</h2>
  <p>This Agreement relates to the recovery of surplus funds / excess proceeds from the following property:</p>
  <p>Property Address: <strong>${f.property_address}</strong><br>
  County: <strong>${f.county_name}</strong>, State: <strong>${f.state}</strong><br>
  Estimated Surplus Amount: <strong>${f.surplus_amount}</strong><br>
  Filing Deadline: <strong>${f.deadline_date || 'As determined by county statute'}</strong></p>
</div>
<div class="section">
  <h2>2. Services</h2>
  <p>Agent agrees to perform all necessary steps to file and pursue a claim for surplus funds on behalf of Claimant, including but not limited to: researching county requirements, preparing and submitting claim documents, and following up with the county as needed.</p>
</div>
<div class="section">
  <h2>3. Fee</h2>
  <p>In consideration for Agent's services, Claimant agrees to pay Agent a fee equal to <strong>${f.fee_percent || '30'}%</strong> of any surplus funds actually recovered and disbursed. No fee is owed if no funds are recovered.</p>
</div>
<div class="section">
  <h2>4. Authorization</h2>
  <p>Claimant authorizes Agent to act as Claimant's representative in connection with this surplus funds claim. This authorization does not constitute a Power of Attorney and is limited to filing and pursuing this claim.</p>
</div>
<div class="section">
  <h2>5. Claimant Representations</h2>
  <p>Claimant represents and warrants that Claimant has a lawful interest in the surplus funds, and that no other party has been retained to recover these same funds.</p>
</div>
<div class="section">
  <h2>6. Agreement</h2>
  <p>By signing below, both parties agree to the terms of this Agreement.</p>
  <br><br>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:48px;">
    <div>
      <div class="sig-line"></div>
      <div class="sig-label">Claimant Signature</div>
      <br>
      <p><strong>${f.claimant_name}</strong><br>Date: _______________________</p>
    </div>
    <div>
      <div class="sig-line"></div>
      <div class="sig-label">Agent Signature</div>
      <br>
      <p><strong>${f.agent_name}</strong><br>Date: _______________________</p>
    </div>
  </div>
</div>`;
    }
  },

  // ─── HEIR AFFIDAVIT ───
  {
    id: 'heir_affidavit',
    label: 'Heir / Estate Affidavit',
    description: 'Affidavit establishing heir or estate representative status for a deceased owner.',
    category: 'Affidavit',
    required_fields: ['claimant_name', 'deceased_name', 'county_name'],
    fields: [
      { key: 'today', label: 'Date', type: 'text', required: true },
      { key: 'claimant_name', label: 'Affiant Full Name (You)', type: 'text', required: true },
      { key: 'claimant_address', label: 'Affiant Address', type: 'text' },
      { key: 'deceased_name', label: 'Deceased Owner Name', type: 'text', required: true },
      { key: 'relationship', label: 'Relationship to Deceased', type: 'text', required: true, placeholder: 'e.g. Son, Spouse, Executor' },
      { key: 'death_date', label: 'Date of Death', type: 'text' },
      { key: 'property_address', label: 'Property Address', type: 'text', required: true },
      { key: 'county_name', label: 'County', type: 'text', required: true },
      { key: 'state', label: 'State', type: 'text', required: true },
      { key: 'surplus_amount', label: 'Claimed Surplus Amount', type: 'text' },
      { key: 'other_heirs', label: 'Other Known Heirs (if any)', type: 'textarea', placeholder: 'List names and relationship or write "None"' },
    ],
    render(f) {
      return `
<h1>AFFIDAVIT OF HEIRSHIP / ESTATE REPRESENTATIVE</h1>
<div class="section">
  <p>STATE OF ${f.state}<br>
  COUNTY OF ${f.county_name}</p>
  <p>I, <strong>${f.claimant_name}</strong>, being duly sworn, depose and state as follows:</p>
</div>
<div class="section">
  <p>1. I am the <strong>${f.relationship || '_______________________'}</strong> of <strong>${f.deceased_name}</strong>, who passed away on <strong>${f.death_date || '_______________________'}</strong>.</p>
  <p>2. The deceased, ${f.deceased_name}, was the owner of the property located at: <strong>${f.property_address}</strong>, in ${f.county_name} County, ${f.state}.</p>
  <p>3. I am authorized to make this claim for surplus funds in the amount of <strong>${f.surplus_amount || '_______________________'}</strong> on behalf of the estate of ${f.deceased_name}.</p>
  <p>4. To the best of my knowledge, the other heirs or claimants with an interest in this estate are:</p>
  <p>${f.other_heirs || 'None known to affiant.'}</p>
  <p>5. I declare that I have a lawful right to claim these funds and that all information provided herein is true and correct to the best of my knowledge.</p>
</div>
<div class="section">
  <p>Signed under penalty of perjury this <strong>${f.today}</strong>.</p>
  <br><br>
  <div class="sig-line"></div>
  <div class="sig-label">Affiant Signature</div>
  <br>
  <p><strong>${f.claimant_name}</strong><br>
  Address: ${f.claimant_address || '_______________________'}</p>
</div>
<div class="section">
  <h2>NOTARY ACKNOWLEDGMENT</h2>
  <p>State of _____________________ &nbsp;&nbsp; County of _____________________</p>
  <p>Subscribed and sworn to before me this ______ day of ______________, 20____.</p>
  <br>
  <div class="sig-line"></div>
  <div class="sig-label">Notary Public Signature</div>
  <p>My Commission Expires: _______________________</p>
</div>`;
    }
  },

  // ─── COVER SHEET ───
  {
    id: 'packet_cover_sheet',
    label: 'Claim Packet Cover Sheet',
    description: 'A professional cover sheet to include with a submitted claim packet.',
    category: 'Packet',
    required_fields: ['claimant_name', 'county_name'],
    fields: [
      { key: 'today', label: 'Submission Date', type: 'text', required: true },
      { key: 'claimant_name', label: 'Claimant Name', type: 'text', required: true },
      { key: 'claimant_address', label: 'Claimant Address', type: 'text' },
      { key: 'claimant_phone', label: 'Claimant Phone', type: 'text' },
      { key: 'claimant_email', label: 'Claimant Email', type: 'email' },
      { key: 'agent_name', label: 'Submitted By (Agent/Company)', type: 'text' },
      { key: 'agent_email', label: 'Agent Email', type: 'email' },
      { key: 'county_name', label: 'County', type: 'text', required: true },
      { key: 'state', label: 'State', type: 'text', required: true },
      { key: 'property_address', label: 'Property Address', type: 'text', required: true },
      { key: 'parcel_number', label: 'Parcel / APN', type: 'text' },
      { key: 'surplus_amount', label: 'Amount Claimed', type: 'text' },
      { key: 'claim_ref', label: 'Internal Case Reference', type: 'text' },
      { key: 'enclosed_docs', label: 'Enclosed Documents (one per line)', type: 'textarea', placeholder: '1. Claim Letter\n2. Photo ID (Copy)\n3. Fee Agreement\n4. Proof of Ownership' },
    ],
    render(f) {
      const docs = (f.enclosed_docs || '').split('\n').filter(Boolean).map((d, i) => `<li>${d}</li>`).join('');
      return `
<h1>CLAIM PACKET — COVER SHEET</h1>
<div class="section" style="border: 2px solid #000; padding: 16px; margin-bottom: 24px;">
  <p><strong>Date Submitted:</strong> ${f.today}</p>
  <p><strong>Case Reference:</strong> ${f.claim_ref || 'N/A'}</p>
  <p><strong>Amount Claimed:</strong> ${f.surplus_amount || 'See enclosed documents'}</p>
</div>
<div class="section">
  <h2>Property Information</h2>
  <p>Address: <strong>${f.property_address}</strong><br>
  Parcel / APN: <strong>${f.parcel_number || '_______________________'}</strong><br>
  County: <strong>${f.county_name}</strong>, State: <strong>${f.state}</strong></p>
</div>
<div class="section">
  <h2>Claimant Information</h2>
  <p>Name: <strong>${f.claimant_name}</strong><br>
  Address: ${f.claimant_address || '_______________________'}<br>
  Phone: ${f.claimant_phone || '_______________________'}<br>
  Email: ${f.claimant_email || '_______________________'}</p>
</div>
${f.agent_name ? `<div class="section">
  <h2>Submitted By</h2>
  <p>Agent / Company: <strong>${f.agent_name}</strong><br>
  Email: ${f.agent_email || '_______________________'}</p>
</div>` : ''}
<div class="section">
  <h2>Enclosed Documents</h2>
  ${docs ? `<ol>${docs}</ol>` : '<p>See attached.</p>'}
</div>
<div class="section">
  <p><em>Please process this claim at your earliest convenience. Do not hesitate to contact us with any questions.</em></p>
</div>`;
    }
  },

  // ─── IDENTITY VERIFICATION ───
  {
    id: 'identity_verification',
    label: 'Identity Verification Statement',
    description: 'A statement confirming the claimant\'s identity and relationship to the property.',
    category: 'Affidavit',
    required_fields: ['claimant_name', 'property_address'],
    fields: [
      { key: 'today', label: 'Date', type: 'text', required: true },
      { key: 'claimant_name', label: 'Claimant Full Name', type: 'text', required: true },
      { key: 'date_of_birth', label: 'Date of Birth', type: 'text' },
      { key: 'id_type', label: 'ID Type', type: 'text', placeholder: 'e.g. Driver\'s License, Passport', default: "Driver's License" },
      { key: 'id_number', label: 'ID Number (last 4 digits)', type: 'text' },
      { key: 'id_state', label: 'ID Issuing State', type: 'text' },
      { key: 'claimant_address', label: 'Current Address', type: 'text', required: true },
      { key: 'property_address', label: 'Property Address', type: 'text', required: true },
      { key: 'county_name', label: 'County', type: 'text', required: true },
      { key: 'state', label: 'State', type: 'text', required: true },
      { key: 'claimant_role', label: 'Role (Former Owner, Heir, etc.)', type: 'text' },
    ],
    render(f) {
      return `
<h1>IDENTITY VERIFICATION STATEMENT</h1>
<div class="section">
  <p>I, <strong>${f.claimant_name}</strong>, declare and affirm the following:</p>
</div>
<div class="section">
  <p>1. My full legal name is <strong>${f.claimant_name}</strong>.</p>
  <p>2. My date of birth is <strong>${f.date_of_birth || '_______________________'}</strong>.</p>
  <p>3. I currently reside at: <strong>${f.claimant_address || '_______________________'}</strong>.</p>
  <p>4. My identity is verified by a <strong>${f.id_type || '_______________________'}</strong> issued by the State of <strong>${f.id_state || '_______________________'}</strong> (last 4 digits: <strong>${f.id_number || 'XXXX'}</strong>).</p>
  <p>5. I am the <strong>${f.claimant_role || 'former owner / claimant'}</strong> with respect to the property at <strong>${f.property_address}</strong>, located in ${f.county_name} County, ${f.state}.</p>
  <p>6. A copy of my government-issued photo ID is enclosed with this claim packet.</p>
  <p>7. I declare under penalty of perjury that the foregoing is true and correct.</p>
</div>
<div class="section">
  <p>Executed on <strong>${f.today}</strong>.</p>
  <br><br>
  <div class="sig-line"></div>
  <div class="sig-label">Claimant Signature</div>
  <br>
  <p><strong>${f.claimant_name}</strong></p>
</div>`;
    }
  },
];

// Return applicable templates for a given claim
export function getTemplatesForClaim(claim, county) {
  // All templates are available — could filter by county/claim_type in future
  return DOC_TEMPLATES;
}

// Escape a value so it can be safely interpolated into template HTML.
// Field values come from claimant/claim records (including the public inquiry
// form and scraped county data), so they must never be treated as markup.
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Fill a template with provided field values.
// Every value is HTML-escaped here, once, for all templates — the templates
// themselves supply the only markup (headings, sections, signature lines).
export function fillTemplate(template, values) {
  const safe = {};
  Object.entries(values || {}).forEach(([key, value]) => {
    safe[key] = Array.isArray(value) ? value.map(escapeHtml) : escapeHtml(value);
  });
  return template.render(safe);
}
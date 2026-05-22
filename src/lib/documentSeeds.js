// Generic default packet (used when the county has no recommended_docs).
export const DEFAULT_PACKET = [
  { name: 'Notarized claim form', kind: 'claim_form' },
  { name: 'Government-issued ID', kind: 'id_proof' },
  { name: 'Signed fee agreement', kind: 'fee_agreement' },
  { name: 'Proof of ownership / deed', kind: 'deed' },
  { name: 'Cover letter with parcel & case #', kind: 'cover_letter' },
];

// Best-effort mapping from a free-text doc name → kind enum.
export function inferDocKind(name = '') {
  const n = name.toLowerCase();
  if (n.includes('claim form')) return 'claim_form';
  if (n.includes('id') || n.includes('driver') || n.includes('passport')) return 'id_proof';
  if (n.includes('fee agreement')) return 'fee_agreement';
  if (n.includes('assignment')) return 'assignment';
  if (n.includes('power of attorney') || n.includes('poa')) return 'poa';
  if (n.includes('deed') || n.includes('title')) return 'deed';
  if (n.includes('heir') || n.includes('probate') || n.includes('death')) return 'heirship';
  if (n.includes('tax') || n.includes('assessor')) return 'tax_record';
  if (n.includes('cover')) return 'cover_letter';
  if (n.includes('receipt') || n.includes('certified mail')) return 'filing_receipt';
  return 'other';
}

/**
 * Build seed doc list from county.recommended_docs (semicolon-separated)
 * or the generic default packet.
 */
export function buildSeedDocs(county) {
  const recommended = (county?.recommended_docs || '').trim();
  if (recommended) {
    return recommended
      .split(/[;\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, kind: inferDocKind(name), source: 'county_rule' }));
  }
  return DEFAULT_PACKET.map((d) => ({ ...d, source: 'template' }));
}
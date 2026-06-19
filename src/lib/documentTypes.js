// Document type registry — shared across upload center, verification engine, and OCR

export const DOCUMENT_TYPES = {
  photo_id: { label: 'Government-issued Photo ID', icon: '🪪', critical: false },
  recorded_deed: { label: 'Recorded Deed', icon: '📄', critical: false },
  recorded_lien: { label: 'Recorded Lien / Deed of Trust', icon: '📄', critical: false },
  death_certificate: { label: 'Death Certificate', icon: '📋', critical: false },
  probate_docs: { label: 'Probate / Letters Testamentary', icon: '⚖️', critical: true },
  trust_docs: { label: 'Trust Documentation', icon: '📜', critical: true },
  assignment_agreement: { label: 'Assignment Agreement', icon: '✍️', critical: true },
  assignor_id: { label: "Assignor's ID / Proof of Interest", icon: '📄', critical: false },
  statement_of_amount_due: { label: 'Statement of Amount Due', icon: '💰', critical: false },
  poa_document: { label: 'Power of Attorney', icon: '⚖️', critical: true },
  corporate_authority_docs: { label: 'Corporate Authority Docs', icon: '🏢', critical: true },
  utility_bills: { label: 'Utility Bills / Residency Proof', icon: '🧾', critical: false },
  repair_receipts: { label: 'Repair / Improvement Receipts', icon: '🔧', critical: false },
  homestead_support: { label: 'Homestead Documentation', icon: '🏠', critical: false },
  w9: { label: 'IRS W-9 Form', icon: '📝', critical: false },
  claim_form_signed: { label: 'Signed Claim Form', icon: '✅', critical: true },
  notary_page: { label: 'Notary Page / Acknowledgment', icon: '🔏', critical: false },
  other_supporting_document: { label: 'Other Supporting Document', icon: '📁', critical: false },
};

export const DOC_TYPE_LIST = Object.entries(DOCUMENT_TYPES).map(([value, cfg]) => ({
  value,
  label: cfg.label,
  icon: cfg.icon,
  critical: cfg.critical,
}));

// Map checklist doc labels to doc types for matching
export const CHECKLIST_DOC_TYPE_MAP = {
  'government-issued photo id': 'photo_id',
  'photo id': 'photo_id',
  'death certificate': 'death_certificate',
  'letters testamentary': 'probate_docs',
  'letters of administration': 'probate_docs',
  'probate': 'probate_docs',
  'probate court order': 'probate_docs',
  'recorded deed': 'recorded_deed',
  'grant deed': 'recorded_deed',
  'deed': 'recorded_deed',
  'recorded lien': 'recorded_lien',
  'deed of trust': 'recorded_lien',
  'mortgage': 'recorded_lien',
  'lien': 'recorded_lien',
  'assignment agreement': 'assignment_agreement',
  'assignment': 'assignment_agreement',
  'power of attorney': 'poa_document',
  'poa': 'poa_document',
  'w-9': 'w9',
  'w9': 'w9',
  'irs w-9': 'w9',
  'statement of amount due': 'statement_of_amount_due',
  'payoff statement': 'statement_of_amount_due',
  'beneficiary statement': 'statement_of_amount_due',
  'homestead': 'homestead_support',
  'trust': 'trust_docs',
  'corporate': 'corporate_authority_docs',
  'claim form': 'claim_form_signed',
};

/**
 * Given a checklist item doc label, find the best matching document type key.
 */
export function matchDocTypeFromLabel(docLabel) {
  const lower = (docLabel || '').toLowerCase();
  for (const [keyword, type] of Object.entries(CHECKLIST_DOC_TYPE_MAP)) {
    if (lower.includes(keyword)) return type;
  }
  return null;
}

/**
 * Given a checklist and uploaded documents, compute per-requirement status.
 * Returns array of { doc, why, conditional, docType, status, uploads, confidence }
 */
export function computeDocumentReadiness(checklist, uploads) {
  return checklist.map(item => {
    const matchedType = matchDocTypeFromLabel(item.doc);
    const matchingUploads = uploads.filter(u =>
      (u.document_type && u.document_type === matchedType) ||
      (u.document_type_suggested && u.document_type_suggested === matchedType)
    );

    let status = 'missing';
    if (matchingUploads.length > 0) {
      const anyVerified = matchingUploads.some(u => u.verification_status === 'verified');
      const anyFlagged = matchingUploads.some(u => u.verification_status === 'flagged' || u.ocr_status === 'unreadable');
      const anyRejected = matchingUploads.some(u => u.verification_status === 'rejected');
      if (anyRejected) status = 'flagged';
      else if (anyVerified) status = 'verified';
      else if (anyFlagged) status = 'flagged';
      else status = 'uploaded_unverified';
    }

    const bestUpload = matchingUploads.find(u => u.verification_status === 'verified') || matchingUploads[0];

    return {
      ...item,
      docType: matchedType,
      status,
      uploads: matchingUploads,
      bestUpload,
      confidence: bestUpload?.ocr_confidence || null,
    };
  });
}

/**
 * Compute overall packet readiness from readiness rows.
 */
export function computeReadinessSummary(readinessRows) {
  const total = readinessRows.length;
  const verified = readinessRows.filter(r => r.status === 'verified').length;
  const uploaded = readinessRows.filter(r => r.status === 'uploaded_unverified').length;
  const missing = readinessRows.filter(r => r.status === 'missing').length;
  const flagged = readinessRows.filter(r => r.status === 'flagged').length;

  let badge = 'not_ready';
  if (missing === 0 && flagged === 0) badge = 'ready';
  else if (missing === 0) badge = 'mostly_ready';
  else if (missing <= Math.ceil(total * 0.3)) badge = 'mostly_ready';

  return { total, verified, uploaded, missing, flagged, badge };
}
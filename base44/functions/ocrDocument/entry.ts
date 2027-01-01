import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { consumeRateLimit } from '../../shared/throttle.ts';

// Document type classifier based on keywords found in OCR text
function classifyDocumentType(text, filename) {
  const t = (text || '').toLowerCase();
  const f = (filename || '').toLowerCase();

  const checks = [
    { type: 'death_certificate', keywords: ['death certificate', 'certificate of death', 'decedent', 'date of death', 'cause of death'] },
    { type: 'probate_docs', keywords: ['letters testamentary', 'letters of administration', 'probate', 'estate of', 'order for probate', 'petition for probate', 'court order'] },
    { type: 'recorded_lien', keywords: ['deed of trust', 'mortgage', 'deed of trust', 'lien', 'judgment lien', 'lis pendens', 'amount due', 'amount owing', 'payoff'] },
    { type: 'recorded_deed', keywords: ['grant deed', 'quitclaim deed', 'warranty deed', 'recorded deed', 'deed recorded', 'grantor', 'grantee', 'parcel number', 'apn'] },
    { type: 'poa_document', keywords: ['power of attorney', 'attorney in fact', 'durable power', 'principal', 'agent authority'] },
    { type: 'assignment_agreement', keywords: ['assignment of rights', 'assignor', 'assignee', 'hereby assigns', 'assignment agreement', 'assign all right'] },
    { type: 'statement_of_amount_due', keywords: ['amount due', 'amount owing', 'payoff statement', 'beneficiary statement', 'statement of amount', 'outstanding balance'] },
    { type: 'trust_docs', keywords: ['declaration of trust', 'revocable trust', 'irrevocable trust', 'trustee', 'certification of trust', 'trust agreement', 'articles of trust'] },
    { type: 'corporate_authority_docs', keywords: ['certificate of good standing', 'articles of incorporation', 'corporate resolution', 'board resolution', 'operating agreement', 'fictitious business', 'certificate of status'] },
    { type: 'photo_id', keywords: ['driver license', 'driver\'s license', 'identification card', 'passport', 'state id', 'date of birth', 'dob', 'expiration date', 'license no', 'id number'] },
    { type: 'w9', keywords: ['w-9', 'w9', 'request for taxpayer', 'taxpayer identification', 'backup withholding', 'form w-9'] },
    { type: 'claim_form_signed', keywords: ['claim for excess proceeds', 'claim for surplus', 'claimant signature', 'hereby claims', 'excess proceeds claim form'] },
    { type: 'homestead_support', keywords: ['homestead', 'homestead exemption', 'primary residence', 'declaration of homestead'] },
  ];

  for (const check of checks) {
    const score = check.keywords.filter(kw => t.includes(kw) || f.includes(kw)).length;
    if (score >= 1) return { type: check.type, score };
  }
  return { type: 'other_supporting_document', score: 0 };
}

// Extract structured fields from OCR text
function extractFields(text) {
  const t = text || '';
  const fields = {
    full_name: null,
    parcel_number: null,
    document_date: null,
    notary_detected: false,
    entity_name: null,
    death_certificate_name: null,
    lien_amount: null,
    deed_recording_date: null,
    address: null,
    signatures_detected: false,
  };

  // Parcel / APN
  const apnMatch = t.match(/(?:apn|parcel(?:\s+no\.?)?|assessor'?s?\s+parcel)[\s:#]*([0-9]{3}[-\s][0-9]{2,3}[-\s][0-9]{2,3}(?:[-\s][0-9]{1,4})?)/i);
  if (apnMatch) fields.parcel_number = apnMatch[1].trim();

  // Dollar amounts (lien)
  const amtMatch = t.match(/\$[\s]?([0-9,]+(?:\.[0-9]{2})?)/);
  if (amtMatch) fields.lien_amount = amtMatch[0].trim();

  // Date patterns
  const dateMatch = t.match(/(?:dated?|recorded?|issued?|signed?)[\s:]+([A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i);
  if (dateMatch) fields.document_date = dateMatch[1].trim();

  // Notary detection
  fields.notary_detected = /notary|notarized|sworn|acknowledged before me|commission expires|notary public/i.test(t);

  // Signature detection
  fields.signatures_detected = /signature|signed by|\/s\/|by:\s*___|\bx\b.*signed/i.test(t);

  // Entity names (LLC, Corp, Trust)
  const entityMatch = t.match(/([A-Z][A-Za-z\s&,.']+(?:LLC|L\.L\.C\.|Inc\.|Corp\.|Corporation|Trust|LP|LLP|Partnership))/);
  if (entityMatch) fields.entity_name = entityMatch[1].trim();

  // Death cert name
  const dcMatch = t.match(/(?:name of deceased|decedent'?s?\s+name|name:)\s+([A-Z][A-Za-z\s,.-]+)/i);
  if (dcMatch) fields.death_certificate_name = dcMatch[1].trim();

  // Address detection
  const addrMatch = t.match(/\d+\s+[A-Za-z\s]+(?:St|Ave|Blvd|Dr|Rd|Way|Ct|Ln|Pl|Circle|Cir|Court|Street|Avenue|Drive|Road|Lane)\b[.,]?\s+[A-Za-z\s]+,\s+[A-Z]{2}\s+\d{5}/i);
  if (addrMatch) fields.address = addrMatch[0].trim();

  return fields;
}

// Compute confidence level
function computeConfidence(score, extractedFields, docType) {
  const filledFieldCount = Object.values(extractedFields).filter(v => v !== null && v !== false).length;
  if (score >= 3 && filledFieldCount >= 3) return { level: 'high', numeric: 0.88 };
  if (score >= 2 || filledFieldCount >= 2) return { level: 'medium', numeric: 0.65 };
  return { level: 'low', numeric: 0.35 };
}

// Build flags from extracted fields + doc type
function buildFlags(extractedFields, docType, text) {
  const flags = [];
  if (!extractedFields.parcel_number && ['recorded_deed', 'recorded_lien', 'claim_form_signed'].includes(docType)) {
    flags.push('Parcel number not found — verify manually');
  }
  if (!extractedFields.notary_detected && ['assignment_agreement', 'poa_document', 'claim_form_signed'].includes(docType)) {
    flags.push('Notary seal not detected — required for this document type');
  }
  if (!extractedFields.document_date) {
    flags.push('Document date not detected — verify document is dated');
  }
  if (docType === 'photo_id' && !extractedFields.full_name) {
    flags.push('Name not clearly detected — ensure ID is fully visible');
  }
  if (!extractedFields.signatures_detected && ['assignment_agreement', 'poa_document', 'claim_form_signed', 'probate_docs'].includes(docType)) {
    flags.push('Signature not detected — confirm document is fully executed');
  }
  return flags;
}

Deno.serve(async (req) => {
  let markFailed = async () => {};
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { document_id, file_url, file_name, document_type_hint } = await req.json().catch(() => ({}));
    if (!document_id || !file_url) {
      return Response.json({ error: 'document_id and file_url required' }, { status: 400 });
    }

    if (!(await consumeRateLimit(base44, `ocr:${user.id}`, 60, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many documents in the last hour. Please try again later.' }, { status: 429 });
    }

    // Mark as queued (row-level rules decide whether the caller may touch this document)
    await base44.entities.ClaimDocument.update(document_id, { ocr_status: 'queued_for_ocr' });
    markFailed = () => base44.entities.ClaimDocument.update(document_id, { ocr_status: 'ocr_failed' }).catch(() => {});

    // Use InvokeLLM to extract OCR text and classify
    let ocrText = '';
    let llmExtracted = {};

    try {
      const ocrResult = await base44.integrations.Core.InvokeLLM({
        prompt: `You are an OCR and document analysis assistant for a legal claims processing system.

Analyze this document image/PDF and extract all visible text and key fields.

Return a JSON object with these fields:
- raw_text: string (all visible text, max 2000 chars)
- full_name: string or null (person's name if found)
- parcel_number: string or null (APN or parcel number if found)
- document_date: string or null (date the document was signed/issued/recorded)
- deed_recording_date: string or null (recording date if different from document date)
- notary_detected: boolean (is a notary block, seal, or acknowledgment visible?)
- signatures_detected: boolean (are signatures or signature lines visible?)
- entity_name: string or null (LLC, Corp, Trust, or business name if present)
- death_certificate_name: string or null (decedent name if this is a death cert)
- lien_amount: string or null (dollar amount if lien/payoff document)
- address: string or null (property or mailing address if visible)
- document_keywords: array of strings (top 5-10 relevant keywords found)
- suggested_document_type: one of [photo_id, recorded_deed, recorded_lien, death_certificate, probate_docs, trust_docs, assignment_agreement, assignor_id, statement_of_amount_due, poa_document, corporate_authority_docs, w9, claim_form_signed, homestead_support, other_supporting_document]
- classification_confidence: number between 0 and 1

Be conservative — if something is unclear, return null rather than guessing.`,
        file_urls: [file_url],
        response_json_schema: {
          type: 'object',
          properties: {
            raw_text: { type: 'string' },
            full_name: { type: ['string', 'null'] },
            parcel_number: { type: ['string', 'null'] },
            document_date: { type: ['string', 'null'] },
            deed_recording_date: { type: ['string', 'null'] },
            notary_detected: { type: 'boolean' },
            signatures_detected: { type: 'boolean' },
            entity_name: { type: ['string', 'null'] },
            death_certificate_name: { type: ['string', 'null'] },
            lien_amount: { type: ['string', 'null'] },
            address: { type: ['string', 'null'] },
            document_keywords: { type: 'array', items: { type: 'string' } },
            suggested_document_type: { type: 'string' },
            classification_confidence: { type: 'number' },
          }
        }
      });
      llmExtracted = ocrResult || {};
      ocrText = llmExtracted.raw_text || '';
    } catch (llmErr) {
      console.error('LLM OCR error:', llmErr.message);
      await markFailed();
      return Response.json({ error: 'This document could not be read. Please try again.' }, { status: 502 });
    }

    // Classify document type
    const keywordClassification = classifyDocumentType(ocrText, file_name);
    const suggestedType = llmExtracted.suggested_document_type || keywordClassification.type;
    const finalType = document_type_hint || suggestedType;

    // Build extracted fields (merge LLM + regex fallback)
    const regexFields = extractFields(ocrText);
    const extractedFields = {
      full_name: llmExtracted.full_name || regexFields.full_name,
      parcel_number: llmExtracted.parcel_number || regexFields.parcel_number,
      document_date: llmExtracted.document_date || regexFields.document_date,
      deed_recording_date: llmExtracted.deed_recording_date || regexFields.deed_recording_date,
      notary_detected: llmExtracted.notary_detected ?? regexFields.notary_detected,
      signatures_detected: llmExtracted.signatures_detected ?? regexFields.signatures_detected,
      entity_name: llmExtracted.entity_name || regexFields.entity_name,
      death_certificate_name: llmExtracted.death_certificate_name || regexFields.death_certificate_name,
      lien_amount: llmExtracted.lien_amount || regexFields.lien_amount,
      address: llmExtracted.address || regexFields.address,
      document_keywords: llmExtracted.document_keywords || [],
    };

    // Compute confidence
    const numericConfidence = llmExtracted.classification_confidence
      || computeConfidence(keywordClassification.score, extractedFields, finalType).numeric;
    const confidenceLevel = numericConfidence >= 0.75 ? 'high' : numericConfidence >= 0.5 ? 'medium' : 'low';

    // Build flags
    const flags = buildFlags(extractedFields, finalType, ocrText);

    // Critical legal docs default to needs_review
    const criticalTypes = ['probate_docs', 'assignment_agreement', 'poa_document', 'corporate_authority_docs', 'trust_docs', 'claim_form_signed'];
    const verificationStatus = criticalTypes.includes(finalType) ? 'needs_review' :
      confidenceLevel === 'high' ? 'uploaded_unverified' : 'needs_review';

    // Update the ClaimDocument record
    await base44.entities.ClaimDocument.update(document_id, {
      ocr_status: 'ocr_complete',
      document_type_suggested: suggestedType,
      document_type: finalType || null,
      ocr_confidence: confidenceLevel,
      ocr_confidence_score: numericConfidence,
      extracted_fields: extractedFields,
      extracted_text: ocrText.substring(0, 3000),
      ocr_flags: flags,
      verification_status: verificationStatus,
    });

    return Response.json({
      success: true,
      document_id,
      suggested_type: suggestedType,
      confidence: confidenceLevel,
      confidence_score: numericConfidence,
      extracted_fields: extractedFields,
      flags,
      verification_status: verificationStatus,
    });

  } catch (error) {
    console.error('ocrDocument error:', error.message);
    await markFailed();
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});
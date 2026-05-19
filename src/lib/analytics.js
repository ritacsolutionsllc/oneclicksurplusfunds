import { base44 } from '@/api/base44Client';

// Thin wrapper around base44.analytics.track so events flow into Google Analytics
// (and any other configured destinations) for funnel/path analysis.
// Use indicative event names and minimal, non-PII properties.
export function trackEvent(eventName, properties = {}) {
  try {
    base44.analytics.track({ eventName, properties });
  } catch {
    // never let analytics break the user flow
  }
}

// Canonical event names for the claim management funnel.
// Keep this list short and stable so GA funnel reports stay clean.
export const EVENTS = {
  CLAIM_CREATED: 'claim_created',
  CLAIM_STATUS_CHANGED: 'claim_status_changed',
  CONTACT_LOGGED: 'claim_contact_logged',
  AGREEMENT_CREATED: 'claim_agreement_created',
  AGREEMENT_SENT_FOR_SIGNATURE: 'claim_agreement_sent_for_signature',
  AGREEMENT_SIGNED: 'claim_agreement_signed',
  CLAIM_PDF_GENERATED: 'claim_pdf_generated',
};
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
  // ROI Calculator
  ROI_CALCULATOR_CALCULATED: 'roi_calculator_calculated',
  ROI_CALCULATOR_INPUT_CHANGED: 'roi_calculator_input_changed',
  // County SEO pages
  COUNTY_PAGE_FILTER_USED: 'county_page_filter_used',
  COUNTY_PAGE_SEARCH: 'county_page_search',
  // Lead Finder
  LEAD_FILTER_APPLIED: 'lead_filter_applied',
  LEAD_QUICK_FILTER_CLICKED: 'lead_quick_filter_clicked',
  LEAD_SEARCH_QUERY: 'lead_search_query',
  // Acquisition -> paid funnel (shared taxonomy across the portfolio; docs/analytics-events.md)
  LANDING_VIEW: 'landing_view',
  PRIMARY_CTA_CLICK: 'primary_cta_click',
  SIGNUP_STARTED: 'signup_started',
  PRICING_VIEWED: 'pricing_viewed',
  CHECKOUT_STARTED: 'checkout_started',
  CHECKOUT_FAILED: 'checkout_failed',
  PURCHASE_COMPLETED: 'purchase_completed',
  CRITICAL_ERROR: 'critical_error',
  // Claimant Portal acquisition
  CLAIMANT_LOOKUP: 'claimant_lookup',
  CLAIMANT_INQUIRY_SUBMITTED: 'claimant_inquiry_submitted',
};

const fired = new Set();
/** Fire an event at most once per page load (landing/pricing views, purchase confirmation). */
export function trackEventOnce(key, eventName, properties = {}) {
  if (fired.has(key)) return;
  fired.add(key);
  trackEvent(eventName, properties);
}
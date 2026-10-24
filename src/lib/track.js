// Funnel analytics helper. Events land in the Base44 Analytics dashboard
// (base44.analytics.track). Taxonomy: docs/analytics-events.md.
//
// Rules:
// - Never send PII (emails, names, phone numbers), secrets, or payment details.
// - Only these event names are allowed, so the funnel stays consistent across apps.
// - Tracking must never break the UI: every call is fire-and-forget and swallows errors.
import { base44 } from "@/api/base44Client";

export const EVENTS = Object.freeze({
  LANDING_VIEW: "landing_view",
  PRIMARY_CTA_CLICK: "primary_cta_click",
  SIGNUP_STARTED: "signup_started",
  SIGNUP_COMPLETED: "signup_completed",
  ACTIVATION_COMPLETED: "activation_completed",
  PRICING_VIEWED: "pricing_viewed",
  CHECKOUT_STARTED: "checkout_started",
  CHECKOUT_FAILED: "checkout_failed",
  PURCHASE_COMPLETED: "purchase_completed",
  LEAD_SUBMITTED: "lead_submitted",
  CRITICAL_ERROR: "critical_error",
});

const ALLOWED = new Set(Object.values(EVENTS));
const PII_KEYS = /email|phone|password|secret|token|card|ssn|^(full_?|first_?|last_?)?name$|address/i;
const onceKeys = new Set();

function clean(props) {
  const out = {};
  for (const [k, v] of Object.entries(props || {})) {
    if (PII_KEYS.test(k)) continue;
    if (v === undefined) continue;
    if (typeof v === "string") out[k] = v.slice(0, 120);
    else if (typeof v === "number" || typeof v === "boolean" || v === null) out[k] = v;
  }
  return out;
}

export function track(eventName, properties) {
  try {
    if (!ALLOWED.has(eventName)) return;
    base44.analytics.track({ eventName, properties: clean(properties) });
  } catch {
    // analytics must never break the product
  }
}

/** Track at most once per page load for a given key (e.g. landing_view per route). */
export function trackOnce(key, eventName, properties) {
  if (onceKeys.has(key)) return;
  onceKeys.add(key);
  track(eventName, properties);
}

/** Records a failed critical step without leaking the raw error text. */
export function trackError(step, err) {
  const code = err?.response?.status || err?.status || (err?.name ?? "error");
  track(EVENTS.CRITICAL_ERROR, { step, code: String(code) });
}

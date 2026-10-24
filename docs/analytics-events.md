# Funnel analytics events

This app already had `src/lib/analytics.js` (`trackEvent`) and claim-funnel events. The
portfolio's acquisition-to-paid events were added to its `EVENTS` map, plus
`trackEventOnce` for once-per-page-load events. No second helper was introduced.

| Event | Fires when | Properties |
| --- | --- | --- |
| `landing_view` | Landing mounts (once per page load) | `page`, `checkout_return` |
| `primary_cta_click` | Hero "Start free" or a pricing plan clicked | `cta`, `location`, `plan?` |
| `signup_started` | Visitor sent to /signup from the hero | `source` |
| `pricing_viewed` | Pricing page mounts (once per page load) | `page` |
| `checkout_started` | Checkout request sent (subscription or lifetime) | `plan`, `source` |
| `checkout_failed` | Checkout request errors or returns no URL | `plan`, `source`, `code?` |
| existing | `claim_created`, `claim_status_changed`, `claim_agreement_signed`, ROI calculator, lead finder events | unchanged |

Activation proxy: `claim_created` (first claim) - already instrumented.

## KPIs and sources

| KPI | Definition | Source |
| --- | --- | --- |
| Visitor -> signup | `signup_started` / `landing_view` | Base44 Analytics |
| Activation | first `claim_created` per user | Base44 Analytics |
| Pricing -> checkout | `checkout_started` / `pricing_viewed` | Base44 Analytics |
| Paid conversions, revenue | Live transactions | Stripe dashboard (see gap) |

Gap: `purchase_completed` is not emitted. The main Pricing checkout posts to an external
Superagent function (`superagent-b2d614b7.base44.app/functions/createStripeCheckout`), so
this app's own webhook never receives that payment. See the approval queue.

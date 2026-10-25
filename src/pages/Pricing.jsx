import { useState, useEffect } from "react";
import { trackEvent, trackEventOnce, EVENTS } from "@/lib/analytics";
import { isLifetimeOfferActive } from "@/lib/offers";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, ArrowRight, ShieldCheck } from "lucide-react";
import PublicNav from "@/components/public/PublicNav";
import AppFooter from "@/components/layout/AppFooter";
import PricingFAQ from "@/components/pricing/PricingFAQ";
import { base44 } from "@/api/base44Client";

// One-time lifetime launch prices (Stripe)
// Lifetime launch offer hard-expires after July 4, 2026 (Pacific)
const LIFETIME_OFFER_ACTIVE = isLifetimeOfferActive();

const LIFETIME_PRICE_IDS = {
  lifetime_pro: "price_1ThF5oGjV1Qo4p4LTSgY7bU4",
  lifetime_agency: "price_1ThF5oGjV1Qo4p4L0N1CrZKI",
};

const PLANS = [
  {
    name: "Free",
    price: { monthly: "$0", annual: "$0" },
    sub: { monthly: "forever", annual: "forever" },
    planKey: null,
    best: "Explore the product & learn the process",
    features: [
      "Demo counties & masked lead preview",
      "Lesson tracks & county playbooks",
      "Up to 2 active claims",
      "Drag-and-drop claims pipeline",
      "30-day performance dashboard",
      "Document tracking basics",
    ],
    cta: "Start Free",
  },
  {
    name: "Starter",
    price: { monthly: "$29", annual: "$278" },
    sub: { monthly: "per month", annual: "per year · save 20%" },
    planKey: { monthly: "starter_monthly", annual: "starter_annual" },
    best: "A solo operator landing first deals",
    trial: "7-day free trial",
    features: [
      "Full county database",
      "Up to 20 active claims",
      "Claim tracking & task pipeline",
      "Document vault (50 docs)",
      "Agreement templates",
      "Outreach template library",
      "Email support",
    ],
    cta: "Choose Starter",
  },
  {
    name: "Pro",
    price: { monthly: "$99", annual: "$950" },
    sub: { monthly: "per month", annual: "per year · save 20%" },
    planKey: { monthly: "pro_monthly", annual: "pro_annual" },
    best: "An active recovery business",
    badge: "Most popular",
    highlight: true,
    trial: "7-day free trial",
    features: [
      "Everything in Starter",
      "Unlimited active claims",
      "AI lead scoring & OSINT lab",
      "Skip tracing & enrichment tools",
      "Outreach with e-signature agreements",
      "Deal Marketplace & deal sharing",
      "Calendar & deadline tracking",
      "Pro Info Hub & priority support",
    ],
    cta: "Choose Pro",
  },
  {
    name: "Agency",
    price: { monthly: "$249", annual: "$2,390" },
    sub: { monthly: "per month", annual: "per year · save 20%" },
    planKey: { monthly: "agency_monthly", annual: "agency_annual" },
    best: "Teams running high-volume operations",
    trial: "7-day free trial",
    features: [
      "Everything in Pro",
      "Up to 5 team seats",
      "Team workspace",
      "Bulk enrichment queue",
      "White-label claimant portal",
      "Custom reporting",
      "Dedicated support",
    ],
    cta: "Choose Agency",
  },
];

const LIFETIME_PLANS = [
  {
    name: "Lifetime PRO",
    price: "$149",
    originalPrice: "$300",
    sub: "one-time payment · no subscriptions",
    planKey: "lifetime_pro",
    best: "Ideal for solo surplus-funds investors and small teams getting started.",
    features: [
      "Full surplus funds CRM: track every case from lead → documents → filed → paid",
      "Drag-and-drop claim pipeline stages",
      "Centralized contact and case history: calls, texts, emails, notes, and tasks",
      "Smart follow-up tools: templates and reminders",
      "Document hub: keep agreements, IDs, proofs, and court filings organized",
      "Unlimited active claims",
      "AI lead scoring & OSINT lab",
      "Skip tracing & enrichment tools",
      "Outreach with e-signature agreements",
      "Deal Marketplace & deal sharing",
      "Calendar & deadline tracking",
      "Pro Info Hub & priority support",
    ],
    highlight: true,
    cta: "Claim Lifetime PRO",
  },
  {
    name: "Lifetime Agency",
    price: "$249",
    originalPrice: "$500",
    sub: "one-time payment · no per-seat subscriptions",
    planKey: "lifetime_agency",
    best: "Built for agencies and teams running high‑volume surplus funds operations.",
    features: [
      "Everything in Lifetime PRO",
      "Multi-user access for entire team",
      "Team workspace & roles: assign cases, manage permissions",
      "Client portal: status updates, document upload, communication history",
      "Reporting & insights: track response rates, recovery pipeline, team performance",
      "Agency-ready branding: your firm front and center in client communications",
      "Up to 5 team seats",
      "Bulk enrichment queue",
      "White-label claimant portal",
      "Custom reporting",
      "Dedicated support",
    ],
    cta: "Claim Lifetime Agency",
  },
];

const COMPARE = [
  ["Official free state search", "Use any time", "Free elsewhere"],
  ["County workflow & claim tracking", "Included", "Not offered"],
  ["Built-in lessons & playbooks", "Included", "Usually separate"],
  ["Outreach + agreements in one place", "Included (Pro)", "Varies"],
  ["Accessible starting price", "$29/mo", "Often $99/mo+"],
];

export default function Pricing() {
  const [billing, setBilling] = useState("monthly");
  const [loading, setLoading] = useState(null);
  const [showLifetime, setShowLifetime] = useState(false);

  useEffect(() => {
    trackEventOnce("pricing", EVENTS.PRICING_VIEWED, { page: "pricing" });
  }, []);

  async function handleLifetimeCheckout(planKey) {
    if (!LIFETIME_OFFER_ACTIVE) {
      alert("The lifetime launch offer has ended.");
      setShowLifetime(false);
      return;
    }
    if (window.self !== window.top) {
      alert("Checkout works only from the published app. Please open this site in a new tab.");
      return;
    }
    setLoading(planKey);
    trackEvent(EVENTS.CHECKOUT_STARTED, { plan: planKey, source: "pricing_lifetime" });
    try {
      const response = await base44.functions.invoke("createCheckoutSession", {
        plan: planKey,
        success_url: window.location.origin + "/?checkout=success",
        cancel_url: window.location.href,
      });
      if (response.data?.url) window.location.href = response.data.url;
      else {
        trackEvent(EVENTS.CHECKOUT_FAILED, { plan: planKey, source: "pricing_lifetime" });
        alert("Could not start checkout. Please try again.");
      }
    } catch {
      trackEvent(EVENTS.CHECKOUT_FAILED, { plan: planKey, source: "pricing_lifetime" });
      alert("Error starting checkout. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  async function handleUpgrade(planKey) {
    if (!planKey) return;
    if (window.self !== window.top) {
      alert("Checkout works only from the published app. Please open this site in a new tab.");
      return;
    }
    setLoading(planKey);
    trackEvent(EVENTS.PRIMARY_CTA_CLICK, { cta: "choose_plan", plan: planKey, location: "pricing" });
    trackEvent(EVENTS.CHECKOUT_STARTED, { plan: planKey, source: "pricing" });
    try {
      // This app's own checkout: amounts come from the server-side catalog and this app's
      // stripeWebhook grants the plan (metadata.plan).
      const res = await base44.functions.invoke("createCheckoutSession", {
        plan: planKey,
        referral_code: (() => { try { return localStorage.getItem("oneclick_referral_code"); } catch { return null; } })(),
        success_url: window.location.origin + "/?checkout=success",
        cancel_url: window.location.href,
      });
      if (res.data?.url) window.location.href = res.data.url;
      else {
        trackEvent(EVENTS.CHECKOUT_FAILED, { plan: planKey, source: "pricing", code: "no_url" });
        alert("Could not start checkout. Please try again.");
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401) {
        // Subscriptions are tied to an account: sign in, then come back to pricing.
        base44.auth.redirectToLogin(window.location.href);
        return;
      }
      trackEvent(EVENTS.CHECKOUT_FAILED, { plan: planKey, source: "pricing", code: String(status || "error") });
      alert("Error starting checkout. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden px-5 lg:px-10 pt-14 lg:pt-20 pb-8">
          <div className="absolute inset-0 bg-hero-gradient" />
          <div className="relative max-w-3xl mx-auto text-center">
            <div className="text-[11px] tracking-[0.22em] uppercase text-primary mb-3">Pricing</div>
            {showLifetime ? (
              <>
                <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight mb-4">
                  Choose Your Lifetime Plan
                </h1>
                <p className="text-lg text-muted-foreground leading-relaxed mb-7">
                  Select the plan that fits your surplus funds operation today and scale without ever worrying about monthly software bills again.
                </p>
                <p className="text-accent font-semibold mb-6">Launch pricing valid until July 4 only</p>
              </>
            ) : (
              <>
                <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight mb-4">
                  Priced for the work you actually do.
                </h1>
                <p className="text-lg text-muted-foreground leading-relaxed mb-7">
                  Built to give recovery professionals more workflow depth at an accessible price.
                  Start free, learn the process, and upgrade as your case volume grows.
                </p>
              </>
            )}
            <div className="inline-flex items-center gap-1 bg-muted rounded-full p-1">
              {!showLifetime && ["monthly", "annual"].map((b) => (
                <button
                  key={b}
                  onClick={() => setBilling(b)}
                  className={`px-5 py-1.5 rounded-full text-sm font-medium transition capitalize ${
                    billing === b ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {b}
                  {b === "annual" && <span className="text-success font-semibold ml-1.5">Save 20%</span>}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Lifetime vs Subscription toggle */}
        {LIFETIME_OFFER_ACTIVE && !showLifetime && (
          <section className="px-5 lg:px-10 pb-6 text-center">
            <button
              onClick={() => setShowLifetime(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/15 border border-accent/30 hover:bg-accent/25 transition text-sm font-medium text-accent"
            >
              ✨ Limited time: See Lifetime Plans (July 4 only)
            </button>
          </section>
        )}

        {/* Plans */}
        <section className="px-5 lg:px-10 pb-12">
          <div className="max-w-7xl mx-auto">
            {showLifetime ? (
              <div className="grid sm:grid-cols-2 gap-5">
                {LIFETIME_PLANS.map((plan) => (
                  <Card
                    key={plan.name}
                    className={`p-6 flex flex-col relative ${plan.highlight ? "border-primary/50 ring-1 ring-primary/20" : ""}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="font-display text-xl text-foreground">{plan.name}</div>
                      <div className="text-xs text-muted-foreground line-through">{plan.originalPrice}</div>
                    </div>
                    <div className="flex items-end gap-1 mb-1">
                      <span className="text-4xl font-display text-foreground">{plan.price}</span>
                    </div>
                    <div className="text-xs text-muted-foreground mb-4">{plan.sub}</div>

                    {/* Pro member refund note */}
                    {plan.name === "Lifetime PRO" && (
                      <div className="mb-4 p-3 bg-primary/8 border border-primary/20 rounded text-xs text-foreground/90">
                        Already a PRO member? Upgrade for $149 and get your PRO membership amount refunded. Limited time only.
                      </div>
                    )}

                    <div className="mt-2 mb-4 text-sm">
                      <span className="text-[10px] tracking-widest uppercase text-muted-foreground">Ideal for</span>
                      <p className="text-foreground/90 mt-0.5">{plan.best}</p>
                    </div>

                    <ul className="space-y-2 flex-1 mb-5">
                      {plan.features.map((f) => (
                        <li key={f} className="flex gap-2 items-start text-sm text-foreground/90">
                          <Check className="w-4 h-4 text-success mt-0.5 shrink-0" /> <span>{f}</span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      onClick={() => handleLifetimeCheckout(plan.planKey)}
                      disabled={loading === plan.planKey}
                      variant={plan.highlight ? "default" : "outline"}
                      className="w-full"
                    >
                      {loading === plan.planKey ? "Loading…" : plan.cta}
                    </Button>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLANS.map((plan) => {
              const price = plan.price[billing];
              const planKey = plan.planKey?.[billing] ?? null;
              return (
                <Card
                  key={plan.name}
                  className={`p-6 flex flex-col relative ${plan.highlight ? "border-primary/50 ring-1 ring-primary/20" : ""}`}
                >
                  {plan.badge && (
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] tracking-widest uppercase font-semibold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground whitespace-nowrap">
                      {plan.badge}
                    </div>
                  )}
                  <div className="font-display text-xl text-foreground">{plan.name}</div>
                  <div className="mt-2 flex items-end gap-1">
                    <span className="text-4xl font-display text-foreground">{price}</span>
                    <span className="text-sm text-muted-foreground mb-1.5">/{billing === "monthly" ? "mo" : "yr"}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{plan.sub[billing]}</div>
                  {plan.trial && <div className="text-xs text-success font-medium mt-1">{plan.trial}</div>}

                  <div className="mt-4 mb-4 text-sm">
                    <span className="text-[10px] tracking-widest uppercase text-muted-foreground">Best for</span>
                    <p className="text-foreground/90 mt-0.5">{plan.best}</p>
                  </div>

                  <ul className="space-y-2 flex-1 mb-5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex gap-2 items-start text-sm text-foreground/90">
                        <Check className="w-4 h-4 text-success mt-0.5 shrink-0" /> <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {planKey ? (
                    <Button
                      onClick={() => handleUpgrade(planKey)}
                      disabled={loading === planKey}
                      variant={plan.highlight ? "default" : "outline"}
                      className="w-full"
                    >
                      {loading === planKey ? "Loading…" : plan.cta}
                    </Button>
                  ) : (
                    <Link to="/signup">
                      <Button variant="outline" className="w-full">{plan.cta}</Button>
                    </Link>
                  )}
                </Card>
              );
            })}
              </div>
            )}
          </div>
        </section>

        {/* Back to subscription toggle */}
        {showLifetime && (
          <section className="px-5 lg:px-10 pb-6 text-center">
            <button
              onClick={() => setShowLifetime(false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted border border-border hover:bg-muted/80 transition text-sm font-medium text-muted-foreground"
            >
              ← Back to monthly/annual plans
            </button>
          </section>
        )}

        {/* What happens after signup */}
        <section className="px-5 lg:px-10 pb-12">
          <Card className="max-w-5xl mx-auto p-6 lg:p-8 bg-muted/40">
            <h2 className="font-display text-2xl text-foreground mb-4">What happens after signup</h2>
            <div className="grid sm:grid-cols-3 gap-5 text-sm">
              {[
                { n: "1", t: "Create your account", d: "Free in seconds — no card required. You land in the product, not a paywall." },
                { n: "2", t: "Learn & explore", d: "Demo counties, masked lead preview, lessons, and county playbooks unlock right away." },
                { n: "3", t: "Upgrade when ready", d: "Move to Starter/Pro to unlock full leads, conversions, outreach, and agreements." },
              ].map((s) => (
                <div key={s.n} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-display flex items-center justify-center shrink-0">{s.n}</div>
                  <div>
                    <div className="font-medium text-foreground">{s.t}</div>
                    <p className="text-muted-foreground mt-0.5">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* Honest comparison */}
        <section className="px-5 lg:px-10 pb-12">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-display text-2xl text-foreground text-center mb-2">How we fit the landscape</h2>
            <p className="text-sm text-muted-foreground text-center mb-6 max-w-2xl mx-auto">
              A factual look at where we sit. Official state unclaimed-property searches are always free — we add the workflow, education, and operations layer on top.
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/60">
                    <th className="text-left p-3 font-medium text-foreground">Capability</th>
                    <th className="text-center p-3 font-medium text-primary">OneClickSurplusFunds</th>
                    <th className="text-center p-3 font-medium text-muted-foreground">Typical alternatives</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((row, i) => (
                    <tr key={i} className={i % 2 ? "bg-muted/20" : ""}>
                      <td className="p-3 text-foreground/90 border-t border-border">{row[0]}</td>
                      <td className="p-3 text-center font-medium text-foreground border-t border-border">{row[1]}</td>
                      <td className="p-3 text-center text-muted-foreground border-t border-border">{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground mt-3 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Comparison is general and for context only. Verify any third-party pricing directly with that provider.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-5 lg:px-10 pb-14">
          <PricingFAQ />
        </section>

        {/* Scarcity block for lifetime plans */}
        {showLifetime && (
          <section className="px-5 lg:px-10 pb-12">
            <Card className="max-w-3xl mx-auto p-8 text-center bg-gradient-to-br from-accent/8 to-primary/8 border-accent/20">
              <h2 className="font-display text-2xl text-foreground mb-4">One-Time Fee. Lifetime Access. Launch Pricing Until July 4 Only.</h2>
              <p className="text-foreground/80 mb-4 leading-relaxed">
                This launch special is designed to reward early adopters: pay once, use One Click Surplus Funds for life – no contracts, no per‑user upsells, no surprise add‑ons.
              </p>
              <p className="text-sm text-muted-foreground">
                As other surplus‑funds platforms charge ongoing monthly fees for separate CRMs, dialers, SMS, e‑signature tools, and lead systems, you get an integrated stack at a one‑time launch price.
              </p>
            </Card>
          </section>
        )}

        {/* CTA */}
        <section className="px-5 lg:px-10 pb-16">
          {!showLifetime ? (
            <Card className="max-w-3xl mx-auto p-8 text-center bg-gradient-to-br from-primary/8 to-accent/8 border-primary/20">
              <h2 className="font-display text-2xl text-foreground mb-2">Not sure where to start?</h2>
              <p className="text-muted-foreground mb-6">Begin free and explore the lessons — upgrade once you're ready to work real cases.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/signup"><Button size="lg">Start Free <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
                <Link to="/contact"><Button size="lg" variant="outline">Book a demo</Button></Link>
              </div>
            </Card>
          ) : (
            <Card className="max-w-3xl mx-auto p-8 text-center bg-gradient-to-br from-accent/8 to-primary/8 border-accent/20">
              <h2 className="font-display text-2xl text-foreground mb-4">Ready to go all-in?</h2>
              <p className="text-muted-foreground mb-6">Lock in your lifetime plan now. After July 4, pricing returns to normal – no exceptions.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button size="lg">Claim Your Plan Now</Button>
                <Link to="/contact"><Button size="lg" variant="outline">Questions? Let's talk</Button></Link>
              </div>
            </Card>
          )}
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
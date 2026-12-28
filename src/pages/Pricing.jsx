import { useState, useEffect } from "react";
import { trackEventOnce, EVENTS } from "@/lib/analytics";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, ShieldCheck } from "lucide-react";
import PublicNav from "@/components/public/PublicNav";
import AppFooter from "@/components/layout/AppFooter";
import PricingFAQ from "@/components/pricing/PricingFAQ";
import BillingToggle from "@/components/pricing/BillingToggle";
import PlanCards from "@/components/pricing/PlanCards";
import PlanChangeNotice from "@/components/pricing/PlanChangeNotice";
import ReferralSignupBanner from "@/components/referrals/ReferralSignupBanner";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { usePlanCheckout } from "@/hooks/usePlanCheckout";
import { BRAND_NAME } from "@/lib/brand";

const COMPARE = [
  ["Official free state search", "Use any time", "Free elsewhere"],
  ["County workflow & claim tracking", "Included", "Not offered"],
  ["Built-in lessons & playbooks", "Included (Pro)", "Usually separate"],
  ["Outreach + agreements in one place", "Included (Pro)", "Varies"],
  ["Accessible starting price", "$49/mo", "Often $99/mo+"],
];

export default function Pricing() {
  const [billing, setBilling] = useState("monthly");
  const { data: user } = useCurrentUser();
  const { startCheckout, loadingKey } = usePlanCheckout({ source: "pricing", user });

  useEffect(() => {
    trackEventOnce("pricing", EVENTS.PRICING_VIEWED, { page: "pricing" });
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden px-5 lg:px-10 pt-14 lg:pt-20 pb-8">
          <div className="absolute inset-0 bg-hero-gradient" />
          <div className="relative max-w-3xl mx-auto text-center">
            <div className="text-[11px] tracking-[0.22em] uppercase text-primary mb-3">Pricing</div>
            <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight mb-4">
              Priced for the work you actually do.
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed mb-7">
              Built to give recovery professionals more workflow depth at an accessible price.
              Start free. Upgrade when you need more leads, research tools, and workflow capacity.
            </p>
            <BillingToggle value={billing} onChange={setBilling} />
          </div>
        </section>

        {/* Plans */}
        <section className="px-5 lg:px-10 pb-12">
          <div className="max-w-7xl mx-auto space-y-6">
            <ReferralSignupBanner />
            <PlanChangeNotice plan={user?.plan} />
            <PlanCards billing={billing} user={user} loadingKey={loadingKey} onChoose={startCheckout} />
          </div>
        </section>

        {/* What happens after signup */}
        <section className="px-5 lg:px-10 pb-12">
          <Card className="max-w-5xl mx-auto p-6 lg:p-8 bg-muted/40">
            <h2 className="font-display text-2xl text-foreground mb-4">What happens after signup</h2>
            <div className="grid sm:grid-cols-3 gap-5 text-sm">
              {[
                { n: "1", t: "Create your account", d: "Free, no card required. You land in the product, not a paywall." },
                { n: "2", t: "Look around", d: "Track up to 2 claims, preview masked leads, and read the county claim guides." },
                { n: "3", t: "Upgrade when ready", d: "Starter adds the full lead database. Pro adds research tools, outreach, agreements, and training." },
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
                    <th className="text-center p-3 font-medium text-primary">{BRAND_NAME}</th>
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

        {/* CTA */}
        <section className="px-5 lg:px-10 pb-16">
            <Card className="max-w-3xl mx-auto p-8 text-center bg-gradient-to-br from-primary/8 to-accent/8 border-primary/20">
              <h2 className="font-display text-2xl text-foreground mb-2">Not sure where to start?</h2>
              <p className="text-muted-foreground mb-6">Begin with a free account and upgrade once you're ready to work real cases.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/register"><Button size="lg">Start Free <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
                <Link to="/contact"><Button size="lg" variant="outline">Book a demo</Button></Link>
              </div>
            </Card>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
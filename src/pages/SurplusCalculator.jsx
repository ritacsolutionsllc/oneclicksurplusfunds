import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, ArrowRight, Info } from 'lucide-react';
import { trackEvent, EVENTS } from '@/lib/analytics';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';

const CLAIMANT_TYPES = [
  { value: 'owner', label: 'Original Property Owner', feeRange: [25, 35] },
  { value: 'heir', label: 'Heir / Estate Representative', feeRange: [30, 40] },
  { value: 'assignee', label: 'Assignee / Third Party', feeRange: [35, 45] },
];

const COMPLEXITY = [
  { value: 'simple', label: 'Simple — owner with clear title', multiplier: 1.0 },
  { value: 'moderate', label: 'Moderate — heir, trust, or lien involved', multiplier: 1.15 },
  { value: 'complex', label: 'Complex — probate, multiple heirs, court required', multiplier: 1.3 },
];

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

export default function SurplusCalculator() {
  const [surplus, setSurplus] = useState('');
  const [claimantType, setClaimantType] = useState('owner');
  const [complexity, setComplexity] = useState('simple');
  const [customFee, setCustomFee] = useState('');
  const [showResult, setShowResult] = useState(false);

  const surplusNum = parseFloat(surplus.replace(/[^0-9.]/g, '')) || 0;
  const typeObj = CLAIMANT_TYPES.find(t => t.value === claimantType);
  const complexObj = COMPLEXITY.find(c => c.value === complexity);

  const feeMin = customFee ? parseFloat(customFee) : typeObj.feeRange[0];
  const feeMax = customFee ? parseFloat(customFee) : typeObj.feeRange[1];

  const costMin = surplusNum * (feeMin / 100);
  const costMax = surplusNum * (feeMax / 100);
  const netMin = surplusNum - costMax;
  const netMax = surplusNum - costMin;

  const filingCostEst = surplusNum > 50000 ? 350 : surplusNum > 20000 ? 200 : 75;
  const notaryCostEst = complexObj.value !== 'simple' ? 50 : 25;
  const totalCostMin = costMin + filingCostEst + notaryCostEst;
  const totalCostMax = costMax + filingCostEst + notaryCostEst;
  const finalNetMin = surplusNum - totalCostMax;
  const finalNetMax = surplusNum - totalCostMin;

  const canCalculate = surplusNum > 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-hero-gradient border-b border-border py-16 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-4 bg-primary/10 px-3 py-1.5 rounded-full">
              <Calculator className="w-3.5 h-3.5" /> Free Tool
            </div>
            <h1 className="font-display text-5xl lg:text-6xl leading-tight">Surplus Funds Net Payout Calculator</h1>
            <p className="text-muted-foreground mt-5 text-lg max-w-2xl mx-auto">
              Estimate how much you'll actually receive after recovery fees, filing costs, and notary expenses. Used by professional claim filers across all 50 states.
            </p>
          </div>
        </section>

        {/* Calculator */}
        <section className="max-w-3xl mx-auto px-6 py-12">
          <Card className="p-8 space-y-6">
            {/* Surplus amount */}
            <div>
              <Label className="text-base font-semibold">Total Surplus / Excess Proceeds</Label>
              <p className="text-sm text-muted-foreground mb-2">The full amount held by the county or court.</p>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span>
                <Input
                  className="pl-7 text-lg font-semibold"
                  placeholder="0"
                  value={surplus}
                  onChange={e => { setSurplus(e.target.value); setShowResult(false); }}
                  onBlur={e => {
                    const v = parseFloat(e.target.value.replace(/[^0-9.]/g, ''));
                    if (v > 0) trackEvent(EVENTS.ROI_CALCULATOR_INPUT_CHANGED, { field: 'surplus_amount', value_bucket: v >= 100000 ? '100k+' : v >= 50000 ? '50k+' : v >= 10000 ? '10k+' : 'under_10k' });
                  }}
                />
              </div>
            </div>

            {/* Claimant type */}
            <div>
              <Label className="text-base font-semibold">Claimant Type</Label>
              <p className="text-sm text-muted-foreground mb-3">Affects typical recovery fee range.</p>
              <div className="grid gap-2">
                {CLAIMANT_TYPES.map(t => (
                  <button
                    key={t.value}
                    onClick={() => { setClaimantType(t.value); setCustomFee(''); setShowResult(false); }}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg border text-left transition-colors ${claimantType === t.value ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/50'}`}
                  >
                    <span className="font-medium text-sm">{t.label}</span>
                    <span className="text-xs text-muted-foreground">{t.feeRange[0]}–{t.feeRange[1]}% typical fee</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Complexity */}
            <div>
              <Label className="text-base font-semibold">Claim Complexity</Label>
              <p className="text-sm text-muted-foreground mb-3">Affects filing and ancillary costs.</p>
              <div className="grid gap-2">
                {COMPLEXITY.map(c => (
                  <button
                    key={c.value}
                    onClick={() => { setComplexity(c.value); setShowResult(false); }}
                    className={`px-4 py-3 rounded-lg border text-left text-sm transition-colors ${complexity === c.value ? 'border-primary bg-primary/5 text-primary font-medium' : 'border-border hover:border-primary/50'}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom fee override */}
            <div>
              <Label className="text-base font-semibold">Custom Recovery Fee % (optional)</Label>
              <p className="text-sm text-muted-foreground mb-2">Override the default range with your actual agreed fee.</p>
              <div className="flex items-center gap-2 max-w-xs">
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  placeholder="e.g. 30"
                  value={customFee}
                  onChange={e => { setCustomFee(e.target.value); setShowResult(false); }}
                />
                <span className="text-muted-foreground">%</span>
              </div>
            </div>

            <Button size="lg" className="w-full" disabled={!canCalculate} onClick={() => {
              setShowResult(true);
              trackEvent(EVENTS.ROI_CALCULATOR_CALCULATED, {
                surplus_bucket: surplusNum >= 100000 ? '100k+' : surplusNum >= 50000 ? '50k+' : surplusNum >= 10000 ? '10k+' : 'under_10k',
                claimant_type: claimantType,
                complexity,
                custom_fee: !!customFee,
              });
            }}>
              <Calculator className="w-4 h-4 mr-2" /> Calculate My Net Payout
            </Button>
          </Card>

          {/* Results */}
          {showResult && canCalculate && (
            <Card className="mt-6 overflow-hidden">
              <div className="bg-gradient-to-r from-primary to-primary/80 p-6 text-white">
                <div className="text-sm tracking-widest uppercase opacity-80 mb-1">Estimated Net Payout</div>
                <div className="font-display text-4xl lg:text-5xl">
                  {fmt(finalNetMin)} – {fmt(finalNetMax)}
                </div>
                <div className="text-sm opacity-80 mt-2">Out of {fmt(surplusNum)} total surplus</div>
              </div>
              <div className="p-6 space-y-4">
                <h3 className="font-semibold text-lg">Breakdown</h3>
                <div className="space-y-2">
                  <Row label="Total Surplus" value={fmt(surplusNum)} bold />
                  <Row label={`Recovery Fee (${customFee || feeMin + '–' + feeMax}%)`} value={`−${fmt(costMin)} to −${fmt(costMax)}`} red />
                  <Row label="Filing / Recording Fees (est.)" value={`−${fmt(filingCostEst)}`} />
                  <Row label="Notary / Misc. Costs (est.)" value={`−${fmt(notaryCostEst)}`} />
                  <div className="border-t border-border pt-2 mt-2">
                    <Row label="Your Estimated Net" value={`${fmt(finalNetMin)} – ${fmt(finalNetMax)}`} bold green />
                  </div>
                </div>

                <div className="mt-4 p-4 bg-muted/40 rounded-lg flex gap-3">
                  <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground">
                    This is an estimate for informational purposes only. Actual fees vary by county, claim type, and agreement terms. Some counties cap recovery fees by statute. Always verify with your recovery agent.
                  </p>
                </div>

                <div className="pt-2">
                  <p className="text-sm font-medium mb-3">Ready to start your claim?</p>
                  <div className="flex flex-wrap gap-3">
                    <Link to="/register">
                      <Button>Start Free — Track Your Claim <ArrowRight className="w-4 h-4 ml-1.5" /></Button>
                    </Link>
                    <Link to="/tools/payoff">
                      <Button variant="outline">Claimant Payoff Calculator</Button>
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </section>

        {/* SEO content */}
        <section className="max-w-3xl mx-auto px-6 pb-16">
          <h2 className="font-display text-3xl mb-6">About Surplus Funds Recovery Fees</h2>
          <div className="prose prose-sm text-muted-foreground space-y-4">
            <p>When a property is sold at a tax sale or mortgage foreclosure for more than the amount owed, the excess funds — called <strong className="text-foreground">surplus funds</strong> or <strong className="text-foreground">excess proceeds</strong> — are held by the county or court for the former owner or their heirs.</p>
            <p>Recovery agents charge a percentage fee (typically 25–45%) to locate claimants, prepare documents, and file on their behalf. This calculator helps you estimate how much you'd actually receive after those fees.</p>
            <p>Some states cap the maximum fee a recovery agent can charge. For example, California limits fees to 50% for tax sale surpluses under §4675 of the Revenue and Taxation Code. Always check your state's statutes before signing an agreement.</p>
          </div>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}

function Row({ label, value, bold, red, green }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className={bold ? 'font-semibold' : 'text-muted-foreground'}>{label}</span>
      <span className={`font-medium ${red ? 'text-destructive' : green ? 'text-success' : ''} ${bold ? 'font-bold' : ''}`}>{value}</span>
    </div>
  );
}
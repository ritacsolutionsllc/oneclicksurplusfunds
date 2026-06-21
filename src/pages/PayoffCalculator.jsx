import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, ArrowRight, Info, HelpCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

const FEE_SCENARIOS = [
  { label: 'Low fee (25%)', pct: 25 },
  { label: 'Standard fee (33%)', pct: 33 },
  { label: 'High fee (40%)', pct: 40 },
];

export default function PayoffCalculator() {
  const [surplus, setSurplus] = useState('');
  const [fee, setFee] = useState('');
  const [showResult, setShowResult] = useState(false);

  const surplusNum = parseFloat(surplus.replace(/[^0-9.]/g, '')) || 0;
  const feeNum = parseFloat(fee) || 0;

  const feeAmount = surplusNum * (feeNum / 100);
  const netPayout = surplusNum - feeAmount;
  const canCalc = surplusNum > 0 && feeNum > 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-hero-gradient border-b border-border py-16 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-4 bg-primary/10 px-3 py-1.5 rounded-full">
              <DollarSign className="w-3.5 h-3.5" /> For Claimants
            </div>
            <h1 className="font-display text-5xl lg:text-6xl leading-tight">How Much of My Surplus Will I Receive?</h1>
            <p className="text-muted-foreground mt-5 text-lg max-w-2xl mx-auto">
              If a recovery agent is helping you claim your surplus funds, use this calculator to see exactly how much you'll take home after their fee.
            </p>
          </div>
        </section>

        <section className="max-w-2xl mx-auto px-6 py-12">
          <Card className="p-8 space-y-6">
            <div>
              <Label className="text-base font-semibold">Total Surplus Amount</Label>
              <p className="text-sm text-muted-foreground mb-2">The total funds held by the county or court in your name.</p>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span>
                <Input
                  className="pl-7 text-lg font-semibold"
                  placeholder="0"
                  value={surplus}
                  onChange={e => { setSurplus(e.target.value); setShowResult(false); }}
                />
              </div>
            </div>

            <div>
              <Label className="text-base font-semibold">Recovery Agent's Fee Percentage</Label>
              <p className="text-sm text-muted-foreground mb-3">This should be in your signed agreement. Common ranges are 25–40%.</p>
              <div className="flex items-center gap-2 max-w-xs mb-3">
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  placeholder="e.g. 33"
                  value={fee}
                  onChange={e => { setFee(e.target.value); setShowResult(false); }}
                />
                <span className="text-muted-foreground font-medium">%</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {FEE_SCENARIOS.map(s => (
                  <button
                    key={s.pct}
                    onClick={() => { setFee(String(s.pct)); setShowResult(false); }}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${fee === String(s.pct) ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/40'}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <Button size="lg" className="w-full" disabled={!canCalc} onClick={() => setShowResult(true)}>
              <DollarSign className="w-4 h-4 mr-2" /> Calculate My Payout
            </Button>
          </Card>

          {showResult && canCalc && (
            <Card className="mt-6 overflow-hidden">
              <div className="bg-gradient-success p-6 text-white">
                <div className="text-sm tracking-widest uppercase opacity-80 mb-1">You Will Receive</div>
                <div className="font-display text-5xl">{fmt(netPayout)}</div>
                <div className="text-sm opacity-80 mt-2">After {feeNum}% agent fee on {fmt(surplusNum)}</div>
              </div>
              <div className="p-6 space-y-3">
                <h3 className="font-semibold">Your Breakdown</h3>
                <div className="space-y-2">
                  <Row label="Total Surplus" value={fmt(surplusNum)} bold />
                  <Row label={`Agent Fee (${feeNum}%)`} value={`−${fmt(feeAmount)}`} red />
                  <div className="border-t border-border pt-2">
                    <Row label="Your Net Payout" value={fmt(netPayout)} bold green />
                  </div>
                </div>

                <div className="mt-4 p-4 bg-muted/40 rounded-lg flex gap-3">
                  <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground">
                    This is an estimate only. Some states cap recovery fees by statute. If you believe your fee is excessive, contact your state's unclaimed property division or a local attorney.
                  </p>
                </div>

                <div className="pt-2 space-y-2">
                  <p className="text-sm font-medium">Learn more about surplus funds:</p>
                  <div className="flex flex-wrap gap-3">
                    <Link to="/glossary">
                      <Button variant="outline" size="sm">
                        <HelpCircle className="w-3.5 h-3.5 mr-1.5" /> Surplus Funds Glossary
                      </Button>
                    </Link>
                    <Link to="/tools/calculator">
                      <Button variant="outline" size="sm">
                        Recovery Agent Calculator
                      </Button>
                    </Link>
                    <Link to="/register">
                      <Button size="sm">
                        Track My Claim <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* FAQ */}
          <div className="mt-12 space-y-6">
            <h2 className="font-display text-3xl">Common Questions</h2>
            {[
              { q: 'Do I have to use a recovery agent?', a: 'No. You can claim your own surplus funds directly from the county or court, usually for free or a small filing fee. Recovery agents are useful if you don\'t know how to navigate the process, but their fees come out of your payout.' },
              { q: 'Are recovery fees regulated?', a: 'Yes, in many states. For example, California limits fees to 50% of the surplus. Some states require written agreements before any fee can be charged. Check with your state\'s unclaimed property office for specific rules.' },
              { q: 'How long does it take to receive funds?', a: 'It varies by county and claim complexity — typically 2 to 12 months from claim submission to disbursement. Simple owner claims in cooperative counties can close in 60–90 days.' },
              { q: 'What is surplus funds or excess proceeds?', a: 'When a property is sold at a tax sale or foreclosure auction for more than the outstanding debt, the difference is surplus funds. Those funds belong to the former owner or their heirs, not the county.' },
            ].map((faq, i) => (
              <div key={i}>
                <h3 className="font-semibold mb-1">{faq.q}</h3>
                <p className="text-sm text-muted-foreground">{faq.a}</p>
              </div>
            ))}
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
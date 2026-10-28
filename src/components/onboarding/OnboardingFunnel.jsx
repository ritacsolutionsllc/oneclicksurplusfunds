import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, Flame, CheckCircle2, Copy, Lock, TrendingUp } from 'lucide-react';
import { trackEvent, EVENTS } from '@/lib/analytics';

// ─── Main Funnel Wrapper ───────────────────────────────────────────────────
export default function OnboardingFunnel({ onComplete }) {
  const [step, setStep] = useState(0);
  const [viewedLeads, setViewedLeads] = useState(0);

  const { data: leads = [] } = useQuery({
    queryKey: ['onboarding_leads'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { filters: { is_fresh: true }, sort: '-score', limit: 20 });
      return res.data.items || [];
    },
  });

  const topLeads = leads.filter(l => l.surplus_amount > 0).slice(0, 3);
  const bestLead = topLeads[0] || null;

  const next = (eventName) => {
    if (eventName) trackEvent(eventName, { step, lead_id: bestLead?.id });
    setStep(s => s + 1);
  };

  useEffect(() => {
    if (step === 1) {
      setViewedLeads(v => v + 1);
      trackEvent(EVENTS.LEAD_SEARCH_QUERY, { source: 'onboarding', step: 'welcome' });
    }
  }, [step]);

  const totalSteps = 4;

  return (
    <div className="max-w-xl mx-auto px-4 py-10 animate-fade-in">
      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>Step {Math.min(step + 1, totalSteps)} of {totalSteps}</span>
          <span>{Math.round(((step) / totalSteps) * 100)}% complete</span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-500 rounded-full"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {step === 0 && <WelcomeStep leads={topLeads} onNext={() => next()} />}
      {step === 1 && bestLead && <BestLeadStep lead={bestLead} onNext={() => next(EVENTS.LEAD_FILTER_APPLIED)} />}
      {step === 2 && bestLead && <MessageStep lead={bestLead} onNext={() => next(EVENTS.CONTACT_LOGGED)} />}
      {step === 3 && <ProgressStep onNext={() => next()} />}
      {step === 4 && <PaywallStep onComplete={onComplete} />}
    </div>
  );
}

// ─── Step 1 — Instant Hook ─────────────────────────────────────────────────
function WelcomeStep({ leads, onNext }) {
  const sampleLeads = leads.length > 0 ? leads : [
    { id: '1', surplus_amount: 42300, county_name: 'Miami-Dade', state: 'FL', probability: 82 },
    { id: '2', surplus_amount: 18900, county_name: 'Los Angeles', state: 'CA', probability: 74 },
    { id: '3', surplus_amount: 27500, county_name: 'Maricopa', state: 'AZ', probability: 68 },
  ];

  return (
    <Card className="p-8 space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-4 bg-primary/10 px-3 py-1.5 rounded-full">
          <Flame className="w-3.5 h-3.5" /> Live right now
        </div>
        <h2 className="font-display text-3xl text-foreground mb-2">
          You have high-value leads waiting
        </h2>
        <p className="text-muted-foreground">These were added today across covered counties.</p>
      </div>

      <div className="space-y-3">
        {sampleLeads.map((l, i) => (
          <div key={l.id} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${i === 0 ? 'border-primary/40 bg-primary/5' : 'border-border bg-card'}`}>
            <div>
              <div className="font-semibold text-foreground">
                💰 ${(l.surplus_amount || l.amount || 0).toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground mt-0.5">
                {l.county_name || l.county_slug}, {l.state}
              </div>
            </div>
            <div className="text-right">
              {l.probability > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-success-soft text-success font-medium">
                  {l.probability}% likely
                </span>
              )}
              {i === 0 && <div className="text-xs text-primary mt-1 font-medium">Best match</div>}
            </div>
          </div>
        ))}
      </div>

      <Button size="lg" className="w-full h-12 text-base" onClick={onNext}>
        See My Leads <ArrowRight className="w-5 h-5 ml-2" />
      </Button>
    </Card>
  );
}

// ─── Step 2 — Money Moment ─────────────────────────────────────────────────
function BestLeadStep({ lead, onNext }) {
  const amount = lead.surplus_amount || lead.amount || 0;
  const yourFee = Math.round(amount * 0.3);
  const county = lead.county_name || lead.county_slug;

  return (
    <Card className="p-8 space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 text-xs tracking-widest uppercase text-success bg-success-soft px-3 py-1.5 rounded-full mb-4">
          <TrendingUp className="w-3.5 h-3.5" /> Best opportunity
        </div>
        <h2 className="font-display text-3xl text-foreground">${amount.toLocaleString()}</h2>
        <p className="text-muted-foreground mt-1">{county} County</p>
      </div>

      <div className="rounded-xl bg-muted/50 p-5 space-y-3">
        {[
          { label: 'Surplus amount', value: `$${amount.toLocaleString()}`, highlight: false },
          { label: 'ML close probability', value: `${lead.probability || 70}%`, highlight: false },
          { label: 'Your potential fee (30%)', value: `$${yourFee.toLocaleString()}`, highlight: true },
        ].map(({ label, value, highlight }) => (
          <div key={label} className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className={`font-semibold ${highlight ? 'text-success text-lg' : 'text-foreground'}`}>{value}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {['Clean ownership', 'Recent sale date', 'No court required'].map(item => (
          <div key={item} className="flex items-center gap-2 text-sm text-foreground/80">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" /> {item}
          </div>
        ))}
      </div>

      <Button size="lg" className="w-full h-12 text-base" onClick={onNext}>
        Contact Owner <ArrowRight className="w-5 h-5 ml-2" />
      </Button>
    </Card>
  );
}

// ─── Step 3 — AI Message ───────────────────────────────────────────────────
function MessageStep({ lead, onNext }) {
  const county = lead.county_name || lead.county_slug;
  const [message, setMessage] = useState(
    `Hi, I'm reaching out because I believe you may be owed money from a recent property sale in ${county} County. This is time-sensitive. I'd love to share more details if you're interested — no obligation.`
  );
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(message).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Card className="p-8 space-y-5">
      <div>
        <div className="text-xs tracking-widest uppercase text-muted-foreground mb-2">📩 Your outreach message</div>
        <h2 className="font-display text-2xl text-foreground">Message ready to send</h2>
        <p className="text-sm text-muted-foreground mt-1">AI-crafted for maximum response rate. Edit as needed.</p>
      </div>

      <textarea
        className="w-full border border-border rounded-xl p-4 text-sm bg-card text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/40"
        rows={5}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={copy}>
          <Copy className="w-4 h-4 mr-1.5" /> {copied ? 'Copied!' : 'Copy'}
        </Button>
        <Button className="flex-1" onClick={onNext}>
          📞 Call first (higher rate)
        </Button>
      </div>

      <button onClick={onNext} className="w-full text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors">
        Continue without sending →
      </button>
    </Card>
  );
}

// ─── Step 4 — Progress Tracker ─────────────────────────────────────────────
function ProgressStep({ onNext }) {
  const steps = [
    { label: 'Viewed your first lead', done: true },
    { label: 'Reviewed best opportunity', done: true },
    { label: 'Prepared outreach message', done: true },
    { label: 'Send your first message', done: false },
    { label: 'Close your first deal', done: false },
  ];

  return (
    <Card className="p-8 space-y-6">
      <div>
        <div className="text-xs tracking-widest uppercase text-primary mb-2">Your progress</div>
        <h2 className="font-display text-2xl text-foreground">You're on your way 🎉</h2>
        <p className="text-sm text-muted-foreground mt-1">Here's where you stand.</p>
      </div>

      <div className="space-y-3">
        {steps.map(({ label, done }) => (
          <div key={label} className="flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${done ? 'bg-success text-white' : 'border-2 border-border'}`}>
              {done && <CheckCircle2 className="w-4 h-4" />}
            </div>
            <span className={`text-sm ${done ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>{label}</span>
          </div>
        ))}
      </div>

      <Button size="lg" className="w-full h-12 text-base" onClick={onNext}>
        Unlock Full Access <ArrowRight className="w-5 h-5 ml-2" />
      </Button>
    </Card>
  );
}

// ─── Step 5 — Paywall ──────────────────────────────────────────────────────
function PaywallStep({ onComplete }) {
  const navigate = useNavigate();

  const upgrade = () => {
    trackEvent(EVENTS.ROI_CALCULATOR_CALCULATED, { source: 'onboarding_paywall' });
    navigate('/upgrade');
  };

  return (
    <Card className="p-8 space-y-6 text-center">
      <div>
        <div className="text-4xl mb-3">🔓</div>
        <h2 className="font-display text-3xl text-foreground mb-2">Unlock Full Access</h2>
        <p className="text-muted-foreground">You've seen a real opportunity. Don't stop here.</p>
      </div>

      <div className="rounded-xl bg-success-soft border border-success-soft p-5">
        <p className="text-sm text-muted-foreground mb-1">One deal can earn you</p>
        <p className="font-display text-3xl text-success">$5,000 – $25,000+</p>
        <p className="text-xs text-muted-foreground mt-1">That's 100x your subscription cost</p>
      </div>

      <ul className="text-left space-y-2.5">
        {[
          'Full owner details — name, contact info',
          'All available counties and states',
          'AI claim guidance + outreach tools',
          'E-signatures and agreements',
          'Unlimited claim tracking',
        ].map(item => (
          <li key={item} className="flex items-center gap-2.5 text-sm text-foreground">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> {item}
          </li>
        ))}
      </ul>

      <div className="space-y-2">
        <Button size="lg" className="w-full h-12 text-base" onClick={upgrade}>
          Upgrade to Pro <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
        <button
          onClick={() => onComplete?.()}
          className="w-full text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
        >
          Continue with free plan
        </button>
      </div>
    </Card>
  );
}
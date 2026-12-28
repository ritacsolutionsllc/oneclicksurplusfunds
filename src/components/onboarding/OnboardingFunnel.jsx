import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CLAIM_PHASES } from '@/lib/claimStages';
import { BRAND_NAME } from '@/lib/brand';
import { getPlan } from '@/lib/planCatalog';
import { formatCurrency } from '@/lib/plan';

const TOTAL_STEPS = 3;

/** A short tour for new accounts: what a lead is, how a claim moves, and what the free plan covers. */
export default function OnboardingFunnel({ onComplete }) {
  const [step, setStep] = useState(0);
  const next = () => setStep((s) => s + 1);

  return (
    <div className="max-w-xl mx-auto px-4 py-10 animate-fade-in">
      <div className="mb-8">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>Step {step + 1} of {TOTAL_STEPS}</span>
          <Link to="/dashboard" className="underline underline-offset-2 hover:text-foreground">Skip the tour</Link>
        </div>
        <div
          role="progressbar"
          aria-label="Tour progress"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
          className="h-1.5 bg-muted rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-primary transition-all duration-500 rounded-full"
            style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      {step === 0 && <LeadsStep onNext={next} />}
      {step === 1 && <PipelineStep onNext={next} />}
      {step === 2 && <StartStep onComplete={onComplete} />}
    </div>
  );
}

function LeadsStep({ onNext }) {
  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['onboarding_leads'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { filters: { is_fresh: true }, sort: '-score', limit: 20 });
      return res.data.items || [];
    },
  });
  const preview = leads.filter((l) => l.surplus_amount > 0).slice(0, 3);

  return (
    <Card className="p-8 space-y-6">
      <div>
        <h2 className="font-display text-3xl text-foreground mb-2">Welcome to {BRAND_NAME}</h2>
        <p className="text-muted-foreground">
          A lead is a surplus amount a county reported after a tax or foreclosure sale. It points to money that may be
          owed to a former owner. You still need to confirm the amount and who is entitled to it.
        </p>
      </div>

      {preview.length > 0 ? (
        <div>
          <div className="text-xs text-muted-foreground mb-2">Recent leads from the database</div>
          <ul className="space-y-2">
            {preview.map((l) => (
              <li key={l.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
                <span className="text-sm text-muted-foreground">{l.county_name || l.county_slug}, {l.state}</span>
                <span className="font-semibold text-foreground">{formatCurrency(l.surplus_amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-5 flex items-start gap-3 text-sm text-muted-foreground">
          <Search className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          {isLoading ? 'Loading recent leads…' : 'New leads appear in Lead Finder as counties publish their lists.'}
        </div>
      )}

      <Button size="lg" className="w-full" onClick={onNext}>
        Next: how a claim moves <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </Card>
  );
}

function PipelineStep({ onNext }) {
  return (
    <Card className="p-8 space-y-6">
      <div>
        <h2 className="font-display text-3xl text-foreground mb-2">Every claim moves through {CLAIM_PHASES.length} phases</h2>
        <p className="text-muted-foreground">
          Your Workspace shows claims by phase. Open a claim to see its detailed status, documents, and deadlines.
        </p>
      </div>
      <ol className="space-y-3">
        {CLAIM_PHASES.map((phase, i) => (
          <li key={phase.id} className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0">{i + 1}</span>
            <span className="text-sm font-medium text-foreground">{phase.title}<span className="block text-xs font-normal text-muted-foreground">{phase.description}</span></span>
          </li>
        ))}
      </ol>
      <Button size="lg" className="w-full" onClick={onNext}>
        Next: get started <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </Card>
  );
}

function StartStep({ onComplete }) {
  return (
    <Card className="p-8 space-y-6">
      <div>
        <h2 className="font-display text-3xl text-foreground mb-2">Your free account is ready</h2>
        <p className="text-muted-foreground">It has no time limit. Here's what it includes.</p>
      </div>
      <ul className="space-y-2.5">
        {getPlan('free').features.map((item) => (
          <li key={item} className="flex items-center gap-2.5 text-sm text-foreground">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" /> {item}
          </li>
        ))}
      </ul>
      <div className="space-y-3">
        <Button size="lg" className="w-full" onClick={() => onComplete?.()}>
          Set up my workspace <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link to="/pricing">Compare paid plans</Link>
        </Button>
      </div>
    </Card>
  );
}

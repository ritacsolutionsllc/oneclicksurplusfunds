import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PLAN_CATALOG, TRIAL_LABEL, planKeyFor, planPrice } from '@/lib/planCatalog';

export default function PlanCards({ billing, user, loadingKey, onChoose }) {
  const currentPlan = user ? user.plan || 'free' : null;
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
      {PLAN_CATALOG.map((plan) => {
        const planKey = planKeyFor(plan, billing);
        return (
          <PlanCard
            key={plan.id}
            plan={plan}
            billing={billing}
            planKey={planKey}
            signedIn={!!user}
            isCurrent={currentPlan === (planKey || 'free')}
            loading={!!planKey && loadingKey === planKey}
            onChoose={onChoose}
          />
        );
      })}
    </div>
  );
}

function PlanCard({ plan, billing, planKey, signedIn, isCurrent, loading, onChoose }) {
  const annual = billing === 'annual';
  return (
    <Card className={cn('p-6 flex flex-col relative', plan.popular && 'border-primary/50 ring-1 ring-primary/20')}>
      {plan.popular && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] tracking-widest uppercase font-semibold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground whitespace-nowrap">
          Most popular
        </div>
      )}
      <h2 className="font-display text-xl text-foreground">{plan.name}</h2>
      <div className="mt-2 flex items-end gap-1">
        <span className="text-4xl font-display text-foreground">{planPrice(plan, billing)}</span>
        {planKey && <span className="text-sm text-muted-foreground mb-1.5">/{annual ? 'yr' : 'mo'}</span>}
      </div>
      <div className="text-xs text-muted-foreground">{billingNote(planKey, annual)}</div>
      {planKey && <div className="text-xs text-success font-medium mt-1">{TRIAL_LABEL}</div>}

      <div className="mt-4 mb-4 text-sm">
        <span className="text-[10px] tracking-widest uppercase text-muted-foreground">Best for</span>
        <p className="text-foreground/90 mt-0.5">{plan.best}</p>
      </div>

      <ul className="space-y-2 flex-1 mb-5">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2 items-start text-sm text-foreground/90">
            <Check className="w-4 h-4 text-success mt-0.5 shrink-0" aria-hidden="true" /> <span>{f}</span>
          </li>
        ))}
      </ul>

      <PlanAction
        plan={plan}
        planKey={planKey}
        signedIn={signedIn}
        isCurrent={isCurrent}
        loading={loading}
        onChoose={onChoose}
      />
    </Card>
  );
}

function billingNote(planKey, annual) {
  if (!planKey) return 'No card required';
  return annual ? 'Billed yearly · save 20%' : 'Billed monthly';
}

function PlanAction({ plan, planKey, signedIn, isCurrent, loading, onChoose }) {
  if (isCurrent) return <Button variant="outline" disabled className="w-full">Your current plan</Button>;
  if (planKey) {
    return (
      <Button
        className="w-full"
        variant={plan.popular ? 'default' : 'outline'}
        disabled={loading}
        onClick={() => onChoose(planKey)}
      >
        {loading ? 'Loading…' : plan.cta}
      </Button>
    );
  }
  if (signedIn) {
    return <Button asChild variant="outline" className="w-full"><Link to="/billing">Manage billing</Link></Button>;
  }
  return <Button asChild variant="outline" className="w-full"><Link to="/register">{plan.cta}</Link></Button>;
}

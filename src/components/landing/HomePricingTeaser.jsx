import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Check, ArrowRight } from 'lucide-react';

const TIERS = [
  { name: 'Free', price: '$0', best: 'Explore & learn', points: ['Demo counties', 'Lessons & playbooks', 'Up to 2 claims'] },
  { name: 'Starter', price: '$49', best: 'First deals, solo', points: ['Full county database', 'Claim tracking', 'Document vault'] },
  { name: 'Pro', price: '$99', best: 'Active recovery business', popular: true, points: ['Unlimited claims', 'OSINT + skip tracing', 'Outreach playbooks'] },
  { name: 'Agency', price: '$249', best: 'Team operations', points: ['Everything in Pro', 'Team seats', 'Bulk enrichment'] },
];

export default function HomePricingTeaser() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24 bg-muted/40">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">Pricing that scales with your throughput</h2>
          <p className="text-muted-foreground text-lg">
            Start free to learn the process. Upgrade as you start converting leads into recoveries.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {TIERS.map((t) => (
            <Card key={t.name} className={`p-6 flex flex-col ${t.popular ? 'border-primary/50 ring-1 ring-primary/20 relative' : ''}`}>
              {t.popular && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] tracking-widest uppercase font-semibold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground whitespace-nowrap">
                  Most popular
                </div>
              )}
              <div className="font-display text-xl text-foreground">{t.name}</div>
              <div className="text-3xl font-display text-foreground mt-2">
                {t.price}<span className="text-base text-muted-foreground font-sans">/mo</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1 mb-4">Best for: {t.best}</div>
              <ul className="space-y-2 flex-1 mb-5">
                {t.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-sm text-foreground/90">
                    <Check className="w-4 h-4 text-success shrink-0" /> {p}
                  </li>
                ))}
              </ul>
              <Link to="/pricing">
                <Button variant={t.popular ? 'default' : 'outline'} className="w-full">View plan</Button>
              </Link>
            </Card>
          ))}
        </div>

        <p className="text-center text-sm text-muted-foreground max-w-2xl mx-auto">
          Built to give recovery professionals more workflow depth at an accessible price. Official state
          unclaimed-property searches remain free through government programs.{' '}
          <Link to="/pricing" className="text-primary font-medium inline-flex items-center gap-1">
            Compare all plans <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </p>
      </div>
    </section>
  );
}
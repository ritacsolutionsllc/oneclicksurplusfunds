import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Check, ArrowRight } from 'lucide-react';
import { PLAN_CATALOG, planPrice } from '@/lib/planCatalog';

export default function HomePricingTeaser() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24 bg-muted/40">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">Start free. Upgrade when you need more.</h2>
          <p className="text-muted-foreground text-lg">
            Paid plans add leads, research tools, and workflow capacity, and start with a 7-day free trial.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 mb-8">
          {PLAN_CATALOG.map((t) => (
            <Card key={t.id} className={`p-6 flex flex-col ${t.popular ? 'border-primary/50 ring-1 ring-primary/20 relative' : ''}`}>
              {t.popular && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] tracking-widest uppercase font-semibold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground whitespace-nowrap">
                  Most popular
                </div>
              )}
              <h3 className="font-display text-xl text-foreground">{t.name}</h3>
              <div className="text-3xl font-display text-foreground mt-2">
                {planPrice(t)}{t.keys && <span className="text-base text-muted-foreground font-sans">/mo</span>}
              </div>
              <div className="text-xs text-muted-foreground mt-1 mb-4">Best for: {t.best}</div>
              <ul className="space-y-2 flex-1 mb-5">
                {t.highlights.map((p) => (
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
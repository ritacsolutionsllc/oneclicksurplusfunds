import React from 'react';
import { Card } from '@/components/ui/card';
import { Check, Minus } from 'lucide-react';

const ROWS = [
  {
    name: 'Public search sites',
    desc: 'Great for free official lookups — but stop there.',
    has: ['Free official search'],
    missing: ['No CRM or pipeline', 'No outreach', 'No claim operations'],
  },
  {
    name: 'Generic CRMs',
    desc: 'Track contacts, but not built for surplus funds.',
    has: ['Contact tracking'],
    missing: ['No county rules', 'No claim packets', 'No surplus workflow'],
  },
  {
    name: 'Coaching & courses',
    desc: 'Teach the theory, but you execute elsewhere.',
    has: ['Education'],
    missing: ['No leads', 'No workspace', 'No agreements'],
  },
];

export default function HomeWhyDifferent() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">Why people switch to OneClick</h2>
          <p className="text-muted-foreground text-lg">
            Other tools give you data. We give you a system that makes you money.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <Card className="p-7">
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-4">Other tools</div>
            <ul className="space-y-3">
              {[
                'Just give you raw data',
                'No workflow or guidance',
                'No outreach tools',
                'Built to sell lists, not close deals',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-muted-foreground">
                  <Minus className="w-4 h-4 text-muted-foreground/40 shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-7 border-primary/40 bg-gradient-to-br from-primary/8 to-accent/8 relative">
            <div className="absolute -top-2.5 left-6 text-[10px] tracking-widest uppercase font-semibold px-2 py-0.5 rounded bg-primary text-primary-foreground">OneClick</div>
            <div className="text-[11px] tracking-widest uppercase text-primary mb-4">Built to make you money</div>
            <ul className="space-y-3">
              {[
                'Real leads + full owner data',
                'Step-by-step claim system',
                'AI guidance + outreach tools',
                'E-signatures, agreements, tracking',
                'Built to actually get you paid',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-foreground font-medium">
                  <Check className="w-4 h-4 text-primary shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}
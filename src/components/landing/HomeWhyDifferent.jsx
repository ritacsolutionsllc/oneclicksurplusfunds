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
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">Why operators choose us</h2>
          <p className="text-muted-foreground text-lg">
            Most tools solve one slice of the job. OneClickSurplusFunds connects discovery, workflow,
            outreach, agreements, learning, and reporting in a single system.
          </p>
        </div>

        <div className="grid lg:grid-cols-4 gap-5">
          {ROWS.map((r) => (
            <Card key={r.name} className="p-6">
              <div className="font-display text-lg text-foreground">{r.name}</div>
              <p className="text-sm text-muted-foreground mt-1 mb-4 leading-relaxed">{r.desc}</p>
              <ul className="space-y-2">
                {r.has.map((h) => (
                  <li key={h} className="flex items-center gap-2 text-sm text-foreground">
                    <Check className="w-4 h-4 text-success shrink-0" /> {h}
                  </li>
                ))}
                {r.missing.map((m) => (
                  <li key={m} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Minus className="w-4 h-4 text-muted-foreground/50 shrink-0" /> {m}
                  </li>
                ))}
              </ul>
            </Card>
          ))}

          <Card className="p-6 border-primary/40 bg-gradient-to-br from-primary/8 to-accent/8 relative">
            <div className="absolute -top-2.5 left-6 text-[10px] tracking-widest uppercase font-semibold px-2 py-0.5 rounded bg-primary text-primary-foreground">
              All-in-one
            </div>
            <div className="font-display text-lg text-foreground">OneClickSurplusFunds</div>
            <p className="text-sm text-muted-foreground mt-1 mb-4 leading-relaxed">Discovery → pipeline → e-signature → disbursement. Every step automated, every county covered.</p>
            <ul className="space-y-2">
              {['Lead discovery', 'Claim workspace', 'Outreach & logging', 'E-signature flow', 'Claimant portal', 'County difficulty map', 'Document generator', 'Automated alerts', 'AI enrichment', 'Learn + playbooks', 'Reporting & ROI'].map((h) => (
                <li key={h} className="flex items-center gap-2 text-sm text-foreground">
                  <Check className="w-4 h-4 text-primary shrink-0" /> {h}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}
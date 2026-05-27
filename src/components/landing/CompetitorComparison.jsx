import React from 'react';
import { Card } from '@/components/ui/card';
import { CheckCircle2, MinusCircle } from 'lucide-react';

const rows = [
  {
    label: 'Surplus-focused CRM',
    us: 'Claims, claimants, documents, deadlines, and recovery stages in one workflow.',
    them: 'Often split across spreadsheets, generic CRMs, or lead-list exports.',
  },
  {
    label: 'Lead-to-claim workflow',
    us: 'Move from lead discovery to claimant verification, packet prep, and claim tracking.',
    them: 'Many tools stop at lists, skip tracing, or basic contact data.',
  },
  {
    label: 'Operator training',
    us: 'Lessons, county playbooks, templates, and in-app guidance built around the recovery process.',
    them: 'Training is usually separate from the day-to-day operating system.',
  },
  {
    label: 'Document readiness',
    us: 'Track missing docs, generated agreements, signatures, packets, and follow-up tasks.',
    them: 'Document management is commonly manual or handled outside the lead platform.',
  },
];

export default function CompetitorComparison() {
  return (
    <section className="py-16 lg:py-24 px-6 lg:px-10 bg-muted/40">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="text-[11px] tracking-[0.24em] uppercase text-primary mb-3">Competitive edge</div>
          <h2 className="font-display text-4xl text-foreground mb-4">More than a lead list.</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Competitors often focus on leads, skip tracing, or generic CRM. SurplusFunds connects the full recovery workflow from research to payout tracking.
          </p>
        </div>

        <Card className="overflow-hidden border-primary/20">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1.25fr_1.25fr] bg-card">
            <div className="p-4 font-semibold text-sm text-muted-foreground border-b md:border-r">Capability</div>
            <div className="p-4 font-semibold text-sm text-primary border-b md:border-r bg-primary/5">SurplusFunds</div>
            <div className="p-4 font-semibold text-sm text-muted-foreground border-b">List-only / generic tools</div>
          </div>
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-1 md:grid-cols-[1fr_1.25fr_1.25fr] border-b last:border-b-0">
              <div className="p-4 font-medium text-foreground md:border-r">{row.label}</div>
              <div className="p-4 text-sm text-foreground md:border-r bg-primary/5 flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
                <span>{row.us}</span>
              </div>
              <div className="p-4 text-sm text-muted-foreground flex gap-2">
                <MinusCircle className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <span>{row.them}</span>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </section>
  );
}
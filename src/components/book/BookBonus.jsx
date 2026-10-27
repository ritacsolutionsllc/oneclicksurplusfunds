import React from 'react';
import { ClipboardCheck, Table2, BookOpen } from 'lucide-react';

const BONUSES = [
  [ClipboardCheck, 'Surplus Funds Research Checklist', 'The 10-point vetting checklist, ready to print.'],
  [Table2, 'Claim Tracking Spreadsheet', 'A lead tracker template for deadlines, liens, and contact status.'],
  [BookOpen, 'Resource Directory', 'State-by-state links to official unclaimed property and county resources.'],
];

export default function BookBonus() {
  return (
    <section className="bg-secondary py-16">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="font-display text-3xl sm:text-4xl text-center text-foreground">Free Bonuses Included</h2>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {BONUSES.map(([Icon, title, text]) => (
            <div key={title} className="rounded-xl bg-card border p-6 text-center shadow-sm">
              <div className="mx-auto w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center mb-3"><Icon className="w-6 h-6 text-primary" /></div>
              <h3 className="font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
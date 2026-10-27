import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const ITEMS = [
  ['How surplus funds are created', 'Tax auctions, foreclosure sales, and the waterfall that decides who gets paid.'],
  ['Where to find surplus funds records', 'Clerks, treasurers, sheriffs, trustees, and public records requests.'],
  ['How to research potential claims', 'A 10-point vetting checklist that protects your time before you contact anyone.'],
  ['Common mistakes beginners make', '20 real gotchas: deadlines, liens, fee caps, and contact-timing rules.'],
  ['How professionals build a surplus funds business', 'Contracts, filing, tools, and a 30-day action plan.'],
  ['Legal and compliance considerations', 'State fee caps, licensing, and the unauthorized-practice-of-law line.'],
];

export default function BookLearn() {
  return (
    <section className="bg-background py-16">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="font-display text-3xl sm:text-4xl text-center text-foreground">What You'll Learn</h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ITEMS.map(([title, text]) => (
            <div key={title} className="rounded-xl border bg-card p-5 shadow-sm">
              <CheckCircle2 className="w-6 h-6 text-accent mb-3" />
              <h3 className="font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
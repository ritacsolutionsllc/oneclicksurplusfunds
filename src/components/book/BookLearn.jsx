import React from 'react';
import { BookOpen, MapPin, ShieldCheck, Send, Trophy } from 'lucide-react';

// The five pillars of the guide — each one a stage of the surplus funds system.
const PILLARS = [
  {
    icon: BookOpen,
    step: 'Pillar 1',
    title: 'How the money is created',
    text: 'Where surplus actually comes from: tax-defaulted sales, mortgage foreclosure sales, and the priority waterfall that decides who is legally entitled to the overage. You learn the vocabulary counties use and why a sale produces a surplus in the first place.',
  },
  {
    icon: MapPin,
    step: 'Pillar 2',
    title: 'Where every list lives',
    text: 'The full map of sources — county treasurers, tax collectors, clerks of court, sheriffs, public trustees, and the public-records requests that surface lists nobody posts online. You leave knowing exactly which office to ask, what to call the fund, and how to verify a county publishes anything at all.',
  },
  {
    icon: ShieldCheck,
    step: 'Pillar 3',
    title: 'Qualifying a claim before you spend a dollar',
    text: 'The 10-point vetting checklist: ownership chain, heirs and estates, junior liens, claim deadlines, fee caps, and the red flags that kill a file. This is the pillar that separates operators who get paid from operators who waste months on unclaimable files.',
  },
  {
    icon: Send,
    step: 'Pillar 4',
    title: 'Reaching owners legally and getting signed',
    text: 'Contact timing rules, scripts that do not scare people off, fee agreements and assignments, e-signature workflows, and the line between recovery work and the unauthorized practice of law. State-specific fee caps and solicitation windows are explained in plain English.',
  },
  {
    icon: Trophy,
    step: 'Pillar 5',
    title: 'Filing, following through, and getting paid',
    text: 'Assembling a county-ready packet, submitting it, curing deficiencies, proving delivery, and tracking disbursement until the check clears. The final chapter turns all of it into a repeatable business with a 30-day action plan you can start the same week.',
  },
];

export default function BookLearn() {
  return (
    <section className="bg-background py-16">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto">
          <div className="text-[11px] tracking-[0.22em] uppercase text-primary mb-3">The five pillars</div>
          <h2 className="font-display text-3xl sm:text-4xl text-foreground">
            A complete guide to a complicated system
          </h2>
          <p className="mt-3 text-muted-foreground">
            Surplus funds touch tax offices, courts, lien priority, and state statutes. The book breaks that whole system into five pillars you can work through in order.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PILLARS.map(({ icon: Icon, step, title, text }) => (
            <div key={title} className="rounded-xl border bg-card p-6 shadow-sm flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground">{step}</span>
              </div>
              <h3 className="font-semibold text-foreground leading-snug">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{text}</p>
            </div>
          ))}

          <div className="rounded-xl border border-accent/40 bg-accent/5 p-6 flex flex-col justify-center">
            <h3 className="font-display text-xl text-foreground">Plus the working tools</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              County research checklist, claim tracking spreadsheet, outreach scripts, and a resource directory of official state and county sources.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
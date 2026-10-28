import React from 'react';
import { FileSearch, FolderCheck, GraduationCap, ShieldCheck } from 'lucide-react';

const ITEMS = [
  { icon: FileSearch, title: 'Public-records workflow', text: 'Organize county lists, claim stages, and packet requirements in one place.' },
  { icon: FolderCheck, title: 'Document tracking', text: 'Keep agreements, IDs, and filings checklisted and ready per claim.' },
  { icon: GraduationCap, title: 'Educational guidance', text: 'County playbooks and lessons explain the process in plain English.' },
  { icon: ShieldCheck, title: 'Search clarity', text: 'Filter and prioritize opportunities by amount, deadline, and difficulty.' },
];

export default function HomeTrustStrip() {
  return (
    <section className="px-5 lg:px-10 py-12 border-y border-border bg-card">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <div className="font-display text-2xl text-foreground">Official county sources · coverage growing</div>
          <p className="text-sm text-muted-foreground mt-1">Every list, deadline, and filing rule — tracked and kept current so you don't have to.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {ITEMS.map((it) => (
            <div key={it.title} className="flex gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <it.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground">{it.title}</div>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{it.text}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-8 max-w-3xl leading-relaxed border-t border-border pt-5">
          <strong className="text-foreground/80">Plain-English note:</strong> Official state unclaimed-property
          searches are free through government programs (e.g. your state treasury and MissingMoney/NAUPA).
          OneClickSurplusFunds is a private research, workflow, and operations platform — not a government website.
          Always verify current county and state rules, deadlines, and filing requirements with official sources.
        </p>
      </div>
    </section>
  );
}
import React from 'react';
import { ShieldCheck, Workflow, Database, Sparkles } from 'lucide-react';

const ITEMS = [
  { icon: Workflow, title: 'Full workflow', text: 'Lead → claimant → docs → signed → paid.' },
  { icon: Database, title: 'County playbooks', text: 'Fee caps, deadlines, and proven steps.' },
  { icon: Sparkles, title: 'AI Claims Agent', text: 'Generate letters, packets, and SOPs.' },
  { icon: ShieldCheck, title: 'Education first', text: 'Compliance-aware, no hype, no pressure.' },
];

export default function ValueStrip() {
  return (
    <section className="border-y border-border bg-card/40">
      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
        {ITEMS.map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <item.icon className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">{item.title}</div>
              <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{item.text}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
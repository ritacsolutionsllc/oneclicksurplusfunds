import React from 'react';
import { Zap, Bot, ShieldCheck } from 'lucide-react';

const PROPS = [
  {
    icon: Zap,
    tone: 'bg-info-soft text-info border-info-soft',
    title: 'Leads that are actually fresh',
    body: 'Tax sale overages, foreclosure excess proceeds, and mortgage surplus — skip-traced, deduped, and updated on a rolling schedule. Search by state, county, or dollar amount.',
  },
  {
    icon: Bot,
    tone: 'bg-new-soft text-status-new border-new-soft',
    title: 'AI that does the boring work',
    body: 'Our research agents pull county records, draft outreach letters, generate claim packets, and flag missing signatures — so you spend your day on calls, not spreadsheets.',
  },
  {
    icon: ShieldCheck,
    tone: 'bg-success-soft text-success border-success-soft',
    title: 'A portal claimants trust',
    body: "Most platforms are agent-only. Ours has a public-facing Claimant Portal that gives homeowners a legitimate way to check if they're owed money — which sends warm inbound leads straight to you.",
  },
];

export default function HomeValueProps() {
  return (
    <section className="px-5 lg:px-10 py-12 lg:py-16">
      <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-6">
        {PROPS.map(({ icon: Icon, tone, title, body }) => (
          <div key={title} className="rounded-2xl border border-border bg-card p-6 hover-lift">
            <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${tone}`}>
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-display text-2xl text-foreground mb-2">{title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
import React from 'react';
import { Card } from '@/components/ui/card';
import { Search, Fingerprint, Briefcase, Send, FileSignature, Map } from 'lucide-react';

const PILLARS = [
  { icon: Search, tone: 'info', title: 'Find opportunities', text: 'Monitor official county surplus lists automatically. Filter by state, value, and filing difficulty.' },
  { icon: Fingerprint, tone: 'new', title: 'Qualify & research', text: 'OSINT tools, skip-tracing, and AI enrichment to verify owners, heirs, and contact paths.' },
  { icon: Briefcase, tone: 'warning', title: 'Work the claim', text: '18-stage guided pipeline with drag-and-drop Kanban, deadline alerts, and auto-task generation.' },
  { icon: Send, tone: 'teal', title: 'Contact claimants', text: 'Stage-aware outreach templates, contact history, automated follow-up reminders, and claimant messaging.' },
  { icon: FileSignature, tone: 'success', title: 'Generate & e-sign', text: 'Auto-fill county-specific documents and capture legally binding e-signatures directly on the claimant portal.' },
  { icon: Map, tone: 'critical', title: 'Learn the county', text: 'Playbooks with rules, deadlines, packet requirements, difficulty ratings, and pro tips — per county.' },
];

const toneMap = {
  info: 'bg-info-soft text-info',
  new: 'bg-new-soft text-status-new',
  warning: 'bg-warning-soft text-warning',
  teal: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success',
  critical: 'bg-critical-soft text-critical',
};

export default function HomePillars() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24 bg-muted/40">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">Everything a recovery operator needs</h2>
          <p className="text-muted-foreground text-lg">Six core pillars, one connected platform — so nothing falls through the cracks.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PILLARS.map((p) => (
            <Card key={p.title} className="p-6 hover-lift">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${toneMap[p.tone]}`}>
                <p.icon className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg text-foreground mb-1.5">{p.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{p.text}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
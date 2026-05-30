import React from 'react';
import { Card } from '@/components/ui/card';
import { Flag, AlertTriangle, ListChecks, Send, FileSignature, FolderCheck, Clock, GraduationCap } from 'lucide-react';

const ITEMS = [
  { icon: Flag, label: 'Stage & priority', tone: 'info' },
  { icon: AlertTriangle, label: 'Next required action', tone: 'warning' },
  { icon: Clock, label: 'Deadline risk', tone: 'critical' },
  { icon: ListChecks, label: 'Task progress', tone: 'new' },
  { icon: Send, label: 'Outreach history', tone: 'info' },
  { icon: FileSignature, label: 'Agreements', tone: 'success' },
  { icon: FolderCheck, label: 'Document readiness', tone: 'teal' },
  { icon: GraduationCap, label: 'Contextual learning', tone: 'new' },
];

const toneMap = {
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  critical: 'bg-critical-soft text-critical',
  new: 'bg-new-soft text-status-new',
  success: 'bg-success-soft text-success',
  teal: 'bg-info-soft text-info',
};

export default function HomeWorkspaceShowcase() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">Every claim becomes a guided cockpit</h2>
          <p className="text-muted-foreground text-lg">
            Open a claim and instantly see where it stands, what's blocking it, and exactly what to do next.
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {ITEMS.map((it) => (
            <Card key={it.label} className="p-5 hover-lift flex flex-col items-start gap-3">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${toneMap[it.tone]}`}>
                <it.icon className="w-5 h-5" />
              </div>
              <div className="text-sm font-medium text-foreground">{it.label}</div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
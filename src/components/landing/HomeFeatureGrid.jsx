import React from 'react';
import { Card } from '@/components/ui/card';
import {
  Search, Briefcase, FileSignature, Map, Send, Fingerprint,
  BarChart3, PenLine, Shield, Mail, Clock, Sparkles, Globe, FileText
} from 'lucide-react';

const FEATURES = [
  {
    icon: Search,
    tone: 'info',
    title: 'Lead Discovery',
    text: '2,000+ county surplus lists monitored automatically. Filter by state, value, and difficulty.',
  },
  {
    icon: Briefcase,
    tone: 'new',
    title: '18-Stage Claim Pipeline',
    text: 'Guided workspace from intake to disbursement. Drag-and-drop Kanban plus deadline risk engine.',
  },
  {
    icon: Map,
    tone: 'teal',
    title: 'County Playbooks',
    text: 'Step-by-step filing guides for every county — rules, deadlines, required docs, and pro tips.',
  },
  {
    icon: Fingerprint,
    tone: 'warning',
    title: 'OSINT & Skip Tracing',
    text: 'Verify owners, locate heirs, and build airtight contact paths using our built-in research tools.',
  },
  {
    icon: FileText,
    tone: 'success',
    title: 'Document Generator',
    text: 'Auto-fill fee agreements, claim letters, and affidavits from claim data. Download print-ready PDFs.',
  },
  {
    icon: PenLine,
    tone: 'critical',
    title: 'E-Signature Flow',
    text: 'Claimants sign documents directly on their secure portal — no printing, scanning, or mailing required.',
  },
  {
    icon: Send,
    tone: 'info',
    title: 'Outreach & Templates',
    text: 'Stage-aware outreach templates with full contact history. Track every letter, call, and email.',
  },
  {
    icon: Shield,
    tone: 'new',
    title: 'Claimant Portal',
    text: 'Tokenized read-only portal lets claimants track their case status without creating an account.',
  },
  {
    icon: BarChart3,
    tone: 'warning',
    title: 'Metrics & ROI Dashboard',
    text: 'Recovery totals, pipeline value, 30-day performance, and county ROI leaderboard.',
  },
  {
    icon: Mail,
    tone: 'teal',
    title: 'Automated Alerts',
    text: 'Stage-change emails, deadline reminders, and signature follow-ups sent automatically.',
  },
  {
    icon: Globe,
    tone: 'success',
    title: 'County Difficulty Map',
    text: 'Visual breakdown of easy, medium, and hard counties — so you prioritize the best opportunities.',
  },
  {
    icon: Sparkles,
    tone: 'critical',
    title: 'AI Enrichment',
    text: 'AI-powered lead scoring, data enrichment, and intelligent next-action recommendations.',
  },
];

const toneMap = {
  info:     { bg: 'bg-info-soft',    text: 'text-info',        bar: 'from-[hsl(var(--status-info))]' },
  new:      { bg: 'bg-new-soft',     text: 'text-status-new',  bar: 'from-[hsl(var(--status-new))]' },
  warning:  { bg: 'bg-warning-soft', text: 'text-warning',     bar: 'from-[hsl(var(--status-warning))]' },
  teal:     { bg: 'bg-info-soft',    text: 'text-info',        bar: 'from-[hsl(var(--status-teal))]' },
  success:  { bg: 'bg-success-soft', text: 'text-success',     bar: 'from-[hsl(var(--status-success))]' },
  critical: { bg: 'bg-critical-soft',text: 'text-critical',    bar: 'from-[hsl(var(--status-critical))]' },
};

export default function HomeFeatureGrid() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24 bg-muted/40">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-primary mb-4 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/15">
            <Sparkles className="w-3.5 h-3.5" /> Full platform overview
          </div>
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">
            Every tool you need, in one place
          </h2>
          <p className="text-muted-foreground text-lg">
            Built specifically for surplus funds recovery operators — not a generic CRM with add-ons.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {FEATURES.map((f) => {
            const t = toneMap[f.tone];
            return (
              <Card key={f.title} className="p-5 hover-lift relative overflow-hidden">
                <div className={`absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r ${t.bar} to-transparent`} />
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${t.bg}`}>
                  <f.icon className={`w-5 h-5 ${t.text}`} />
                </div>
                <h3 className="font-semibold text-sm text-foreground mb-1">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.text}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
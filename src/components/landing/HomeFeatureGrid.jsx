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
    text: 'Official county surplus lists monitored automatically. Filter by state, value, and difficulty.',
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
            <Sparkles className="w-3.5 h-3.5" /> The system
          </div>
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">
            This isn't just a lead list. It's a system to get paid.
          </h2>
          <p className="text-muted-foreground text-lg">
            Most tools stop at data. We help you close the deal.
          </p>
        </div>

        {/* Outcome steps */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-14">
          {[
            { icon: Search, tone: 'info', step: '01', title: 'Find real surplus funds', text: 'Updated regularly from official county sources. Filter by state, value, and deadline.' },
            { icon: Map, tone: 'warning', step: '02', title: 'See exactly what to do next', text: 'AI-powered next-action guidance and county playbooks walk you through every step.' },
            { icon: Send, tone: 'new', step: '03', title: 'Contact owners with proven scripts', text: 'Pre-built outreach templates, contact logging, and e-signature agreements.' },
            { icon: BarChart3, tone: 'success', step: '04', title: 'Track claims from start to payout', text: 'Full pipeline from intake to disbursement. Know exactly where every deal stands.' },
          ].map((f) => {
            const t = toneMap[f.tone];
            return (
              <Card key={f.title} className="p-6 hover-lift relative overflow-hidden">
                <div className={`absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r ${t.bar} to-transparent`} />
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${t.bg}`}>
                    <f.icon className={`w-5 h-5 ${t.text}`} />
                  </div>
                  <span className="text-2xl font-bold text-muted-foreground/20">{f.step}</span>
                </div>
                <h3 className="font-semibold text-sm text-foreground mb-1.5">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.text}</p>
              </Card>
            );
          })}
        </div>

        {/* ROI anchor */}
        <div className="max-w-3xl mx-auto rounded-2xl border border-success-soft bg-success-soft p-8 text-center">
          <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-3">One deal pays for everything</div>
          <h3 className="font-display text-2xl lg:text-3xl text-foreground mb-4">One recovered claim can cover a year of the app.</h3>
          <div className="grid grid-cols-2 gap-6 max-w-sm mx-auto mb-5">
            <div>
              <p className="text-3xl font-bold text-success">$2,000</p>
              <p className="text-sm text-muted-foreground mt-1">20% fee on a $10k claim</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-success">$5,000</p>
              <p className="text-sm text-muted-foreground mt-1">20% fee on a $25k claim</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Illustrative only. Fee limits vary by state; the app checks your agreement against them.</p>
        </div>
      </div>
    </section>
  );
}
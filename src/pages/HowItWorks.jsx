import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import PublicNav from '@/components/public/PublicNav';
import ProductDemo from '@/components/landing/ProductDemo';
import AppFooter from '@/components/layout/AppFooter';
import {
  Search, SlidersHorizontal, Briefcase, FileCheck2, TrendingUp,
  ArrowRight, MapPin, Fingerprint, Send, FileSignature, RefreshCw, CheckCircle2,
} from 'lucide-react';

const STEPS = [
  { icon: Search, title: 'Search or import leads', text: 'Browse county surplus / overage lists inside the platform or upload your own lead files. Everything lands in one organized place.' },
  { icon: SlidersHorizontal, title: 'Filter & prioritize', text: 'Rank opportunities by surplus amount, deadline urgency, county difficulty, and lead score so you always work the best cases first.' },
  { icon: Briefcase, title: 'Convert into a claim workspace', text: 'Promote a promising lead into a guided claim — owner details, county, and amount carry over automatically.' },
  { icon: FileCheck2, title: 'Research, contact, document & submit', text: 'Verify the claimant, run skip-trace/OSINT, send outreach, assemble the packet with a checklist, and record submission details.' },
  { icon: TrendingUp, title: 'Track progress & recoveries', text: 'Follow stages, agreements, and paid claims. See pipeline value and recovered totals roll up on your dashboard.' },
];

const CHECKS = [
  { icon: MapPin, label: 'County rules, deadlines & fee caps' },
  { icon: Fingerprint, label: 'Owner & heir research paths' },
  { icon: Send, label: 'Outreach drafting & logging' },
  { icon: FileSignature, label: 'Fee agreements & e-signatures' },
];

export default function HowItWorks() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden px-5 lg:px-10 py-16 lg:py-24">
          <div className="absolute inset-0 bg-hero-gradient" />
          <div className="relative max-w-3xl mx-auto text-center">
            <div className="text-[11px] tracking-[0.22em] uppercase text-primary mb-4">How it works</div>
            <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight mb-5">
              A repeatable system from lead to recovery.
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              OneClick Surplus Funds turns scattered county lists and follow-ups into one guided workflow —
              so you always know what a claim needs next.
            </p>
          </div>
        </section>

        {/* Steps */}
        <section className="px-5 lg:px-10 py-12 lg:py-16">
          <div className="max-w-4xl mx-auto space-y-5">
            {STEPS.map((s, i) => (
              <Card key={s.title} className="p-6 flex gap-5 hover-lift">
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <s.icon className="w-6 h-6" />
                  </div>
                  <div className="text-xs text-muted-foreground mt-2 font-medium">Step {i + 1}</div>
                </div>
                <div>
                  <h3 className="font-display text-xl text-foreground mb-1.5">{s.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{s.text}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Example screens */}
        <section className="px-5 lg:px-10 py-12 lg:py-16">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-display text-3xl text-foreground text-center mb-8">What the screens look like</h2>
            <ProductDemo />
          </div>
        </section>

        {/* What gets checked */}
        <section className="px-5 lg:px-10 py-12 lg:py-16 bg-muted/40">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-display text-3xl text-foreground text-center mb-3">What the platform helps you handle</h2>
            <p className="text-muted-foreground text-center mb-10 max-w-2xl mx-auto">
              Each claim brings together the research, communication, and paperwork that recovery work requires.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              {CHECKS.map((c) => (
                <div key={c.label} className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card">
                  <div className="w-10 h-10 rounded-lg bg-info-soft text-info flex items-center justify-center shrink-0">
                    <c.icon className="w-5 h-5" />
                  </div>
                  <span className="text-foreground font-medium">{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* After signup */}
        <section className="px-5 lg:px-10 py-12 lg:py-16">
          <div className="max-w-4xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-primary mb-3">
                <RefreshCw className="w-4 h-4" /> What happens after signup
              </div>
              <h2 className="font-display text-3xl text-foreground mb-4 leading-tight">Start free, then grow into the full workflow.</h2>
              <ul className="space-y-3">
                {[
                  'Create your free account. No card required.',
                  'Track up to 2 claims, preview masked leads, and read county claim guides.',
                  'Starter opens the full lead database and 20 active claims.',
                  'Pro adds research tools, outreach, agreements, and training.',
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-foreground">
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" /> <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Card className="p-8 text-center bg-gradient-to-br from-primary/10 to-accent/10 border-primary/20">
              <h3 className="font-display text-2xl text-foreground mb-2">Ready to try it?</h3>
              <p className="text-muted-foreground mb-6">Explore the workflow with a free account.</p>
              <div className="flex flex-col gap-3">
                <Link to="/signup"><Button size="lg" className="w-full">Start Free <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
                <Link to="/pricing"><Button size="lg" variant="outline" className="w-full">See pricing</Button></Link>
              </div>
            </Card>
          </div>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
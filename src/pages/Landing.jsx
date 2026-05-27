import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, CheckCircle2, Map, Search, FileText, Bell, Users, BarChart3, ShieldCheck, ClipboardCheck } from 'lucide-react';
import AppFooter from '@/components/layout/AppFooter';
import CompetitorComparison from '@/components/landing/CompetitorComparison';
import LandingFAQ from '@/components/landing/LandingFAQ';
import ValueStrip from '@/components/landing/ValueStrip';
import { base44 } from '@/api/base44Client';

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border sticky top-0 z-40 bg-background/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-4 flex items-center justify-between">
          <Link to="/" className="block">
            <div className="font-display text-2xl text-foreground">
              SurplusFunds
            </div>
            <div className="text-xs text-muted-foreground">Surplus recovery platform</div>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/learn">
              <Button variant="ghost" size="sm">Learn</Button>
            </Link>
            <Link to="/contact">
              <Button variant="ghost" size="sm">Contact</Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={() => base44.auth.redirectToLogin(window.location.href)}>
              Log in
            </Button>
            <Link to="/signup">
              <Button size="sm">Sign up</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-20 lg:py-32 px-6 lg:px-10">
        <div className="absolute inset-0 bg-hero-gradient" />
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase text-primary mb-6">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-70 animate-ping" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            Surplus Funds Recovery
          </div>
          
          <h1 className="font-display text-5xl lg:text-7xl leading-[1.05] text-foreground mb-6">
            Find, track, and recover surplus-funds cases faster.
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Replace spreadsheets and list-only tools with a repeatable recovery workflow. Manage leads, skip-tracing notes, claimants, documents, reminders, signatures, and compliance — built for surplus-funds operators.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-16">
            <Link to="/signup">
              <Button size="lg" className="h-12 px-6 text-base">
                Explore plans
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outline" className="h-12 px-6 text-base">
                Book a demo
              </Button>
            </Link>
          </div>

          {/* Social proof */}
          <div className="text-sm text-muted-foreground space-y-2">
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                Secure Stripe checkout
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                14-day Pro monthly trial
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                Transparent plan limits
              </div>
            </div>
          </div>
        </div>
      </section>

      <ValueStrip />

      {/* Problem → Solution */}
      <section className="py-16 lg:py-24 px-6 lg:px-10 bg-muted/40">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="font-display text-4xl text-foreground mb-6">The problem with spreadsheets</h2>
              <ul className="space-y-4">
                {[
                  'Counties scattered across tabs with no structure',
                  'No reminders for filing deadlines or follow-ups',
                  'Documents lost or misplaced across folders',
                  'Manual tracking of leads, claimants, and status',
                  'No compliance audit trail or task assignment',
                  'Hard to scale workflows as you grow'
                ].map((item, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="text-critical flex-shrink-0">✕</span>
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Card className="p-8 bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
              <h3 className="font-display text-2xl text-foreground mb-6">SurplusFunds solution</h3>
              <ul className="space-y-4">
                {[
                  'County playbooks with rules, deadlines, and workflows',
                  'Smart reminders for every filing and follow-up step',
                  'Centralized document checklist and status tracking',
                  'Lead-to-claim pipeline with automatic field population',
                  'Full audit trail and role-based permissions',
                  'Templates, automation, and scale-ready architecture'
                ].map((item, idx) => (
                  <li key={idx} className="flex gap-3">
                    <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                    <span className="text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 lg:py-24 px-6 lg:px-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-display text-4xl text-foreground mb-4">How it works</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">A simple workflow from opportunity discovery to recovery tracking.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              { icon: Search, title: 'Find leads', text: 'Identify surplus opportunities and organize them by county.' },
              { icon: ShieldCheck, title: 'Verify claimant', text: 'Research owners, heirs, and contact paths before outreach.' },
              { icon: FileText, title: 'Prepare docs', text: 'Use checklists and templates to assemble claim packets.' },
              { icon: ClipboardCheck, title: 'Track claim', text: 'Monitor stages, deadlines, tasks, and missing items.' },
              { icon: BarChart3, title: 'Recover funds', text: 'Measure pipeline value, paid claims, and next opportunities.' },
            ].map((step, idx) => (
              <Card key={step.title} className="p-5 hover-lift relative">
                <div className="text-xs text-muted-foreground mb-4">Step {idx + 1}</div>
                <step.icon className="w-7 h-7 text-primary mb-4" />
                <h3 className="font-display text-lg text-foreground mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 lg:py-24 px-6 lg:px-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl text-foreground mb-4">Built for your workflow</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Everything a surplus-funds operator needs in one place</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Map, title: 'County Playbooks', description: 'Research rules, deadlines, filing requirements, and proven workflows for each county.' },
              { icon: Search, title: 'Lead Intelligence', description: 'Browse, import, qualify, and enrich surplus opportunities with OSINT and skip-tracing workflows.' },
              { icon: Users, title: 'Claimant Management', description: 'Track contacts, relationships, agreements, and outreach history in one record.' },
              { icon: FileText, title: 'Document Hub', description: 'Checklist, status tracking, and centralized storage for all claim documents.' },
              { icon: Bell, title: 'Smart Reminders', description: 'Automatic alerts for filing deadlines, follow-ups, and next actions.' },
              { icon: BarChart3, title: 'Recovery Metrics', description: 'Dashboard KPIs: active cases, pipeline value, recovered amounts, and conversion rate.' },
            ].map((feature, idx) => (
              <Card key={idx} className="p-6 hover-lift">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4`} style={{ backgroundColor: 'hsl(var(--primary) / 0.12)' }}>
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display text-lg text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Proof section */}
      <section className="py-16 lg:py-24 px-6 lg:px-10 bg-muted/40">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-display text-4xl text-foreground text-center mb-16">Built for serious surplus-funds operators</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { stat: '50+', label: 'county playbooks and research workflows planned for operators' },
              { stat: '5 steps', label: 'from lead discovery to recovery tracking' },
              { stat: '1 system', label: 'for leads, documents, deadlines, tasks, and claims' },
            ].map((item, idx) => (
              <div key={idx} className="text-center">
                <div className="font-display text-5xl text-primary mb-2">{item.stat}</div>
                <p className="text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CompetitorComparison />

      {/* Pricing teaser */}
      <section className="py-16 lg:py-24 px-6 lg:px-10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display text-4xl text-foreground mb-6">Simple, transparent pricing</h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
            Start with demo access, upgrade to Starter for lists and templates, or Pro for the full recovery workflow.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <Card className="p-8 text-left">
              <h3 className="font-display text-2xl text-foreground mb-4">Free</h3>
              <div className="text-3xl font-display text-foreground mb-6">$0<span className="text-lg text-muted-foreground">/month</span></div>
              <ul className="space-y-3 mb-8">
                {['2 active claims', '3 demo counties', 'Basic lessons', 'Document tracking'].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-success" /> {item}
                  </li>
                ))}
              </ul>
              <Link to="/signup">
                <Button variant="outline" className="w-full">Start free</Button>
              </Link>
            </Card>

            <Card className="p-8 text-left border-primary/50 bg-gradient-to-br from-primary/5 to-accent/5">
              <div className="inline-block px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-semibold mb-4">Most popular</div>
              <h3 className="font-display text-2xl text-foreground mb-4">Pro</h3>
              <div className="text-3xl font-display text-foreground mb-6">$49<span className="text-lg text-muted-foreground">/month</span></div>
              <ul className="space-y-3 mb-8">
                {['Unlimited claims', 'Advanced OSINT & enrichment', 'Team collaboration & roles', 'Smart reminders & automation', 'Priority support'].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm text-foreground">
                    <CheckCircle2 className="w-4 h-4 text-success" /> {item}
                  </li>
                ))}
              </ul>
              <Link to="/signup">
                <Button className="w-full">Explore Pro plans</Button>
              </Link>
            </Card>
          </div>

          <p className="text-sm text-muted-foreground">Pro monthly includes a 14-day trial. Annual plans include a 7-day trial. Secure checkout powered by Stripe.</p>
        </div>
      </section>

      <LandingFAQ />

      {/* Final CTA */}
      <section className="py-16 lg:py-24 px-6 lg:px-10 bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display text-4xl text-foreground mb-6">Ready to scale your surplus-funds business?</h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
            Join operators using SurplusFunds to streamline case recovery and reclaim lost revenue.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/signup">
              <Button size="lg" className="h-12 px-8 text-base">
                Explore plans
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outline" className="h-12 px-8 text-base">
                Schedule demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <AppFooter />
    </div>
  );
}
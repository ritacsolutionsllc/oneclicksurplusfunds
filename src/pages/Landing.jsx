import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, CheckCircle2, Map, Search, FileText, Bell, Zap, Users, BarChart3, Lock, Smartphone } from 'lucide-react';
import AppFooter from '@/components/layout/AppFooter';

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
            Replace spreadsheets with a repeatable recovery workflow. Manage counties, leads, claimants, documents, reminders, and compliance — built for surplus-funds operators.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-16">
            <Link to="/signup">
              <Button size="lg" className="h-12 px-6 text-base">
                Start free trial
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
                No credit card required
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                14-day free Pro trial
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                Cancel anytime
              </div>
            </div>
          </div>
        </div>
      </section>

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
              { icon: Search, title: 'Lead Generation', description: 'Browse, import, and qualify surplus opportunities with OSINT enrichment.' },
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
          <h2 className="font-display text-4xl text-foreground text-center mb-16">Why operators choose SurplusFunds</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {[
              { stat: '50+', label: 'counties mapped with rules and deadlines' },
              { stat: '60%', label: 'faster research with playbooks vs. spreadsheets' },
              { stat: '24/7', label: 'reminders keep claims on track' },
            ].map((item, idx) => (
              <div key={idx} className="text-center">
                <div className="font-display text-5xl text-primary mb-2">{item.stat}</div>
                <p className="text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>

          <Card className="p-8 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
            <p className="text-lg text-foreground leading-relaxed">
              "SurplusFunds turned our recovery process from manual data entry and spreadsheets into a structured workflow. We went from managing 2-3 active claims to 10+, without losing track of deadlines or documents."
            </p>
            <p className="text-sm text-muted-foreground mt-4">— Surplus funds operator, California</p>
          </Card>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="py-16 lg:py-24 px-6 lg:px-10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display text-4xl text-foreground mb-6">Simple, transparent pricing</h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
            Start free, upgrade to Pro for unlimited claims and team collaboration.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <Card className="p-8 text-left">
              <h3 className="font-display text-2xl text-foreground mb-4">Free</h3>
              <div className="text-3xl font-display text-foreground mb-6">$0<span className="text-lg text-muted-foreground">/month</span></div>
              <ul className="space-y-3 mb-8">
                {['2 active claims', 'Access to all playbooks', 'Basic OSINT', 'Document tracking'].map((item, idx) => (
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
                <Button className="w-full">Start 14-day trial</Button>
              </Link>
            </Card>
          </div>

          <p className="text-sm text-muted-foreground">No credit card required. Cancel anytime.</p>
        </div>
      </section>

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
                Start free trial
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
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ArrowRight, PlayCircle, Search, Briefcase, GraduationCap, TrendingUp, CheckCircle2, LayoutDashboard } from 'lucide-react';

export default function HomeHero() {
  const { data: user } = useCurrentUser();
  const isAuthed = !!user;
  return (
    <section className="relative overflow-hidden px-5 lg:px-10 pt-16 lg:pt-24 pb-12 lg:pb-20">
      <div className="absolute inset-0 bg-hero-gradient" />
      <div className="relative max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        {/* Copy */}
        <div className="text-center lg:text-left">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-primary mb-5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/15">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-70 animate-ping" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            For surplus funds &amp; tax-sale overage operators
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.04] text-foreground mb-5">
            Recover Surplus Funds{' '}
            <span className="text-primary">10x Faster.</span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 mb-4 leading-relaxed">
            We track every county, so you don't have to. Find excess-proceeds leads, research
            claimants, work each case through a guided workspace, send outreach, generate
            agreements, and track every recovery — with county playbooks teaching you as you go.
          </p>

          <div className="inline-flex items-center gap-2 text-sm font-medium text-foreground/80 mb-7 px-3 py-1.5 rounded-full bg-card border border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            Covers 50 states · 2,000+ counties
          </div>

          <div className="flex flex-wrap justify-center lg:justify-start gap-3 mb-7">
            {isAuthed ? (
              <Link to="/dashboard">
                <Button size="lg" className="h-12 px-6 text-base shadow-sm">
                  <LayoutDashboard className="w-5 h-5 mr-2" /> Go to Dashboard
                </Button>
              </Link>
            ) : (
              <Link to="/signup">
                <Button size="lg" className="h-12 px-6 text-base shadow-sm">
                  Start Free <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            )}
            <Link to="/how-it-works">
              <Button size="lg" variant="outline" className="h-12 px-6 text-base">
                <PlayCircle className="w-5 h-5 mr-2" /> See how it works
              </Button>
            </Link>
          </div>

          <div className="flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {['No credit card to start', 'Free counties + lessons included', 'Cancel anytime'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-success" /> {t}
              </span>
            ))}
          </div>
        </div>

        {/* Product preview */}
        <div className="relative">
          <div className="absolute -inset-4 bg-gradient-to-tr from-primary/10 via-transparent to-accent/10 rounded-3xl blur-2xl" />
          <div className="relative rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
            <div className="flex items-center gap-1.5 px-4 py-3 border-b border-border bg-muted/50">
              <span className="w-3 h-3 rounded-full bg-critical/40" />
              <span className="w-3 h-3 rounded-full bg-warning/40" />
              <span className="w-3 h-3 rounded-full bg-success/40" />
              <span className="ml-3 text-xs text-muted-foreground">oneclicksurplusfunds.com/app</span>
            </div>
            <div className="p-4 space-y-3">
              <PreviewCard icon={Search} tone="info" title="Lead Finder" line="142 new leads · 18 high-value · 6 deadline soon" />
              <PreviewCard icon={Briefcase} tone="new" title="Claim Workspace" line="Inyo, CA — Stage: Outreach · Next: send fee agreement" />
              <div className="grid grid-cols-2 gap-3">
                <PreviewCard icon={GraduationCap} tone="warning" title="Learn" line="County Playbooks · 3 lessons left" compact />
                <PreviewCard icon={TrendingUp} tone="success" title="Recovered" line="$214,500 YTD" compact />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PreviewCard({ icon: Icon, title, line, tone, compact }) {
  const tones = {
    info: 'bg-info-soft text-info border-info-soft',
    new: 'bg-new-soft text-status-new border-new-soft',
    warning: 'bg-warning-soft text-warning border-warning-soft',
    success: 'bg-success-soft text-success border-success-soft',
  };
  return (
    <div className="rounded-xl border border-border bg-background p-3 flex items-start gap-3 hover-lift">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center border shrink-0 ${tones[tone]}`}>
        <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{title}</div>
        <div className={`text-xs text-muted-foreground ${compact ? 'truncate' : ''}`}>{line}</div>
      </div>
    </div>
  );
}
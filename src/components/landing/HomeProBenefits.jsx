import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Zap, Search, FileText, Map, Brain, Users, TrendingUp, Shield, Clock, ArrowRight, Star, DollarSign
} from 'lucide-react';

const BENEFITS = [
  {
    icon: Search,
    color: 'bg-blue-500/10 text-blue-500',
    title: 'OSINT & Skip Tracing',
    desc: 'Instantly surface owner contact info, relatives, and legal history without leaving the platform. Close leads your competition can\'t even find.',
  },
  {
    icon: Brain,
    color: 'bg-purple-500/10 text-purple-500',
    title: 'AI Lead Scoring',
    desc: 'Our AI ranks every lead by recovery probability and effort required — so you work the highest-value cases first and stop wasting time on dead ends.',
  },
  {
    icon: FileText,
    color: 'bg-emerald-500/10 text-emerald-500',
    title: 'Unlimited Claims & Docs',
    desc: 'No caps. Manage 50 or 500 active claims simultaneously with a full document vault, packet generator, and e-signature workflow.',
  },
  {
    icon: Map,
    color: 'bg-amber-500/10 text-amber-500',
    title: 'County Playbooks',
    desc: 'Step-by-step playbooks for every filing workflow — deadlines, required docs, pro tips from real filers. Never guess at a county\'s process again.',
  },
  {
    icon: TrendingUp,
    color: 'bg-rose-500/10 text-rose-500',
    title: 'Outreach & Automation',
    desc: 'Pre-built outreach sequences, agreement templates, and automated signature reminders. Turn cold leads into signed contracts on autopilot.',
  },
  {
    icon: Clock,
    color: 'bg-cyan-500/10 text-cyan-500',
    title: 'Deadline Intelligence',
    desc: 'Automatic deadline tracking synced to each county\'s rules. Get alerted before a claim expires — never miss a filing window again.',
  },
];

const STATS = [
  { value: '10×', label: 'Faster claim filing vs. manual research' },
  { value: '15+', label: 'County claim guides with cited sources' },
  { value: '$0', label: 'Extra cost for e-signatures & doc vault' },
  { value: '10', label: 'States with verified official lead sources' },
];

export default function HomeProBenefits() {
  return (
    <section className="px-5 lg:px-10 py-20 lg:py-28 relative overflow-hidden">
      {/* Background gradient accent */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-purple-500/5 pointer-events-none" />
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

      <div className="max-w-7xl mx-auto relative">

        {/* Header */}
        <div className="text-center mb-14 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-primary mb-4">
            <Star className="w-3.5 h-3.5 fill-current" />
            Pro Membership
          </div>
          <h2 className="font-display text-4xl lg:text-5xl text-foreground leading-[1.05] mb-4">
            Everything serious filers need — in one place
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Pro is built for recovery professionals who are filing actively. At <span className="text-foreground font-semibold">$99/month</span>, a single recovered claim pays for a full year. Here's what you unlock.
          </p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-14">
          {STATS.map((s) => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-5 text-center hover-lift">
              <div className="font-display text-4xl text-primary">{s.value}</div>
              <div className="text-sm text-muted-foreground mt-2 leading-snug">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Benefits grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="group bg-card border border-border rounded-xl p-6 hover-lift transition-all duration-200 hover:border-primary/30"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${b.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{b.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{b.desc}</p>
              </div>
            );
          })}
        </div>

        {/* ROI callout */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-purple-500/10 border border-primary/20 rounded-2xl p-8 lg:p-10 flex flex-col lg:flex-row items-center gap-8">
          <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center">
            <DollarSign className="w-8 h-8 text-primary" />
          </div>
          <div className="flex-1 text-center lg:text-left">
            <h3 className="font-display text-2xl lg:text-3xl text-foreground mb-2">
              One closed claim pays for a full year of Pro
            </h3>
            <p className="text-muted-foreground leading-relaxed max-w-2xl">
              The average surplus recovery is <span className="text-foreground font-semibold">$4,000–$25,000</span>. Even at a 25% fee, that's $1,000–$6,250 per deal. Pro costs $1,188/year. The math is obvious — the only question is how many deals you want to close this month.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link to="/signup">
              <Button size="lg" className="whitespace-nowrap">
                Start Pro Free <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
            <Link to="/pricing">
              <Button size="lg" variant="outline" className="whitespace-nowrap">Compare plans</Button>
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
}
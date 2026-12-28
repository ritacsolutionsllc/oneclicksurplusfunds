import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isStarter } from '@/lib/plan';
import { GraduationCap, Search, Briefcase, ArrowRight, Sparkles } from 'lucide-react';

const STEPS = [
  { icon: GraduationCap, to: '/how-it-works', title: 'Learn the workflow', desc: 'See how a claim moves from research to payment.', tone: 'bg-info-soft text-info' },
  { icon: Search, to: '/leads', title: 'Find your first lead', desc: 'Browse surplus opportunities and filter by value & deadline.', tone: 'bg-new-soft text-status-new' },
  { icon: Briefcase, to: '/workspace', title: 'Open a claim', desc: 'Create a claim and follow its checklist.', tone: 'bg-success-soft text-success' },
];

// Lead Finder needs a paid plan, so Free accounts start from the public county guides instead.
const FREE_LEAD_STEP = { ...STEPS[1], to: '/county-guides', title: 'Pick a county', desc: 'Read a county guide and find its official surplus list.' };

export default function FirstRunGuide() {
  const { data: user } = useCurrentUser();
  const canUseLeads = isStarter(user?.plan) || user?.role === 'admin';
  const steps = canUseLeads ? STEPS : [STEPS[0], FREE_LEAD_STEP, STEPS[2]];

  return (
    <Card className="p-6 lg:p-8 bg-gradient-to-br from-primary/8 to-accent/8 border-primary/20">
      <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-primary mb-2">
        <Sparkles className="w-4 h-4" /> Start here
      </div>
      <h2 className="font-display text-2xl text-foreground mb-1">Set up your first claim</h2>
      <p className="text-muted-foreground mb-6 max-w-2xl">
        You don't have any claims yet. These three steps take you from learning the process to working a case.
      </p>
      <div className="grid sm:grid-cols-3 gap-4">
        {steps.map((s, i) => (
          <Link key={s.title} to={s.to}>
            <Card className="p-5 h-full hover-lift group bg-card">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.tone}`}>
                  <s.icon className="w-5 h-5" />
                </div>
                <span className="text-xs text-muted-foreground">Step {i + 1}</span>
              </div>
              <div className="font-medium text-foreground group-hover:text-primary transition-colors">{s.title}</div>
              <p className="text-sm text-muted-foreground mt-1">{s.desc}</p>
              <div className="text-xs text-primary mt-3 flex items-center gap-1 opacity-70 group-hover:opacity-100 group-hover:gap-2 transition-all">
                Go <ArrowRight className="w-3 h-3" />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </Card>
  );
}
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, PLAN_PRICING, PLAN_LABELS } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Sparkles, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

const FEATURES = [
  { label: 'All free lessons + Surplus Funds 101', free: true, pro: true },
  { label: '3 demo county playbooks', free: true, pro: true },
  { label: '25 leads max, masked owner & amount', free: true, pro: false },
  { label: '2 active claims', free: true, pro: false },
  { label: 'All Pro lessons & advanced strategy', free: false, pro: true },
  { label: '50+ county playbooks with full rules & links', free: false, pro: true },
  { label: 'Full lead feed, exact amounts, all counties', free: false, pro: true },
  { label: 'Unlimited active claims', free: false, pro: true },
  { label: 'Agreements, contact logs, tasks, timeline', free: false, pro: true },
  { label: 'CSV export & saved searches', free: false, pro: true },
  { label: 'Up to 50 alerts', free: false, pro: true },
];

export default function Upgrade() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);
  const [billing, setBilling] = useState('pro_monthly');

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Plans & pricing"
        title="Built for serious operators."
        description="Free to learn the workflow. Pro to actually run claims and recover surplus."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-10">
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to dashboard
        </Link>

        {/* Billing toggle */}
        <div className="flex justify-center">
          <div className="inline-flex bg-muted p-1 rounded-full">
            {['pro_weekly', 'pro_monthly', 'pro_annual'].map((p) => (
              <button
                key={p}
                onClick={() => setBilling(p)}
                className={cn(
                  'px-5 py-2 text-sm rounded-full transition-all',
                  billing === p ? 'bg-card shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {PLAN_PRICING[p].label}
                {PLAN_PRICING[p].savings && <span className="ml-1.5 text-[10px] tracking-widest text-accent-foreground bg-accent/30 px-1.5 py-0.5 rounded">SAVE {PLAN_PRICING[p].savings}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Pricing cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Free */}
          <Card className="p-8 relative">
            <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Free · Explorer</div>
            <div className="font-display text-5xl mt-4">$0</div>
            <p className="text-muted-foreground mt-2">Learn the workflow with sample data.</p>
            <div className="mt-6">
              {user?.plan === 'free' ? (
                <Button variant="outline" disabled className="w-full">Your current plan</Button>
              ) : (
                <Button variant="outline" className="w-full">Free plan</Button>
              )}
            </div>
            <ul className="mt-7 space-y-2.5">
              {FEATURES.filter((f) => f.free).map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-accent-foreground/70 mt-0.5 flex-shrink-0" />
                  <span className="text-foreground/90">{f.label}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* Pro */}
          <Card className="p-8 relative border-primary/30 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground overflow-hidden">
            <div className="absolute top-4 right-4">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] tracking-widest uppercase bg-accent text-accent-foreground font-semibold">
                <Sparkles className="w-3 h-3" /> Recommended
              </span>
            </div>
            <div className="text-[11px] tracking-[0.22em] uppercase text-accent">Pro · {PLAN_PRICING[billing].label}</div>
            <div className="font-display text-5xl mt-4">
              ${PLAN_PRICING[billing].price}
              <span className="text-lg text-primary-foreground/70 font-sans">/{PLAN_PRICING[billing].interval}</span>
            </div>
            <p className="text-primary-foreground/80 mt-2">
              {billing === 'pro_monthly' && '7-day free trial. Cancel anytime.'}
              {billing === 'pro_annual' && 'Save 20% vs monthly. Best for serious operators.'}
              {billing === 'pro_weekly' && 'Short sprint to run your first claims.'}
            </p>
            <div className="mt-6">
              {userIsPro && user.plan === billing ? (
                <Button variant="outline" disabled className="w-full border-primary-foreground/30 text-primary-foreground">Your current plan</Button>
              ) : (
                <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                  {billing === 'pro_monthly' ? 'Start 7-day free trial' : `Choose ${PLAN_PRICING[billing].label}`}
                </Button>
              )}
            </div>
            <ul className="mt-7 space-y-2.5">
              {FEATURES.filter((f) => f.pro).map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <span className="text-primary-foreground/95">{f.label}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 pt-5 border-t border-primary-foreground/15 text-xs text-primary-foreground/70">
              Pay with Stripe or PayPal. Manage or cancel anytime from your account.
            </div>
          </Card>
        </div>

        <div className="text-center text-sm text-muted-foreground max-w-xl mx-auto">
          Need help choosing? Pro Weekly is a sprint, Pro Monthly is consistent operating, Pro Annual is for serious operators who treat this as a business.
        </div>
      </div>
    </div>
  );
}
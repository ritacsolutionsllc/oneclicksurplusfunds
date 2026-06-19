import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, isStarter, PLAN_PRICING } from '@/lib/plan';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import ReferralSignupBanner from '@/components/referrals/ReferralSignupBanner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check, Sparkles, ChevronLeft, Bot, Zap, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import DiscountCodeInput, { validateDiscountCode } from '@/components/checkout/DiscountCodeInput';

const STARTER_FEATURES = [
  'Full surplus funds lists, all counties',
  'Exact amounts & owner details',
  'Claim templates & forms',
  'Up to 5 active claims',
  'CSV export',
];

const PRO_FEATURES = [
  'Everything in Starter',
  'AI Claims Agent — generate templates & communications on demand',
  'All schooling lessons (Basics → Advanced)',
  '50+ county playbooks with full rules',
  'Claim tracking & timeline',
  'E-signatures on fee agreements',
  'Contact logs, tasks, agreements',
  'Unlimited active claims',
  'Up to 50 alerts & saved searches',
];

const BILLING_OPTIONS = [
  { key: 'monthly', label: 'Monthly' },
  { key: 'annual', label: 'Annual', badge: 'SAVE 20%' },
];

export default function Upgrade() {
  const { data: user } = useCurrentUser();
  const [billing, setBilling] = useState('monthly');
  const [checkoutEmail, setCheckoutEmail] = useState(user?.email || '');
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const status = searchParams.get('status');
    if (status === 'success') toast.success('Payment successful! Your plan will activate shortly.');
    if (status === 'cancelled') toast.info('Checkout cancelled.');
  }, [searchParams]);

  const starterKey = `starter_${billing}`;
  const proKey = `pro_${billing}`;

  const startCheckout = async (planKey) => {
    if (window.self !== window.top) {
      alert('Checkout only works from the published app. Please open this app in a new tab.');
      return;
    }
    const priceId = PLAN_PRICING[planKey]?.stripe_price_id;
    if (!priceId) return;
    const emailForCheckout = user?.email || checkoutEmail.trim().toLowerCase();
    if (!emailForCheckout) {
      toast.error('Please enter your email to start checkout.');
      return;
    }
    setLoadingPlan(planKey);
    try {
      const referralCode = localStorage.getItem('oneclick_referral_code');
      const res = await base44.functions.invoke('createCheckoutSession', {
        price_id: priceId,
        user_email: emailForCheckout,
        referral_code: referralCode,
        discount_code: appliedDiscount?.code || null,
        success_url: `${window.location.origin}/upgrade?status=success`,
        cancel_url: `${window.location.origin}/upgrade?status=cancelled`,
      });
      const url = res?.data?.url;
      if (url) window.location.href = url;
      else toast.error('Could not start checkout.');
    } catch (e) {
      toast.error('Checkout failed. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Plans & pricing"
        title="Built for serious operators."
        description="Free to learn the workflow. Starter for the lists. Pro to run a real business."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-10">
        <ReferralSignupBanner />

        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to home
        </Link>

        {!user?.email && (
          <Card className="max-w-xl mx-auto p-5 border-primary/20 bg-primary/5">
            <Label htmlFor="checkout-email">Email for checkout and account access</Label>
            <Input
              id="checkout-email"
              type="email"
              value={checkoutEmail}
              onChange={(e) => setCheckoutEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-2 bg-card"
            />
            <p className="text-xs text-muted-foreground mt-2">
              We'll use this email for your Stripe receipt and plan access. Already a member?{' '}
              <button type="button" onClick={() => base44.auth.redirectToLogin(window.location.href)} className="underline font-medium text-primary">
                Log in instead
              </button>.
            </p>
          </Card>
        )}

        <div className="flex justify-center">
          <div className="inline-flex bg-muted p-1 rounded-full">
            {BILLING_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setBilling(opt.key)}
                className={cn(
                  'px-5 py-2 text-sm rounded-full transition-all',
                  billing === opt.key ? 'bg-card shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {opt.label}
                {opt.badge && <span className="ml-1.5 text-[10px] tracking-widest text-accent-foreground bg-accent/30 px-1.5 py-0.5 rounded">{opt.badge}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Lifetime PRO Early Supporter Banner */}
        {new Date() < new Date('2026-07-05') && (
          <Card className="max-w-6xl mx-auto p-6 border-accent/50 bg-gradient-to-r from-accent/10 to-primary/5 flex flex-col md:flex-row items-start md:items-center gap-5">
            <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <Crown className="w-6 h-6 text-accent-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] tracking-widest uppercase font-semibold text-accent-foreground bg-accent/30 px-2 py-0.5 rounded">Ends July 4th</span>
                <Zap className="w-3.5 h-3.5 text-accent-foreground" />
              </div>
              <div className="font-display text-xl leading-tight">Early Supporter — $99 Lifetime PRO</div>
              <p className="text-sm text-muted-foreground mt-1">One-time payment. No monthly fees. Access everything forever. Lock in your rate before the promotion ends.</p>
            </div>
            <div className="flex-shrink-0">
              <Button
                className="bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
                disabled={loadingPlan === 'lifetime_pro'}
                onClick={() => startCheckout('lifetime_pro')}
              >
                {loadingPlan === 'lifetime_pro' ? 'Loading…' : 'Get Lifetime PRO — $99'}
              </Button>
            </div>
          </Card>
        )}

        {/* Discount code input — shown when a lifetime plan is relevant */}
        <div className="max-w-sm mx-auto w-full">
          <DiscountCodeInput
            onApply={setAppliedDiscount}
            appliedCode={appliedDiscount}
            planKey="lifetime_pro"
          />
          {appliedDiscount && (
            <p className="text-xs text-muted-foreground text-center mt-2">Discount will be applied at checkout.</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {/* Free */}
          <Card className="p-8 relative">
            <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Free · Explorer</div>
            <div className="font-display text-5xl mt-4">$0</div>
            <p className="text-muted-foreground mt-2">Sample data, demo counties.</p>
            <div className="mt-6">
              {user?.plan === 'free' || !user?.plan ? (
                <Button variant="outline" disabled className="w-full">Your current plan</Button>
              ) : (
                <Button variant="outline" disabled className="w-full">Free plan</Button>
              )}
            </div>
            <ul className="mt-7 space-y-2.5">
              {['3 demo counties', '25 leads max (masked)', '2 active claims', 'Basics lessons'].map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <span className="text-foreground/90">{f}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* Starter */}
          <Card className="p-8 relative border-accent/40">
            <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Starter · {PLAN_PRICING[starterKey].label}</div>
            <div className="font-display text-5xl mt-4">
              ${PLAN_PRICING[starterKey].price}
              <span className="text-lg text-muted-foreground font-sans">/{PLAN_PRICING[starterKey].interval}</span>
            </div>
            <p className="text-muted-foreground mt-2">Lists & templates only. No schooling.</p>
            {billing === 'annual' && (
              <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-accent/20 text-accent-foreground">
                <Sparkles className="w-3 h-3" /> 7-day free trial
              </div>
            )}
            <div className="mt-6">
              {user?.plan === starterKey ? (
                <Button variant="outline" disabled className="w-full">Your current plan</Button>
              ) : (
                <Button
                  className="w-full"
                  onClick={() => startCheckout(starterKey)}
                  disabled={loadingPlan === starterKey}
                >
                  {loadingPlan === starterKey ? 'Loading…' : `Choose Starter ${PLAN_PRICING[starterKey].label}`}
                </Button>
              )}
            </div>
            <ul className="mt-7 space-y-2.5">
              {STARTER_FEATURES.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-accent-foreground/70 mt-0.5 flex-shrink-0" />
                  <span className="text-foreground/90">{f}</span>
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
            <div className="text-[11px] tracking-[0.22em] uppercase text-accent">
              Pro · {proKey ? PLAN_PRICING[proKey].label : 'Monthly or Annual'}
            </div>
            {proKey ? (
              <div className="font-display text-5xl mt-4">
                ${PLAN_PRICING[proKey].price}
                <span className="text-lg text-primary-foreground/70 font-sans">/{PLAN_PRICING[proKey].interval}</span>
              </div>
            ) : (
              <div className="font-display text-3xl mt-4">From $49/mo</div>
            )}
            <p className="text-primary-foreground/80 mt-2">
              {!proKey && 'Pro is billed monthly or annually.'}
              {proKey === 'pro_monthly' && 'Full platform. Cancel anytime.'}
              {proKey === 'pro_annual' && 'Save 20% vs monthly. For serious operators.'}
            </p>
            {proKey === 'pro_monthly' && (
              <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-accent text-accent-foreground">
                <Sparkles className="w-3 h-3" /> 14-day free trial
              </div>
            )}
            {proKey === 'pro_annual' && (
              <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-accent text-accent-foreground">
                <Sparkles className="w-3 h-3" /> 7-day free trial
              </div>
            )}
            <div className="mt-6">
              {user?.plan === proKey ? (
                <Button variant="outline" disabled className="w-full border-primary-foreground/30 text-primary-foreground">Your current plan</Button>
              ) : proKey ? (
                <Button
                  className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                  onClick={() => startCheckout(proKey)}
                  disabled={loadingPlan === proKey}
                >
                  {loadingPlan === proKey ? 'Loading…' : `Choose Pro ${PLAN_PRICING[proKey].label}`}
                </Button>
              ) : (
                <Button
                  className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                  onClick={() => setBilling('monthly')}
                >
                  See Pro pricing
                </Button>
              )}
            </div>
            <ul className="mt-7 space-y-2.5">
              {PRO_FEATURES.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <span className="text-primary-foreground/95">{f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 pt-5 border-t border-primary-foreground/15 text-xs text-primary-foreground/70">
              Secure payment via Stripe. Manage or cancel anytime.
            </div>
          </Card>
        </div>

        <Card className="max-w-5xl mx-auto p-6 border-success-soft bg-success-soft">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">Why this is different</div>
          <div className="font-display text-2xl">A recovery operating system, not just a list subscription.</div>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            Many surplus-funds products focus on leads or skip-tracing alone. Starter helps you source and export opportunities; Pro adds the workflow layer operators need after the lead: county playbooks, claimant tracking, documents, e-signatures, task history, alerts, and AI-assisted templates.
          </p>
        </Card>

        {/* AI Claims Agent callout */}
        <Card className="max-w-4xl mx-auto p-6 lg:p-8 border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5 flex items-start gap-5 flex-wrap">
          <div className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
            <Bot className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-[260px]">
            <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest uppercase text-accent-foreground font-semibold px-2 py-0.5 rounded bg-accent/20">
              <Sparkles className="w-2.5 h-2.5" /> New · Pro only
            </div>
            <div className="font-display text-2xl leading-tight mt-2">AI Claims Agent</div>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              Generate custom templates, claimant communications, document requests, county checklists, and SOPs on demand. Built for surplus funds operators — ask for short, standard, or premium variants and drop them straight into your workflow.
            </p>
            <div className="mt-3 text-xs text-muted-foreground italic">
              Example: "Build me a template for requesting missing documents from a claimant in a Florida surplus funds case."
            </div>
          </div>
        </Card>

        <div className="text-center text-sm text-muted-foreground max-w-xl mx-auto">
          Starter gets you the lists and templates. Pro unlocks the full platform — claim tracking, e-signatures, AI Claims Agent, and all schooling content.
        </div>
      </div>
    </div>
  );
}
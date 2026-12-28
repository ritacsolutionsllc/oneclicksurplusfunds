import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bot } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { usePlanCheckout } from '@/hooks/usePlanCheckout';
import PageHeader from '@/components/common/PageHeader';
import ReferralSignupBanner from '@/components/referrals/ReferralSignupBanner';
import BillingToggle from '@/components/pricing/BillingToggle';
import PlanCards from '@/components/pricing/PlanCards';
import PlanChangeNotice from '@/components/pricing/PlanChangeNotice';
import { Card } from '@/components/ui/card';

export default function Upgrade() {
  const { data: user } = useCurrentUser();
  const [billing, setBilling] = useState('monthly');
  const [searchParams] = useSearchParams();
  const { startCheckout, loadingKey } = usePlanCheckout({ source: 'upgrade', user });

  useEffect(() => {
    const status = searchParams.get('status');
    if (status === 'success') toast.success('Payment successful! Your plan will activate shortly.');
    if (status === 'cancelled') toast.info('Checkout cancelled.');
  }, [searchParams]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Plans"
        title="Choose the plan that fits your caseload."
        description="Start free. Upgrade when you need more leads, research tools, and workflow capacity."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-8">
        <ReferralSignupBanner />
        <PlanChangeNotice plan={user?.plan} />

        <div className="flex justify-center">
          <BillingToggle value={billing} onChange={setBilling} />
        </div>

        <PlanCards billing={billing} user={user} loadingKey={loadingKey} onChoose={startCheckout} />

        <Card className="max-w-4xl mx-auto p-6 lg:p-8 border-primary/30 bg-primary/5 flex items-start gap-5 flex-wrap">
          <div className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
            <Bot className="w-6 h-6 text-primary" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-[260px]">
            <div className="text-[10px] tracking-widest uppercase text-primary font-semibold">Included with Pro</div>
            <h2 className="font-display text-2xl leading-tight mt-1">AI Claims Agent</h2>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              Draft custom templates, claimant messages, document requests, county checklists, and SOPs. Review
              every draft before you use it.
            </p>
          </div>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Secure payment via Stripe. Cancel anytime from Billing.{' '}
          <Link to="/pricing" className="text-primary font-medium underline underline-offset-2">See the full comparison and FAQ</Link>
        </p>
      </div>
    </div>
  );
}

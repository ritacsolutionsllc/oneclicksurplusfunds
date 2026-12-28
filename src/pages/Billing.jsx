import { Link } from 'react-router-dom';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { startOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { maxActiveClaims, ACTIVE_CLAIM_STATUSES } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import CurrentPlanCard from '@/components/billing/CurrentPlanCard';
import UsageSummaryCard from '@/components/billing/UsageSummaryCard';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';

export default function Billing() {
  const { data: user } = useCurrentUser();
  const [portalLoading, setPortalLoading] = useState(false);

  const plan = user?.plan || 'free';

  const { data: subscription } = useQuery({
    queryKey: ['mySubscription', user?.email],
    queryFn: async () => {
      const subs = await base44.entities.Subscription.filter({ user_email: user.email });
      return subs?.[0] || null;
    },
    enabled: !!user?.email,
  });

  const { data: usage } = useQuery({
    queryKey: ['billingUsage', user?.email],
    queryFn: async () => {
      const monthStart = startOfMonth(new Date()).toISOString();
      const [claims, enrichments] = await Promise.all([
        base44.entities.Claim.list('-created_date', 1000),
        base44.entities.OsintEnrichment.filter({ created_by: user.email }, '-created_date', 1000),
      ]);
      const activeClaims = claims.filter((c) =>
        ACTIVE_CLAIM_STATUSES.includes(c.status) || (c.claim_stage && c.claim_stage !== 'closed_lost' && c.claim_stage !== 'paid')
      ).length;
      const leadsThisMonth = claims.filter((c) => c.created_date >= monthStart).length;
      const enrichmentsRun = enrichments.filter((e) => e.created_date >= monthStart).length;
      return { activeClaims, leadsThisMonth, enrichmentsRun };
    },
    enabled: !!user?.email,
  });

  const handleManageBilling = async () => {
    const isFramed = window.self !== window.top;
    const tab = isFramed ? window.open('', '_blank') : null;
    if (isFramed && !tab) { toast.error('Allow popups to open the billing portal.'); return; }
    if (tab) tab.opener = null;

    setPortalLoading(true);
    try {
      const res = await base44.functions.invoke('createBillingPortalSession', {});
      const url = res?.data?.url;
      if (!url) throw new Error(res?.data?.error || 'No portal URL returned');
      if (tab) tab.location.replace(url);
      else window.location.href = url;
    } catch (e) {
      tab?.close();
      toast.error('Could not open billing portal.');
    } finally {
      setPortalLoading(false);
    }
  };

  if (user?.team_role && user.team_role !== 'owner') {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-3xl mb-3">Billing is managed by your team owner</h1>
        <p className="text-muted-foreground">Your access comes from {user.team_owner_email || 'the team owner'}'s plan. Ask them to change seats or plans, or leave the team from the Team page.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Account"
        title="Billing & usage"
        description="Review your plan, track your usage, and manage your subscription."
      />

      <div className="max-w-4xl mx-auto px-6 lg:px-10 py-10 space-y-6">
        <CurrentPlanCard
          plan={plan}
          status={subscription?.status}
          onManageBilling={handleManageBilling}
          portalLoading={portalLoading}
        />

        <UsageSummaryCard
          activeClaims={usage?.activeClaims ?? 0}
          claimLimit={maxActiveClaims(plan)}
          leadsThisMonth={usage?.leadsThisMonth ?? 0}
          enrichmentsRun={usage?.enrichmentsRun ?? 0}
        />

        <Card className="p-6 bg-muted/40 border-dashed">
          <div className="text-sm text-muted-foreground">
            Need to change plans? Visit <Link to="/upgrade" className="text-primary font-medium underline">Plans</Link> to
            compare every plan. Payments and invoices are handled securely by Stripe.
          </div>
        </Card>
      </div>
    </div>
  );
}
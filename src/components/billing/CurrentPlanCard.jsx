import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PLAN_LABELS } from '@/lib/plan';
import { CreditCard, ExternalLink, Loader2 } from 'lucide-react';

export default function CurrentPlanCard({ plan, status, onManageBilling, portalLoading }) {
  const label = PLAN_LABELS[plan] || 'Free';
  const isPaid = plan && plan !== 'free';

  return (
    <Card className="p-6 lg:p-8">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mb-2">Current plan</div>
          <div className="flex items-center gap-3">
            <h2 className="font-display text-3xl">{label}</h2>
            <Badge variant={isPaid ? 'default' : 'secondary'} className="capitalize">
              {status || (isPaid ? 'active' : 'free tier')}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {isPaid
              ? 'Manage your subscription, payment method, and invoices in the Stripe billing portal.'
              : 'You are on the free plan. Paid plans add leads, research tools, and more active claims.'}
          </p>
        </div>
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
          <CreditCard className="w-6 h-6 text-primary" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mt-6">
        <Button asChild>
          <Link to="/upgrade">{isPaid ? 'Change plan' : 'Compare plans'}</Link>
        </Button>
        {isPaid && (
          <Button variant="outline" onClick={onManageBilling} disabled={portalLoading}>
            {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
            Manage billing
          </Button>
        )}
      </div>
    </Card>
  );
}
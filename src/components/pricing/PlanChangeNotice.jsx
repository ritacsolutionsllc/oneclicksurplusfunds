import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { PLAN_LABELS, isPaid } from '@/lib/plan';

/** Checkout always opens a new subscription, so tell current subscribers before they pay twice. */
export default function PlanChangeNotice({ plan }) {
  if (!isPaid(plan) || plan.startsWith('lifetime_')) return null;
  return (
    <Card role="note" className="p-5 border-warning-soft bg-warning-soft flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-warning mt-0.5 shrink-0" aria-hidden="true" />
      <div className="text-sm">
        <div className="font-medium text-foreground">You're on {PLAN_LABELS[plan] || plan}.</div>
        <p className="text-muted-foreground mt-1">
          Choosing another plan starts a new subscription and doesn't cancel this one.{' '}
          <Link to="/support" className="text-primary font-medium underline underline-offset-2">Ask support to switch you</Link>
          , or cancel your current plan in{' '}
          <Link to="/billing" className="text-primary font-medium underline underline-offset-2">Billing</Link> so you aren't charged twice.
        </p>
      </div>
    </Card>
  );
}

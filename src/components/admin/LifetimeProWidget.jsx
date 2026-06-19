import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { TrendingUp, Users, DollarSign, Target, Clock } from 'lucide-react';

const LIFETIME_PRO_PRICE = 99;
const GOAL_AMOUNT = 5000; // Revenue goal by July 4th
const DEADLINE = new Date('2026-07-04T23:59:59-07:00');

function daysRemaining() {
  const now = new Date();
  const diff = DEADLINE - now;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function LifetimeProWidget() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['lifetime_pro_users'],
    queryFn: () => base44.entities.User.list('-created_date', 1000),
    refetchInterval: 60_000,
  });

  const lifetimeProUsers = users.filter(u => u.plan === 'lifetime_pro');
  const count = lifetimeProUsers.length;
  const revenue = count * LIFETIME_PRO_PRICE;
  const progress = Math.min(100, Math.round((revenue / GOAL_AMOUNT) * 100));
  const days = daysRemaining();

  // Users who received the email but haven't upgraded yet
  const emailedCount = users.filter(u => u.earlySupporterEmailSentAt && u.earlySupporterEmailStatus === 'sent').length;
  const conversionRate = emailedCount > 0 ? ((count / emailedCount) * 100).toFixed(1) : '—';

  return (
    <Card className="p-6 border-accent/30 bg-gradient-to-br from-accent/5 to-transparent">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Early Supporter Campaign</div>
          <div className="font-display text-xl mt-0.5">$99 Lifetime PRO — July 4th Goal</div>
        </div>
        <div className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full ${days > 7 ? 'bg-primary/15 text-primary' : days > 0 ? 'bg-warning-soft text-warning' : 'bg-muted text-muted-foreground'}`}>
          <Clock className="w-3 h-3" />
          {days > 0 ? `${days} days left` : 'Ended'}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Users className="w-3.5 h-3.5" /> Conversions
          </div>
          <div className="font-display text-3xl">{isLoading ? '…' : count}</div>
          <div className="text-xs text-muted-foreground mt-1">lifetime_pro users</div>
        </div>

        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <DollarSign className="w-3.5 h-3.5" /> Revenue
          </div>
          <div className="font-display text-3xl text-success">{isLoading ? '…' : `$${revenue.toLocaleString()}`}</div>
          <div className="text-xs text-muted-foreground mt-1">@ $99 / user</div>
        </div>

        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Target className="w-3.5 h-3.5" /> Goal Progress
          </div>
          <div className="font-display text-3xl">{progress}%</div>
          <div className="text-xs text-muted-foreground mt-1">of ${GOAL_AMOUNT.toLocaleString()} goal</div>
        </div>

        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <TrendingUp className="w-3.5 h-3.5" /> Conv. Rate
          </div>
          <div className="font-display text-3xl">{isLoading ? '…' : `${conversionRate}%`}</div>
          <div className="text-xs text-muted-foreground mt-1">of {emailedCount} emailed</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>${revenue.toLocaleString()} raised</span>
          <span>Goal: ${GOAL_AMOUNT.toLocaleString()}</span>
        </div>
        <div className="h-2.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        {progress >= 100 && (
          <div className="text-xs text-success font-medium text-center">🎉 Goal reached!</div>
        )}
      </div>

      {/* Recent converters */}
      {lifetimeProUsers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="text-xs text-muted-foreground mb-2">Recent converters</div>
          <div className="space-y-1">
            {lifetimeProUsers.slice(0, 5).map(u => (
              <div key={u.id} className="flex justify-between text-xs">
                <span className="text-foreground">{u.full_name || u.email}</span>
                <span className="text-muted-foreground">{u.email}</span>
              </div>
            ))}
            {lifetimeProUsers.length > 5 && (
              <div className="text-xs text-muted-foreground">+{lifetimeProUsers.length - 5} more</div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
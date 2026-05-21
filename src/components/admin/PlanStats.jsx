import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Users, Sparkles, Crown, Clock } from 'lucide-react';

function StatCard({ icon: Icon, label, value, sublabel, accent }) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">{label}</div>
        <Icon className={`w-4 h-4 ${accent || 'text-muted-foreground'}`} />
      </div>
      <div className="font-display text-4xl mt-3">{value ?? '—'}</div>
      {sublabel && <div className="text-xs text-muted-foreground mt-1">{sublabel}</div>}
    </Card>
  );
}

export default function PlanStats() {
  const { data, isLoading } = useQuery({
    queryKey: ['plan_stats'],
    queryFn: async () => {
      const res = await base44.functions.invoke('getPlanStats', {});
      return res.data;
    },
    refetchInterval: 60_000,
  });

  const s = data || {};

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <StatCard
        icon={Users}
        label="Total users"
        value={isLoading ? '…' : s.total}
        sublabel={`${s.free || 0} on free`}
      />
      <StatCard
        icon={Sparkles}
        label="Starter"
        value={isLoading ? '…' : s.starter_total}
        sublabel={`W ${s.starter_weekly || 0} · M ${s.starter_monthly || 0} · Y ${s.starter_annual || 0}`}
        accent="text-accent-foreground"
      />
      <StatCard
        icon={Crown}
        label="Pro"
        value={isLoading ? '…' : s.pro_total}
        sublabel={`M ${s.pro_monthly || 0} · Y ${s.pro_annual || 0}`}
        accent="text-accent"
      />
      <StatCard
        icon={Clock}
        label="Active trials"
        value={isLoading ? '…' : s.active_trials}
        sublabel="Trialing on Stripe"
        accent="text-primary"
      />
    </div>
  );
}
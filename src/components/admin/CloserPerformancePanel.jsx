import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { TrendingUp, Phone, MessageSquare, DollarSign, Award } from 'lucide-react';

export default function CloserPerformancePanel() {
  // Aggregate contact logs by assigned_to user to derive closer metrics
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['contact_logs_all'],
    queryFn: () => base44.entities.ContactLog.list('-created_date', 500),
  });

  const { data: claims = [] } = useQuery({
    queryKey: ['claims_paid'],
    queryFn: () => base44.entities.Claim.filter({ status: 'paid' }, '-updated_date', 200),
  });

  // Roll up metrics per closer (email)
  const metrics = React.useMemo(() => {
    const map = {};

    logs.forEach(log => {
      const key = log.assigned_to || log.created_by_id || 'unassigned';
      if (!map[key]) map[key] = { closer: key, calls: 0, contacts: 0, deals: 0, revenue: 0 };
      map[key].calls += 1;
      if (log.outcome === 'connected' || log.outcome === 'left_voicemail') map[key].contacts += 1;
    });

    claims.forEach(claim => {
      const key = claim.assigned_to || claim.user_id || 'unassigned';
      if (!map[key]) map[key] = { closer: key, calls: 0, contacts: 0, deals: 0, revenue: 0 };
      map[key].deals += 1;
      map[key].revenue += claim.amount_received || claim.amount || 0;
    });

    return Object.values(map)
      .filter(m => m.closer !== 'unassigned')
      .sort((a, b) => b.revenue - a.revenue);
  }, [logs, claims]);

  if (isLoading) return <div className="text-muted-foreground p-6">Loading closer data…</div>;

  if (metrics.length === 0) {
    return (
      <Card className="p-10 text-center">
        <Award className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
        <div className="font-display text-xl mb-1">No closer data yet</div>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          Assign leads and log contact attempts to start tracking closer performance.
        </p>
      </Card>
    );
  }

  const topRevenue = metrics[0]?.revenue || 1;

  return (
    <div className="space-y-6">
      {/* Summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total closers', value: metrics.length, icon: Award, color: 'text-primary' },
          { label: 'Total calls logged', value: metrics.reduce((s, m) => s + m.calls, 0).toLocaleString(), icon: Phone, color: 'text-info' },
          { label: 'Deals closed', value: metrics.reduce((s, m) => s + m.deals, 0), icon: TrendingUp, color: 'text-success' },
          { label: 'Revenue generated', value: '$' + metrics.reduce((s, m) => s + m.revenue, 0).toLocaleString(), icon: DollarSign, color: 'text-success' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center gap-2 mb-1">
              <Icon className={`w-4 h-4 ${color}`} />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <div className="font-display text-2xl">{value}</div>
          </Card>
        ))}
      </div>

      {/* Leaderboard */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-border bg-muted/30">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Award className="w-4 h-4 text-primary" /> Closer Leaderboard
          </h3>
        </div>
        <div className="divide-y divide-border">
          {metrics.map((m, i) => (
            <div key={m.closer} className="px-5 py-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-accent text-accent-foreground' : i === 1 ? 'bg-muted text-foreground' : 'bg-muted/50 text-muted-foreground'}`}>
                    {i + 1}
                  </span>
                  <div>
                    <div className="font-medium text-sm">{m.closer}</div>
                    <div className="text-xs text-muted-foreground">
                      {m.calls} calls · {m.contacts} contacts · {m.deals} deals
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-success">${m.revenue.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">{m.deals} closed</div>
                </div>
              </div>
              {/* Revenue bar */}
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${(m.revenue / topRevenue) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Daily expectations guide */}
      <Card className="p-5 bg-muted/30 border-dashed">
        <div className="text-xs tracking-widest uppercase text-muted-foreground mb-3">Daily targets per closer</div>
        <div className="grid grid-cols-3 gap-4 text-center">
          {[
            { label: 'Calls/day', value: '50–100' },
            { label: 'Conversations', value: '10–20' },
            { label: 'Deals/week', value: '1–3' },
          ].map(({ label, value }) => (
            <div key={label}>
              <div className="font-display text-xl text-foreground">{value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
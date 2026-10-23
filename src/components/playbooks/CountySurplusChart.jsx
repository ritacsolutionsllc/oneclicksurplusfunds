import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { formatCurrency } from '@/lib/plan';
import { BarChart3, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';

// Aggregates total surplus funds available per county from the user's leads,
// so operators can prioritize which counties to research first.
export default function CountySurplusChart({ counties = [] }) {
  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['surplus_leads_for_playbooks'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-surplus_amount', limit: 200 });
      return res.data.items || [];
    },
  });

  const data = useMemo(() => {
    const nameBySlug = {};
    counties.forEach((c) => { if (c.slug) nameBySlug[c.slug] = `${c.name}, ${c.state}`; });

    const totals = {};
    for (const lead of leads) {
      const key = lead.county_slug || 'unknown';
      if (!totals[key]) totals[key] = { county: nameBySlug[key] || key, total: 0, count: 0 };
      totals[key].total += lead.surplus_amount || 0;
      totals[key].count += 1;
    }

    return Object.values(totals)
      .filter((d) => d.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [leads, counties]);

  const grandTotal = useMemo(() => data.reduce((s, d) => s + d.total, 0), [data]);

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="text-muted-foreground text-sm">Loading surplus totals…</div>
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card className="p-8 text-center">
        <BarChart3 className="w-7 h-7 mx-auto text-muted-foreground/50" />
        <h3 className="font-display text-xl mt-3">No surplus data yet</h3>
        <p className="text-muted-foreground text-sm mt-2 max-w-md mx-auto">
          Import or add surplus leads and this chart will rank counties by the total funds available — so you know where to focus first.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
        <div>
          <h3 className="font-display text-xl flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" /> Surplus by county
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Total funds available across your leads — top counties to prioritize.
          </p>
        </div>
        <div className="text-right">
          <div className="text-[11px] tracking-widest uppercase text-muted-foreground flex items-center gap-1 justify-end">
            <TrendingUp className="w-3.5 h-3.5 text-success" /> Total shown
          </div>
          <div className="font-display text-2xl mt-0.5">{formatCurrency(grandTotal)}</div>
        </div>
      </div>

      <div style={{ width: '100%', height: Math.max(220, data.length * 38) }}>
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
            <XAxis
              type="number"
              tickFormatter={(v) => formatCurrency(v)}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="county"
              width={140}
              tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'hsl(var(--muted) / 0.4)' }}
              contentStyle={{
                background: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(value, _name, item) => [
                `${formatCurrency(value)} · ${item?.payload?.count || 0} leads`,
                'Surplus',
              ]}
            />
            <Bar dataKey="total" radius={[0, 6, 6, 0]}>
              {data.map((_, i) => (
                <Cell key={i} fill={`hsl(var(--chart-${(i % 5) + 1}))`} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
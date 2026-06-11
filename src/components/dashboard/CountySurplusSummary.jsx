import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { formatCurrency, ACTIVE_CLAIM_STATUSES } from '@/lib/plan';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

// Total surplus funds grouped by county — helps prioritize research regions.
export default function CountySurplusSummary({ claims }) {
  const data = useMemo(() => {
    const byCounty = {};
    for (const c of claims) {
      if (!c.county_name || !c.amount) continue;
      const key = [c.county_name, c.state].filter(Boolean).join(', ');
      if (!byCounty[key]) byCounty[key] = { county: key, total: 0, count: 0, active: 0 };
      byCounty[key].total += c.amount;
      byCounty[key].count += 1;
      if (ACTIVE_CLAIM_STATUSES.includes(c.status)) byCounty[key].active += 1;
    }
    return Object.values(byCounty)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [claims]);

  if (data.length === 0) return null;

  return (
    <div>
      <div className="flex items-end justify-between mb-5">
        <h2 className="font-display text-2xl">Surplus by county</h2>
        <span className="text-sm text-muted-foreground">Top {data.length} counties by total claim value</span>
      </div>
      <Card className="p-5">
        <div style={{ height: Math.max(220, data.length * 44) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 5, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="county"
                width={150}
                tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => [formatCurrency(value), 'Total surplus']}
                labelFormatter={(label) => {
                  const row = data.find((d) => d.county === label);
                  return row ? `${label} · ${row.count} claim${row.count === 1 ? '' : 's'} (${row.active} active)` : label;
                }}
                contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }}
                cursor={{ fill: 'hsl(var(--muted) / 0.4)' }}
              />
              <Bar dataKey="total" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
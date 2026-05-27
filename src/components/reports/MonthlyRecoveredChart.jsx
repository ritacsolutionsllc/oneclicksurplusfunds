import React from 'react';
import { Card } from '@/components/ui/card';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { formatCurrency } from '@/lib/plan';
import { TrendingUp } from 'lucide-react';

export default function MonthlyRecoveredChart({ data }) {
  const hasAny = data.some((d) => d.recovered > 0);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display text-xl flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Monthly recovered funds
          </h2>
          <p className="text-sm text-muted-foreground">Total paid amounts by month — last 12 months.</p>
        </div>
      </div>

      {!hasAny ? (
        <div className="py-14 text-center text-sm text-muted-foreground">
          No paid claims yet. Once claims are marked paid, your monthly recovery will show here.
        </div>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`}
              />
              <Tooltip
                cursor={{ fill: 'hsl(var(--muted))' }}
                contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                formatter={(value, name, props) => [formatCurrency(value), `Recovered (${props.payload.count} claim${props.payload.count === 1 ? '' : 's'})`]}
                labelFormatter={(l) => l}
              />
              <Bar dataKey="recovered" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
import React, { useMemo, useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import { subWeeks, startOfWeek, format, isWithinInterval, endOfWeek } from 'date-fns';
import { base44 } from '@/api/base44Client';

export default function LeadConversionChart({ leads: initialLeads = [], claims: initialClaims = [] }) {
  const [leads, setLeads] = useState(initialLeads);
  const [claims, setClaims] = useState(initialClaims);

  // Sync when props update
  useEffect(() => { setLeads(initialLeads); }, [initialLeads]);
  useEffect(() => { setClaims(initialClaims); }, [initialClaims]);

  // Subscribe to real-time lead + claim updates so chart refreshes automatically
  useEffect(() => {
    const unsubLeads = base44.entities.SurplusLead.subscribe((event) => {
      if (event.type === 'create') setLeads((prev) => [...prev, event.data]);
      if (event.type === 'update') setLeads((prev) => prev.map((l) => l.id === event.data?.id ? { ...l, ...event.data } : l));
    });
    const unsubClaims = base44.entities.Claim.subscribe((event) => {
      if (event.type === 'create') setClaims((prev) => [...prev, event.data]);
      if (event.type === 'update') setClaims((prev) => prev.map((c) => c.id === event.data?.id ? { ...c, ...event.data } : c));
    });
    return () => { unsubLeads(); unsubClaims(); };
  }, []);
  const data = useMemo(() => {
    const weeks = 8;
    return Array.from({ length: weeks }, (_, i) => {
      const weekStart = startOfWeek(subWeeks(new Date(), weeks - 1 - i));
      const weekEnd = endOfWeek(weekStart);
      const interval = { start: weekStart, end: weekEnd };

      const researched = leads.filter((l) => {
        const d = new Date(l.created_date || l.scraped_at);
        return isWithinInterval(d, interval) && (l.status === 'in_research' || l.status === 'contacted' || l.status === 'claimed' || l.status === 'paid');
      }).length;

      const converted = claims.filter((c) => {
        const d = new Date(c.created_date);
        return isWithinInterval(d, interval);
      }).length;

      return {
        week: format(weekStart, 'MMM d'),
        Researched: researched,
        'Converted to Claim': converted,
      };
    });
  }, [leads, claims]);

  const totalResearched = leads.filter((l) => ['in_research', 'contacted', 'claimed', 'paid'].includes(l.status)).length;
  const totalConverted = claims.length;
  const rate = totalResearched > 0 ? Math.round((totalConverted / totalResearched) * 100) : 0;

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md flex items-center justify-center bg-info-soft text-info">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
            <h3 className="font-display text-xl">Lead Conversion Rate</h3>
          </div>
          <p className="text-sm text-muted-foreground mt-1">Leads researched vs. converted to active claims over 8 weeks</p>
        </div>
        <div className="text-right">
          <div className="font-display text-3xl text-primary">{rate}%</div>
          <div className="text-xs text-muted-foreground">{totalConverted} of {totalResearched} researched leads converted</div>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <defs>
            <linearGradient id="colorResearched" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(222, 85%, 55%)" stopOpacity={0.25} />
              <stop offset="95%" stopColor="hsl(222, 85%, 55%)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorConverted" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(152, 65%, 42%)" stopOpacity={0.25} />
              <stop offset="95%" stopColor="hsl(152, 65%, 42%)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }}
            labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600, marginBottom: 4 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area type="monotone" dataKey="Researched" stroke="hsl(222, 85%, 55%)" strokeWidth={2} fill="url(#colorResearched)" />
          <Area type="monotone" dataKey="Converted to Claim" stroke="hsl(152, 65%, 42%)" strokeWidth={2} fill="url(#colorConverted)" />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}
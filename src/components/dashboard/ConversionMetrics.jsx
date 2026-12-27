import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Sparkles, Briefcase, Send, DollarSign, ArrowRight } from 'lucide-react';
import { computeConversionMetrics } from '@/lib/dashboardQueues';

const STEPS = [
  { key: 'leadsConverted',  label: 'Leads converted', icon: Sparkles,   tone: 'text-status-new bg-new-soft' },
  { key: 'claimsOpened',    label: 'Claims opened',   icon: Briefcase,  tone: 'text-info bg-info-soft' },
  { key: 'claimsSubmitted', label: 'Submitted',       icon: Send,       tone: 'text-warning bg-warning-soft' },
  { key: 'claimsPaid',      label: 'Paid',            icon: DollarSign, tone: 'text-success bg-success-soft' },
];

export default function ConversionMetrics({ claims = [] }) {
  const { data: leads = [] } = useQuery({
    queryKey: ['conversion_leads'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-created_date', limit: 200 });
      return res.data.items || [];
    },
    staleTime: 60 * 1000,
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['conversion_activities'],
    queryFn: () => base44.entities.Activity.list('-created_date', 200),
  });

  const metrics = useMemo(() => computeConversionMetrics({ leads, claims, activities }), [leads, claims, activities]);

  return (
    <Card className="p-5">
      <div className="flex items-end justify-between mb-4 flex-wrap gap-2">
        <div>
          <h2 className="font-display text-xl">This week</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Pipeline conversion since Monday.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const value = metrics[s.key];
          return (
            <div key={s.key} className="relative">
              <div className="border border-border rounded-lg p-4 bg-card">
                <div className={`w-8 h-8 rounded-md flex items-center justify-center ${s.tone} mb-2`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{s.label}</div>
                <div className="font-display text-2xl mt-1">{value}</div>
              </div>
              {i < STEPS.length - 1 && (
                <ArrowRight className="hidden md:block w-4 h-4 text-muted-foreground absolute -right-3 top-1/2 -translate-y-1/2 z-10" />
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
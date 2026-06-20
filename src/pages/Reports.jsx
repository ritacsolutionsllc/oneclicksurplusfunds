import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import PageHeader from '@/components/common/PageHeader';
import MonthlyRecoveredChart from '@/components/reports/MonthlyRecoveredChart';
import CountySuccessTable from '@/components/reports/CountySuccessTable';
import CountyROILeaderboard from '@/components/reports/CountyROILeaderboard';
import TraceCreditsCard from '@/components/credits/TraceCreditsCard';
import { buildMonthlyRecovered, buildCountyStats, totalsFor } from '@/lib/reportingMetrics';
import { formatCurrency } from '@/lib/plan';
import { DollarSign, Target, Briefcase, CheckCircle2, Timer } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import RecoverySpeedChart from '@/components/reports/RecoverySpeedChart';

export default function Reports() {
  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['claims_for_reports'],
    queryFn: () => base44.entities.Claim.list('-created_date', 1000),
  });

  const monthly = useMemo(() => buildMonthlyRecovered(claims, 12), [claims]);
  const counties = useMemo(() => buildCountyStats(claims), [claims]);
  const totals = useMemo(() => totalsFor(claims), [claims]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Reports"
        title="Profitability & performance"
        description="Track recovered funds by month and identify which counties produce your best success rate."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <SummaryCard icon={DollarSign} label="Total recovered" value={formatCurrency(totals.recovered)} tone="success" />
          <SummaryCard icon={Briefcase} label="Pipeline value" value={formatCurrency(totals.pipeline)} tone="info" />
          <SummaryCard icon={CheckCircle2} label="Claims paid" value={totals.paidCount} tone="success" />
          <SummaryCard
            icon={Target}
            label="Success rate"
            value={totals.successRate == null ? '—' : `${totals.successRate}%`}
            tone={totals.successRate == null ? 'muted' : totals.successRate >= 50 ? 'success' : 'warning'}
          />
        </div>

        {isLoading ? (
          <Card className="p-16 text-center text-muted-foreground">Loading reports…</Card>
        ) : (
          <Tabs defaultValue="performance">
            <TabsList className="mb-6">
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="speed">
                <Timer className="w-3.5 h-3.5 mr-1.5" />Recovery Speed
              </TabsTrigger>
            </TabsList>

            <TabsContent value="performance" className="space-y-6">
              <MonthlyRecoveredChart data={monthly} />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <CountyROILeaderboard rows={counties} />
                <TraceCreditsCard />
              </div>
              <CountySuccessTable rows={counties} />
            </TabsContent>

            <TabsContent value="speed">
              <RecoverySpeedChart claims={claims} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, tone = 'muted' }) {
  const toneMap = {
    success: 'text-success bg-success-soft',
    info: 'text-info bg-info-soft',
    warning: 'text-warning bg-warning-soft',
    muted: 'text-muted-foreground bg-muted',
  };
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${toneMap[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-display text-2xl leading-tight truncate">{value}</div>
        </div>
      </div>
    </Card>
  );
}
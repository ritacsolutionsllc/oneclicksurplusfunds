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
import { Button } from '@/components/ui/button';
import { DollarSign, Target, Briefcase, CheckCircle2, Timer, CalendarClock, Download, Loader2 } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useState } from 'react';
import { toast } from 'sonner';
import RecoverySpeedChart from '@/components/reports/RecoverySpeedChart';
import PayoutForecast from '@/components/reports/PayoutForecast';
import CountyPerformanceView from '@/components/reports/CountyPerformanceView';
import { Map, CalendarDays } from 'lucide-react';
import CountyMonthlySurplus from '@/components/reports/CountyMonthlySurplus';

export default function Reports() {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const response = await base44.functions.invoke('generateWeeklyReport', {}, { responseType: 'blob' });
      // Response is binary PDF — need to trigger download via blob
      const blob = response.data instanceof Blob ? response.data : new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `claims-summary-${new Date().toISOString().slice(0, 10)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not generate PDF report. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const { data: user } = useQuery({
    queryKey: ['me'],
    queryFn: () => base44.auth.me(),
  });

  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['claims_for_reports'],
    queryFn: () => base44.entities.Claim.list('-created_date', 1000),
    enabled: !!user,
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
        actions={
          <Button variant="outline" size="sm" onClick={handleDownloadPDF} disabled={downloading || isLoading}>
            {downloading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1.5" />}
            {downloading ? 'Generating…' : 'Download PDF'}
          </Button>
        }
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
              <TabsTrigger value="forecast">
                <CalendarClock className="w-3.5 h-3.5 mr-1.5" />Payout Forecast
              </TabsTrigger>
              <TabsTrigger value="counties">
                <Map className="w-3.5 h-3.5 mr-1.5" />County Performance
              </TabsTrigger>
              <TabsTrigger value="surplus-month">
                <CalendarDays className="w-3.5 h-3.5 mr-1.5" />Surplus by Month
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

            <TabsContent value="forecast">
              <PayoutForecast claims={claims} />
            </TabsContent>

            <TabsContent value="counties">
              <CountyPerformanceView claims={claims} />
            </TabsContent>

            <TabsContent value="surplus-month">
              <CountyMonthlySurplus claims={claims} />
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
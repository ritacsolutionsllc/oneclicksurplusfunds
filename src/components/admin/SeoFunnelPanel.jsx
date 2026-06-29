import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { TrendingUp, Eye, MousePointer, DollarSign } from 'lucide-react';

const AVG_SUBSCRIPTION_VALUE = 99;

export default function SeoFunnelPanel() {
  const { data: metrics = [], isLoading } = useQuery({
    queryKey: ['seo_metrics_all'],
    queryFn: () => base44.entities.SeoMetrics.list('-views', 50),
  });

  const totalViews = metrics.reduce((s, m) => s + (m.views || 0), 0);
  const totalClicks = metrics.reduce((s, m) => s + (m.clicks || 0), 0);
  const totalConversions = metrics.reduce((s, m) => s + (m.conversions || 0), 0);
  const ctr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : 0;
  const convRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(1) : 0;
  const totalValue = totalConversions * AVG_SUBSCRIPTION_VALUE;

  // Rank pages by money generated (conversions × avg value)
  const topPages = [...metrics]
    .map(m => ({
      ...m,
      value: (m.conversions || 0) * AVG_SUBSCRIPTION_VALUE,
      conversionRate: m.views > 0 ? ((m.conversions || 0) / m.views * 100).toFixed(1) : 0,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  if (isLoading) {
    return <div className="py-8 text-center text-muted-foreground text-sm">Loading SEO metrics…</div>;
  }

  return (
    <div className="space-y-6">
      {/* Funnel summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Eye className="w-3.5 h-3.5" />Total Views</div>
          <p className="text-2xl font-bold">{totalViews.toLocaleString()}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><MousePointer className="w-3.5 h-3.5" />Clicks</div>
          <p className="text-2xl font-bold">{totalClicks.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">CTR {ctr}%</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><TrendingUp className="w-3.5 h-3.5" />Conversions</div>
          <p className="text-2xl font-bold">{totalConversions.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">Rate {convRate}%</p>
        </Card>
        <Card className="p-4 border-success-soft">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><DollarSign className="w-3.5 h-3.5 text-success" />Est. Value</div>
          <p className="text-2xl font-bold text-success">${totalValue.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">@ ${AVG_SUBSCRIPTION_VALUE}/conv</p>
        </Card>
      </div>

      {/* Top pages by revenue */}
      <div>
        <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-widest">Top Pages by Revenue</h3>
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 text-[11px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2.5">Page</th>
                <th className="text-right px-4 py-2.5">Views</th>
                <th className="text-right px-4 py-2.5">Conv.</th>
                <th className="text-right px-4 py-2.5">Conv%</th>
                <th className="text-right px-4 py-2.5">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {topPages.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground text-sm">No page data yet — views will appear as SEO pages are visited.</td></tr>
              ) : topPages.map(p => (
                <tr key={p.id} className="hover:bg-muted/10">
                  <td className="px-4 py-2.5 font-mono text-xs truncate max-w-[200px]">{p.slug}</td>
                  <td className="px-4 py-2.5 text-right">{(p.views || 0).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">{p.conversions || 0}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{p.conversionRate}%</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-success">${p.value.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
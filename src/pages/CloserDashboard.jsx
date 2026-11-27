import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import { Phone, MessageSquare, TrendingUp, DollarSign, CheckCircle2, Clock, Zap } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';
import { Link } from 'react-router-dom';
import ConversionFunnel from '@/components/closer/ConversionFunnel';

const DAILY_TARGETS = { calls: 80, conversations: 15 };

export default function CloserDashboard() {
  const { data: user } = useCurrentUser();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: todayLogs = [] } = useQuery({
    queryKey: ['contact_logs_today', user?.id],
    queryFn: () => base44.entities.ContactLog.filter({ created_by_id: user?.id }, '-created_date', 200),
    enabled: !!user,
  });

  const { data: allLogs = [] } = useQuery({
    queryKey: ['contact_logs_all_closer', user?.id],
    queryFn: () => base44.entities.ContactLog.filter({ created_by_id: user?.id }, '-created_date', 500),
    enabled: !!user,
  });

  const { data: paidClaims = [] } = useQuery({
    queryKey: ['paid_claims_closer', user?.id],
    queryFn: () => base44.entities.Claim.filter({ status: 'paid', user_id: user?.email }, '-updated_date', 100),
    enabled: !!user?.email,
  });

  const { data: agreements = [] } = useQuery({
    queryKey: ['closer_agreements', user?.id],
    queryFn: () => base44.entities.Agreement.list('-created_date', 500),
    enabled: !!user,
    // 500-row funnel feeds; a minute of staleness keeps revisits off the network.
    staleTime: 60_000,
  });

  const { data: allClaims = [] } = useQuery({
    queryKey: ['closer_all_claims', user?.id],
    queryFn: () => base44.entities.Claim.list('-created_date', 500),
    enabled: !!user,
    staleTime: 60_000,
  });

  const { data: hotLeads = [] } = useQuery({
    queryKey: ['hot_leads_closer'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { filters: { is_fresh: true }, sort: '-score', limit: 30 });
      return res.data.items || [];
    },
  });

  const stats = useMemo(() => {
    const logsToday = todayLogs.filter(l => new Date(l.created_date) >= today);
    const calls = logsToday.length;
    const contacts = logsToday.filter(l => l.outcome === 'connected' || l.outcome === 'left_voicemail').length;
    const conversations = logsToday.filter(l => l.outcome === 'connected').length;

    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const weekDeals = paidClaims.filter(c => new Date(c.updated_date) >= weekAgo).length;
    const weekRevenue = paidClaims
      .filter(c => new Date(c.updated_date) >= weekAgo)
      .reduce((s, c) => s + (c.amount_received || c.amount || 0), 0);

    const totalRevenue = paidClaims.reduce((s, c) => s + (c.amount_received || c.amount || 0), 0);

    return { calls, contacts, conversations, weekDeals, weekRevenue, totalRevenue };
  }, [todayLogs, paidClaims]);

  const priorityLeads = useMemo(() =>
    hotLeads
      .filter(l => (l.surplus_amount || 0) >= 10000 && (l.probability || 0) >= 60)
      .slice(0, 10),
    [hotLeads]
  );

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Closer Dashboard"
        title="Your daily mission."
        description="Call more → contact more → close more. Simple."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 space-y-8">

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Calls Today', value: stats.calls, target: DAILY_TARGETS.calls, icon: Phone, color: 'text-primary' },
            { label: 'Contacts', value: stats.contacts, icon: MessageSquare, color: 'text-info' },
            { label: 'Conversations', value: stats.conversations, target: DAILY_TARGETS.conversations, icon: MessageSquare, color: 'text-status-new' },
            { label: 'Deals (7d)', value: stats.weekDeals, icon: TrendingUp, color: 'text-success' },
            { label: 'Revenue (7d)', value: formatCurrency(stats.weekRevenue), icon: DollarSign, color: 'text-success' },
          ].map(({ label, value, target, icon: Icon, color }) => (
            <Card key={label} className="p-5">
              <div className="flex items-center gap-1.5 mb-1">
                <Icon className={`w-3.5 h-3.5 ${color}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <div className="font-display text-2xl text-foreground">{value}</div>
              {target && (
                <>
                  <div className="h-1 bg-muted rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${Math.min(100, (Number(value) / target) * 100)}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-1">Target: {target}</div>
                </>
              )}
            </Card>
          ))}
        </div>

        {/* Conversion funnel — contact → submission → recovery */}
        <ConversionFunnel contactLogs={allLogs} agreements={agreements} claims={allClaims} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's call list */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" /> Leads to Call Today
              </h2>
              <Link to="/leads"><Button size="sm" variant="outline">View all leads</Button></Link>
            </div>

            {priorityLeads.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground text-sm">
                No fresh high-probability leads right now. Check the full Lead Finder.
              </Card>
            ) : (
              <div className="space-y-2">
                {priorityLeads.map((lead, i) => (
                  <Card key={lead.id} className={`p-4 flex items-center gap-3 ${i === 0 ? 'border-primary/30 bg-primary/5' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${i === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{lead.owner_name || 'Owner'}</div>
                      <div className="text-xs text-muted-foreground">{lead.county_name || lead.county_slug} · ${(lead.surplus_amount || 0).toLocaleString()}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-medium text-success">{lead.probability || '—'}% likely</div>
                      <div className="text-xs text-muted-foreground">~${Math.round((lead.surplus_amount || 0) * 0.3).toLocaleString()} fee</div>
                    </div>
                    <Link to={`/leads`}>
                      <Button size="sm" className="shrink-0">
                        <Phone className="w-3.5 h-3.5 mr-1" /> Call
                      </Button>
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Right rail */}
          <div className="space-y-4">
            {/* Daily checklist */}
            <Card className="p-5">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" /> Daily Checklist
              </h3>
              <ul className="space-y-2 text-sm">
                {[
                  'Called all hot leads',
                  'Followed up yesterday\'s leads',
                  'Sent agreements to interested',
                  'Logged all call outcomes',
                  'Scheduled next actions',
                ].map(item => (
                  <li key={item} className="flex items-center gap-2 text-foreground/80">
                    <div className="w-4 h-4 rounded border border-border shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </Card>

            {/* Targets */}
            <Card className="p-5 bg-muted/30 border-dashed">
              <h3 className="text-xs tracking-widest uppercase text-muted-foreground mb-3">Daily Targets</h3>
              <div className="space-y-2 text-sm">
                {[
                  { label: '80 calls/day', met: stats.calls >= 80 },
                  { label: '15 conversations', met: stats.conversations >= 15 },
                  { label: '1–3 deals/week', met: stats.weekDeals >= 1 },
                ].map(({ label, met }) => (
                  <div key={label} className={`flex items-center gap-2 ${met ? 'text-success' : 'text-foreground/70'}`}>
                    {met ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Clock className="w-4 h-4 shrink-0 text-muted-foreground" />}
                    {label}
                  </div>
                ))}
              </div>
            </Card>

            {/* Total revenue */}
            <Card className="p-5 bg-success-soft border-success-soft text-center">
              <div className="text-xs text-muted-foreground mb-1">Your total revenue</div>
              <div className="font-display text-3xl text-success">{formatCurrency(stats.totalRevenue)}</div>
              <div className="text-xs text-muted-foreground mt-1">{paidClaims.length} deals closed</div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
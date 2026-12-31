import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Zap, Sparkles, Clock, Lock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPaid, hasProAccess, formatCurrency, maskOwnerName } from '@/lib/plan';
import LeadProfitHover from '@/components/leads/LeadProfitHover';
import LeadDealAssistant from '@/components/leads/LeadDealAssistant';
import UpgradeModal from '@/components/common/UpgradeModal';
import { formatDistanceToNow } from 'date-fns';
import { useLeadAnalytics } from '@/hooks/useLeadAnalytics';

const FRESH_WINDOW_DAYS = 7;
const HOT_WINDOW_HOURS = 48;

export default function FreshLeads() {
  const { data: user } = useCurrentUser();
  const userIsPaid = isPaid(user?.plan);
  const userIsPro = hasProAccess(user?.plan);

  const analytics = useLeadAnalytics('fresh_leads');

  const [assistLead, setAssistLead] = useState(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [viewedCount, setViewedCount] = useState(0);

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['fresh_leads'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { filters: { is_fresh: true }, sort: '-created_date', limit: 200 });
      return res.data.items || [];
    },
  });

  const fresh = useMemo(() => {
    return [...leads].sort((a, b) => (b.score || 0) - (a.score || 0));
  }, [leads]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Fresh Leads"
        title="This week's newly discovered surplus"
        description="High-value leads added in the last 7 days. Pro members get exclusive access to the first 48 hours."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8">
        {isLoading ? (
          <Card className="p-16 text-center text-muted-foreground">Loading fresh leads…</Card>
        ) : fresh.length === 0 ? (
          <Card className="p-16 text-center">
            <Zap className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="font-display text-2xl mt-4">No new leads this week</h3>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              We refresh county surplus lists regularly. Check back soon or explore the full Lead Finder.
            </p>
            <Link to="/leads"><Button className="mt-6">Open Lead Finder</Button></Link>
          </Card>
        ) : (
          <div className="space-y-3">
            {fresh.map((lead, index) => (
              <LeadRow
                key={lead.id}
                lead={lead}
                position={index}
                userIsPaid={userIsPaid}
                userIsPro={userIsPro}
                onAssist={(l) => {
                  analytics.track('assist_open', l, { position: index });
                  setAssistLead(l);
                }}
                onUpgradeTriggered={() => setUpgradeOpen(true)}
                onViewed={(l) => {
                  analytics.track('view', l, { position: index });
                  setViewedCount(c => {
                    const next = c + 1;
                    if (next >= 3 && !userIsPro) {
                      analytics.track('upgrade_prompt', l, { position: index });
                      setUpgradeOpen(true);
                    }
                    return next;
                  });
                }}
              />
            ))}
          </div>
        )}
      </div>

      <LeadDealAssistant
        lead={assistLead}
        open={!!assistLead}
        onOpenChange={(v) => { if (!v) setAssistLead(null); }}
      />
      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        trigger="leads_viewed"
        onUpgradeClick={() => analytics.track('upgrade_click', assistLead)}
      />
    </div>
  );
}

function LeadRow({ lead, position, userIsPaid, userIsPro, onAssist, onUpgradeTriggered, onViewed }) {
  const ageMs = Date.now() - new Date(lead.created_date).getTime();
  const hot = ageMs <= HOT_WINDOW_HOURS * 60 * 60 * 1000;
  const proGated = hot && !userIsPro;

  // Count a lead as viewed when it scrolls into view, not when the list loads.
  const rowRef = React.useRef(null);
  const onViewedRef = React.useRef(onViewed);
  onViewedRef.current = onViewed;
  React.useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      onViewedRef.current?.(lead);
    }, { threshold: 0.5 });
    observer.observe(rowRef.current);
    return () => observer.disconnect();
  }, [lead.id]);

  const displayName = userIsPaid ? lead.owner_name : maskOwnerName(lead.owner_name);
  const displayAmount = userIsPaid ? formatCurrency(lead.surplus_amount) : '$' + (lead.surplus_amount ? Math.round(lead.surplus_amount / 1000) + 'k+' : '?');

  return (
    <Card ref={rowRef} className={`p-4 flex items-center gap-3 hover-lift ${hot ? 'border-pro-soft bg-pro-soft/30' : ''}`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${hot ? 'bg-pro text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
        {hot ? <Sparkles className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium truncate">{displayName}</span>
          {hot && (
            <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-pro text-primary-foreground font-semibold">
              First 48h
            </span>
          )}
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
          <Clock className="w-3 h-3" />
          {formatDistanceToNow(new Date(lead.created_date), { addSuffix: true })}
          {lead.county_slug && <span>· {lead.county_slug}</span>}
        </div>
        <div className="flex gap-1 mt-1 flex-wrap items-center">
          {(lead.score || 0) > 80 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-success-soft text-success font-medium">🔥 High Probability</span>
          )}
          {(lead.confidence_score || 0) >= 0.8 && lead.extraction_method !== 'ai' && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-info-soft text-info font-medium">✅ Verified Data</span>
          )}
          {lead.extraction_method === 'ai' && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-warning-soft text-warning font-medium">⚠ AI Parsed</span>
          )}
          {(lead.probability || 0) > 80 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-success-soft text-success font-semibold">🎯 {lead.probability}% likely to close</span>
          )}
          {(lead.probability || 0) > 50 && (lead.probability || 0) <= 80 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-warning-soft text-warning font-medium">⚡ {lead.probability}% chance</span>
          )}
        </div>
      </div>

      <div className="text-right">
        <div className="font-display text-lg text-success">{displayAmount}</div>
        {userIsPaid && <LeadProfitHover lead={lead} />}
      </div>

      {proGated ? (
        <Button size="sm" variant="outline" onClick={onUpgradeTriggered}>
          <Lock className="w-3 h-3 mr-1" /> Pro
        </Button>
      ) : (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => onAssist(lead)} title="Deal Assistant" >
            <Zap className="w-3.5 h-3.5 text-primary" />
          </Button>
          <Link to="/leads">
            <Button size="sm" variant="outline">
              View <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </Link>
        </div>
      )}
    </Card>
  );
}
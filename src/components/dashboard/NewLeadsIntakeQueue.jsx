import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/plan';
import { Zap, ArrowRight, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// Short-lived module cache: coming back to the dashboard within a minute reuses the
// last intake payload instead of invoking listSharedSurplusLeads again. The realtime
// subscription below keeps the cached list current, and refresh forces a fresh read.
const INTAKE_CACHE_MS = 60 * 1000;
let intakeCache = { at: 0, items: null };

export default function NewLeadsIntakeQueue({ userIsPro }) {
  const [leads, setLeads] = useState(() => intakeCache.items || []);
  const [loading, setLoading] = useState(() => !intakeCache.items);

  const cacheAndSet = (updater) => {
    setLeads((prev) => {
      const next = updater(prev);
      intakeCache = { at: Date.now(), items: next };
      return next;
    });
  };

  const fetchLeads = async (force = false) => {
    const fresh = intakeCache.items && Date.now() - intakeCache.at < INTAKE_CACHE_MS;
    if (!force && fresh) {
      setLeads(intakeCache.items);
      setLoading(false);
      return;
    }
    try {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { filters: { status: 'new', is_fresh: true }, sort: '-created_date', limit: 8 });
      const data = res.data.items || [];
      intakeCache = { at: Date.now(), items: data };
      setLeads(data);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    fetchLeads();
    // Subscribe to real-time new leads
    const unsub = base44.entities.SurplusLead.subscribe((event) => {
      if (event.type === 'create' && event.data?.status === 'new') {
        cacheAndSet((prev) => [event.data, ...prev].slice(0, 8));
      }
      if (event.type === 'update') {
        cacheAndSet((prev) => prev.map((l) => l.id === event.data?.id ? { ...l, ...event.data } : l));
      }
    });
    return unsub;
  }, []);

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-muted/20">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-warning-soft flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-warning" />
          </div>
          <div>
            <h3 className="font-display text-base">New Lead Intake Queue</h3>
            <p className="text-xs text-muted-foreground">Fresh leads — auto-updates as they arrive</p>
          </div>
        </div>
        <button type="button" aria-label="Refresh leads" onClick={() => fetchLeads(true)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="px-5 py-8 text-center text-sm text-muted-foreground">Loading intake queue…</div>
      ) : leads.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <Zap className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
          <p className="text-sm text-muted-foreground">No fresh leads yet.</p>
          <p className="text-xs text-muted-foreground mt-1">New leads appear here automatically as they are discovered.</p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {leads.map((lead) => (
            <div key={lead.id} className="px-5 py-3 flex items-center gap-3 hover:bg-muted/20 transition-colors">
              <div className="w-2 h-2 rounded-full bg-[hsl(var(--status-warning))] animate-pulse-glow flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">
                  {userIsPro ? (lead.owner_name || '—') : 'Owner hidden — upgrade to Pro'}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                  <span>{lead.county_name || '—'}, {lead.state}</span>
                  <span>·</span>
                  <span>{formatDistanceToNow(new Date(lead.created_date || lead.scraped_at), { addSuffix: true })}</span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-sm font-medium text-success">
                  {userIsPro ? formatCurrency(lead.surplus_amount) : '$$,???'}
                </div>
                {lead.score != null && (
                  <div className="text-[10px] text-muted-foreground">Score {lead.score}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="px-5 py-3 border-t border-border flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{leads.length} leads in queue</span>
        <Link to="/leads/dashboard">
          <Button variant="ghost" size="sm" className="text-xs gap-1">
            Full leads dashboard <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}
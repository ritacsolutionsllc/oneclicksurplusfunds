import React from 'react';
import { INBOX_VIEWS, viewCounts } from '@/lib/dashboardQueues';
import { Inbox, Search, Phone, FileText, Send, DollarSign, AlertTriangle, Lock } from 'lucide-react';

const VIEW_META = {
  all_active:  { icon: Inbox,         tone: 'text-muted-foreground bg-muted' },
  researching: { icon: Search,        tone: 'text-info bg-info-soft' },
  outreach:    { icon: Phone,         tone: 'text-status-new bg-new-soft' },
  packet_prep: { icon: FileText,      tone: 'text-warning bg-warning-soft' },
  submitted:   { icon: Send,          tone: 'text-[hsl(var(--status-teal))] bg-[hsl(var(--status-teal)/0.12)]' },
  paid:        { icon: DollarSign,    tone: 'text-success bg-success-soft' },
  at_risk:     { icon: AlertTriangle, tone: 'text-critical bg-critical-soft' },
};

// Pro-only views — others are unlocked for everyone.
const PRO_VIEWS = ['at_risk'];

export default function ClaimInboxViews({ claims, activeView, onChange, userIsPro }) {
  const counts = React.useMemo(() => viewCounts(claims), [claims]);

  return (
    <div className="border border-border rounded-lg bg-card overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border bg-muted/30">
        <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Claim inbox · saved views</div>
      </div>
      <div className="flex flex-wrap gap-1 p-2">
        {INBOX_VIEWS.map((v) => {
          const meta = VIEW_META[v.id] || VIEW_META.all_active;
          const Icon = meta.icon;
          const active = activeView === v.id;
          const locked = PRO_VIEWS.includes(v.id) && !userIsPro;
          const count = counts[v.id] || 0;

          return (
            <button
              key={v.id}
              type="button"
              disabled={locked}
              onClick={() => !locked && onChange(v.id)}
              className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors border ${
                active
                  ? 'bg-primary text-primary-foreground border-primary'
                  : locked
                  ? 'bg-muted/30 border-border text-muted-foreground cursor-not-allowed opacity-60'
                  : 'bg-card border-border hover:bg-muted'
              }`}
              title={locked ? 'At-risk inbox is a Pro feature' : v.label}
            >
              {locked ? <Lock className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
              {v.label}
              {count > 0 && (
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${active ? 'bg-primary-foreground/20' : meta.tone}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Briefcase, FileSignature, MessageSquare, Radio } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// Merges claims, agreements, and contact logs into a single timeline.
export default function RecentActivity({ claims = [], agreements = [], contactLogs = [] }) {
  const events = [];

  for (const c of claims) {
    events.push({
      id: `claim-${c.id}`,
      ts: c.created_date,
      icon: Briefcase,
      tone: 'text-info bg-info-soft',
      title: `Claim created — ${c.owner_name || 'Untitled'}`,
      sub: [c.county_name, c.state].filter(Boolean).join(', '),
      to: `/workspace/${c.id}`,
    });
  }
  for (const a of agreements) {
    const isSigned = a.status === 'signed' && a.signed_at;
    events.push({
      id: `agr-${a.id}`,
      ts: isSigned ? a.signed_at : a.created_date,
      icon: FileSignature,
      tone: isSigned ? 'text-success bg-success-soft' : 'text-status-new bg-new-soft',
      title: isSigned ? `Agreement signed${a.signer_name ? ` by ${a.signer_name}` : ''}` : `Agreement ${a.status || 'created'}`,
      sub: a.type ? a.type.replace('_', ' ') : '',
      to: a.claim_id ? `/workspace/${a.claim_id}` : null,
    });
  }
  for (const l of contactLogs) {
    events.push({
      id: `log-${l.id}`,
      ts: l.created_date,
      icon: MessageSquare,
      tone: 'text-[hsl(var(--status-teal))] bg-[hsl(var(--status-teal)/0.12)]',
      title: `${l.channel || 'Contact'} · ${l.status || ''}`,
      sub: l.notes || '',
      to: l.claim_id ? `/workspace/${l.claim_id}` : null,
    });
  }

  const sorted = events
    .filter((e) => e.ts)
    .sort((a, b) => new Date(b.ts) - new Date(a.ts))
    .slice(0, 8);

  return (
    <Card className="overflow-hidden h-full hover-lift">
      <div className="px-5 py-3 border-b border-border flex items-center justify-between bg-gradient-to-r from-info-soft to-transparent">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Radio className="w-3.5 h-3.5 text-info animate-pulse-soft" />
          Live activity
        </div>
        <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Recent</div>
      </div>
      {sorted.length === 0 ? (
        <div className="px-5 py-10 text-center text-muted-foreground italic text-sm">
          Activity will appear here as you work claims.
        </div>
      ) : (
        <ol className="divide-y divide-border">
          {sorted.map((e) => {
            const Icon = e.icon;
            const row = (
              <div className="flex items-start gap-3 px-5 py-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${e.tone}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{e.title}</div>
                  {e.sub && <div className="text-xs text-muted-foreground truncate">{e.sub}</div>}
                </div>
                <div className="text-[11px] text-muted-foreground whitespace-nowrap">
                  {formatDistanceToNow(new Date(e.ts), { addSuffix: true })}
                </div>
              </div>
            );
            return (
              <li key={e.id} className="hover:bg-muted/30 transition-colors">
                {e.to ? <Link to={e.to} className="block">{row}</Link> : row}
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
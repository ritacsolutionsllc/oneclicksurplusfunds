import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { formatDistanceToNow } from 'date-fns';
import {
  Activity as ActivityIcon, FileText, MessageSquare, CheckCircle2, PenLine, Send, Phone, ArrowRight,
} from 'lucide-react';

const ICON_MAP = {
  stage_change: PenLine,
  task_completed: CheckCircle2,
  task_created: PenLine,
  document_upload: FileText,
  document_generated: FileText,
  agreement_signed: Send,
  agreement_sent: Send,
  agreement_created: PenLine,
  call: Phone,
  sms: MessageSquare,
  email: MessageSquare,
  note: MessageSquare,
  osint_lookup: ActivityIcon,
  system: ActivityIcon,
};

const TONE_MAP = {
  stage_change: 'text-info bg-info-soft',
  task_completed: 'text-success bg-success-soft',
  agreement_signed: 'text-success bg-success-soft',
  document_upload: 'text-status-new bg-new-soft',
  document_generated: 'text-status-new bg-new-soft',
  call: 'text-info bg-info-soft',
  sms: 'text-status-new bg-new-soft',
  email: 'text-status-new bg-new-soft',
  system: 'text-muted-foreground bg-muted',
};

export default function LiveActivityFeed({ claims = [], limit = 8 }) {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ['dashboard_activities'],
    queryFn: () => base44.entities.Activity.list('-created_date', 50),
  });

  const claimsById = React.useMemo(
    () => Object.fromEntries(claims.map((c) => [c.id, c])),
    [claims]
  );

  const rows = activities
    .filter((a) => claimsById[a.claim_id])
    .slice(0, limit);

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl">Recent activity</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Live feed from every claim.</p>
        </div>
        <Link to="/workspace" className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
          Workspace <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {isLoading ? (
        <div className="px-5 py-8 text-center text-sm text-muted-foreground">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-muted-foreground italic">
          No activity yet. Convert a lead or work a claim to start the feed.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {rows.map((a) => {
            const Icon = ICON_MAP[a.activity_type] || ActivityIcon;
            const tone = TONE_MAP[a.activity_type] || 'text-muted-foreground bg-muted';
            const claim = claimsById[a.claim_id];
            const when = a.happened_at || a.created_date;
            return (
              <Link
                key={a.id}
                to={`/workspace/${a.claim_id}`}
                className="flex items-start gap-3 px-5 py-3 hover:bg-muted/30 transition-colors group"
              >
                <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${tone}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate group-hover:text-primary transition-colors">
                    {a.summary || a.activity_type.replace(/_/g, ' ')}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">
                    {claim?.owner_name || '—'} · {claim?.county_name}
                    {when && <> · {formatDistanceToNow(new Date(when), { addSuffix: true })}</>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
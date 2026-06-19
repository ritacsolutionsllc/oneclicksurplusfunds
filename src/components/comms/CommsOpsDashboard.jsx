import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { MessageSquare, Bell, AlertTriangle, DollarSign, Building2, ShieldAlert, Clock, CheckCircle2 } from 'lucide-react';
import { isToday, isPast, parseISO } from 'date-fns';
import { format } from 'date-fns';
import { EscalationLevelBadge } from './CommsBadge';

// eslint-disable-next-line no-unused-vars
function StatCard({ icon: Icon, label, value, color, to, alert }) {
  const inner = (
    <Card className={`p-5 hover:border-primary/30 transition-colors ${alert ? 'border-critical-soft' : ''}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-display font-bold">{value}</div>
          <div className="text-xs text-muted-foreground mt-1">{label}</div>
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </Card>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

export default function CommsOpsDashboard() {
  const { data: reminders = [] } = useQuery({
    queryKey: ['all_reminders'],
    queryFn: () => base44.entities.ClaimReminder.filter({ status: 'scheduled' }, 'due_date', 100),
  });

  const { data: escalations = [] } = useQuery({
    queryKey: ['all_escalations'],
    queryFn: () => base44.entities.ClaimEscalation.filter({ status: 'open' }, '-created_date', 50),
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['all_payments'],
    queryFn: () => base44.entities.ClaimPayment.list('-created_date', 100),
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['all_messages_review'],
    queryFn: () => base44.entities.ClaimMessage.filter({ delivery_status: 'draft' }, '-created_date', 50),
  });

  const { data: correspondence = [] } = useQuery({
    queryKey: ['all_correspondence_recent'],
    queryFn: () => base44.entities.CountyCorrespondence.list('-occurred_at', 20),
  });

  const dueToday = reminders.filter(r => r.due_date && isToday(parseISO(r.due_date)));
  const overdue = reminders.filter(r => r.due_date && isPast(parseISO(r.due_date)) && !isToday(parseISO(r.due_date)));
  const needsReview = messages.filter(m => m.requires_human_review);
  const urgentEscalations = escalations.filter(e => e.level === 'urgent' || e.level === 'manager_review');
  const reconMismatch = payments.filter(p => ['mismatch', 'missing_payment'].includes(p.reconciliation_status));
  const pendingRecon = payments.filter(p => p.reconciliation_status === 'pending' && p.amount_received);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Bell} label="Due Today" value={dueToday.length} color="bg-warning-soft text-warning" alert={dueToday.length > 0} />
        <StatCard icon={Clock} label="Overdue Reminders" value={overdue.length} color="bg-critical-soft text-critical" alert={overdue.length > 0} />
        <StatCard icon={MessageSquare} label="Messages Need Review" value={needsReview.length} color="bg-warning-soft text-warning" />
        <StatCard icon={ShieldAlert} label="Urgent Escalations" value={urgentEscalations.length} color="bg-critical-soft text-critical" alert={urgentEscalations.length > 0} />
        <StatCard icon={DollarSign} label="Pending Reconciliation" value={pendingRecon.length} color="bg-info-soft text-info" />
        <StatCard icon={AlertTriangle} label="Recon Mismatches" value={reconMismatch.length} color="bg-critical-soft text-critical" alert={reconMismatch.length > 0} />
        <StatCard icon={Building2} label="Open Escalations" value={escalations.length} color="bg-new-soft text-status-new" />
        <StatCard icon={CheckCircle2} label="Recent County Contacts" value={correspondence.length} color="bg-success-soft text-success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Overdue + due today reminders */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-border bg-muted/20 flex items-center gap-2">
            <Bell className="w-4 h-4 text-warning" />
            <span className="font-semibold text-sm">Reminders Due / Overdue</span>
          </div>
          {dueToday.length === 0 && overdue.length === 0 ? (
            <div className="px-5 py-8 text-center text-muted-foreground text-sm italic">No reminders due.</div>
          ) : (
            <div className="divide-y divide-border">
              {[...overdue, ...dueToday].slice(0, 8).map(r => (
                <Link key={r.id} to={`/workspace/${r.claim_id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/20 gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium capitalize">{r.reminder_type?.replace(/_/g, ' ')}</div>
                    <div className="text-xs text-muted-foreground">{r.county_name}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                    isPast(parseISO(r.due_date)) && !isToday(parseISO(r.due_date)) ? 'bg-critical-soft text-critical' : 'bg-warning-soft text-warning'
                  }`}>
                    {isToday(parseISO(r.due_date)) ? 'Today' : format(parseISO(r.due_date), 'MMM d')}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Open escalations */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-border bg-muted/20 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-critical" />
            <span className="font-semibold text-sm">Open Escalations</span>
          </div>
          {escalations.length === 0 ? (
            <div className="px-5 py-8 text-center text-muted-foreground text-sm italic">No open escalations.</div>
          ) : (
            <div className="divide-y divide-border">
              {escalations.slice(0, 6).map(e => (
                <Link key={e.id} to={`/workspace/${e.claim_id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/20 gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{e.title || e.trigger_type?.replace(/_/g, ' ')}</div>
                    <div className="text-xs text-muted-foreground">{e.county_name}</div>
                  </div>
                  <EscalationLevelBadge level={e.level} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Messages awaiting review */}
        {needsReview.length > 0 && (
          <Card className="overflow-hidden">
            <div className="px-5 py-3 border-b border-border bg-warning-soft/30 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-warning" />
              <span className="font-semibold text-sm text-warning">Messages Awaiting Review</span>
            </div>
            <div className="divide-y divide-border">
              {needsReview.slice(0, 5).map(m => (
                <Link key={m.id} to={`/workspace/${m.claim_id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/20 gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{m.subject || m.message_category?.replace(/_/g, ' ')}</div>
                    <div className="text-xs text-muted-foreground">{m.county_name}</div>
                  </div>
                  <span className="text-[10px] bg-warning-soft text-warning px-2 py-0.5 rounded-full shrink-0">Draft</span>
                </Link>
              ))}
            </div>
          </Card>
        )}

        {/* Reconciliation issues */}
        {(reconMismatch.length > 0 || pendingRecon.length > 0) && (
          <Card className="overflow-hidden">
            <div className="px-5 py-3 border-b border-border bg-muted/20 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-info" />
              <span className="font-semibold text-sm">Payment Reconciliation</span>
            </div>
            <div className="divide-y divide-border">
              {[...reconMismatch, ...pendingRecon.slice(0, 3)].slice(0, 6).map(p => (
                <Link key={p.id} to={`/workspace/${p.claim_id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/20 gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{p.county_name || 'Unknown county'}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.approved_amount ? `$${Number(p.approved_amount).toLocaleString()} approved` : ''}
                      {p.amount_received ? ` · $${Number(p.amount_received).toLocaleString()} received` : ''}
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                    p.reconciliation_status === 'mismatch' || p.reconciliation_status === 'missing_payment' ?
                    'bg-critical-soft text-critical' : 'bg-warning-soft text-warning'
                  }`}>
                    {p.reconciliation_status?.replace(/_/g, ' ')}
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { format } from 'date-fns';
import { Activity as ActivityIcon, FileSignature, Phone } from 'lucide-react';
import ClaimActivityTimeline from '@/components/claim/ClaimActivityTimeline';

// Dedicated "History" view for a claimant: a relationship-status summary
// (activities, agreements sent, interactions) plus the full unified timeline.
export default function ClaimHistoryTab({ claim }) {
  const claimId = claim?.id;

  const { data: activities = [] } = useQuery({
    queryKey: ['activities', claimId],
    queryFn: () => base44.entities.Activity.filter({ claim_id: claimId }, '-happened_at'),
    enabled: !!claimId,
  });

  const { data: contactLogs = [] } = useQuery({
    queryKey: ['contact_logs', claimId],
    queryFn: () => base44.entities.ContactLog.filter({ claim_id: claimId }, '-created_date'),
    enabled: !!claimId,
  });

  const { data: agreements = [] } = useQuery({
    queryKey: ['agreements', claimId],
    queryFn: () => base44.entities.Agreement.filter({ claim_id: claimId }, '-created_date'),
    enabled: !!claimId,
  });

  const noteCount = (claim?.internal_notes || []).length;
  const sentAgreements = agreements.filter((a) => a.sent_at).length;
  const signedAgreements = agreements.filter((a) => a.signed_at).length;
  const interactions = contactLogs.length;

  // Find the most recent touchpoint across every source.
  const lastTs = [
    ...activities.map((a) => a.happened_at || a.created_date),
    ...contactLogs.map((l) => l.created_date),
    ...agreements.map((a) => a.sent_at),
    ...agreements.map((a) => a.signed_at),
    ...(claim?.internal_notes || []).map((n) => n.created_at),
  ].filter(Boolean).sort((a, b) => new Date(b) - new Date(a))[0];

  const stats = [
    { label: 'Interactions', value: interactions, icon: Phone, tone: 'text-info' },
    { label: 'Agreements sent', value: sentAgreements, icon: FileSignature, tone: 'text-status-new' },
    { label: 'Agreements signed', value: signedAgreements, icon: FileSignature, tone: 'text-success' },
    { label: 'Activities & notes', value: activities.length + noteCount, icon: ActivityIcon, tone: 'text-muted-foreground' },
  ];

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
          <div>
            <h3 className="font-display text-xl">Relationship status</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Every touchpoint with this claimant at a glance.
            </p>
          </div>
          {lastTs && (
            <div className="text-right">
              <div className="text-[11px] tracking-widest uppercase text-muted-foreground">Last activity</div>
              <div className="text-sm font-medium mt-0.5">{format(new Date(lastTs), 'MMM d, yyyy')}</div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="rounded-xl border border-border p-4 bg-muted/20">
                <div className={`flex items-center gap-1.5 text-[11px] tracking-widest uppercase ${s.tone}`}>
                  <Icon className="w-3.5 h-3.5" /> {s.label}
                </div>
                <div className="font-display text-3xl mt-2 tabular-nums">{s.value}</div>
              </div>
            );
          })}
        </div>
      </Card>

      <ClaimActivityTimeline claim={claim} />
    </div>
  );
}
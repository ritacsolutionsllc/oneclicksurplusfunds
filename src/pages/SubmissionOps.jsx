import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PackageStatusBadge, DeliveryStatusBadge, AckStatusBadge, ReceiptStatusBadge } from '@/components/submission/SubmissionStatusBadge';
import { SUBMISSION_METHOD_LABELS, DELIVERY_STATUS_LABELS, isException } from '@/lib/submissionEnums';
import { Package, Mail, AlertTriangle, CheckCircle2, Clock, RotateCcw, FileCheck, Inbox } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

function StatCard({ icon: Icon, label, value, color = 'text-primary', to }) {
  const content = (
    <Card className="p-4 flex items-center gap-4 hover-lift cursor-pointer">
      <div className={`p-2 rounded-lg bg-muted ${color}`}><Icon className="w-5 h-5" /></div>
      <div>
        <div className="text-2xl font-bold">{value ?? '—'}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </Card>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

function PacketRow({ p }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors flex-wrap">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <PackageStatusBadge status={p.package_status} />
          <DeliveryStatusBadge status={p.delivery_status} />
          {p.return_receipt_requested && <span className="text-[10px] bg-info-soft text-info px-1.5 py-0.5 rounded-full font-semibold">RR</span>}
        </div>
        <div className="text-sm font-medium mt-1">{p.packet_name || 'Packet'}</div>
        <div className="text-xs text-muted-foreground">
          {p.county_name}
          {p.tracking_number && <span className="ml-2 font-mono">{p.tracking_number}</span>}
          {p.sent_date && ` · Sent ${format(new Date(p.sent_date), 'MMM d')}`}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <AckStatusBadge status={p.acknowledgment_status} />
        <ReceiptStatusBadge status={p.receipt_status} />
        {p.claim_id && (
          <Link to={`/workspace/${p.claim_id}`} className="text-xs text-primary underline whitespace-nowrap">View Claim</Link>
        )}
      </div>
    </div>
  );
}

export default function SubmissionOps() {
  const { data: packets = [], isLoading } = useQuery({
    queryKey: ['all_submission_packets'],
    queryFn: () => base44.entities.SubmissionPacket.list('-created_date', 200),
  });

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const sentToday = packets.filter(p => p.sent_date === todayStr);
  const certifiedInTransit = packets.filter(p => ['certified_mail','certified_mail_return_receipt'].includes(p.submission_method) && ['mailed','accepted_by_carrier','in_transit','out_for_delivery'].includes(p.delivery_status));
  const deliveredAwaitingAck = packets.filter(p => p.delivery_status === 'delivered' && ['none','pending'].includes(p.acknowledgment_status));
  const receiptPending = packets.filter(p => p.receipt_status === 'return_receipt_requested');
  const exceptions = packets.filter(p => isException(p.delivery_status));
  const resubmissionsNeeded = packets.filter(p => p.package_status === 'resubmission_needed');
  const readyToMail = packets.filter(p => p.package_status === 'ready_to_send');
  const completed = packets.filter(p => p.package_status === 'completed');

  const QUEUES = {
    all: packets,
    ready: readyToMail,
    certified: certifiedInTransit,
    awaiting_ack: deliveredAwaitingAck,
    receipt_pending: receiptPending,
    exceptions,
    resubmission: resubmissionsNeeded,
    completed,
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="font-display text-2xl font-semibold flex items-center gap-2">
          <Package className="w-6 h-6 text-primary" /> Submission Ops
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Certified mail tracking, proof of mailing, county acknowledgment, and resubmission management.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Inbox} label="Ready to Mail" value={readyToMail.length} color="text-info" />
        <StatCard icon={Mail} label="Certified In Transit" value={certifiedInTransit.length} color="text-info" />
        <StatCard icon={Clock} label="Awaiting County Ack" value={deliveredAwaitingAck.length} color="text-warning" />
        <StatCard icon={FileCheck} label="Receipt Pending" value={receiptPending.length} color="text-warning" />
        <StatCard icon={AlertTriangle} label="Mail Exceptions" value={exceptions.length} color="text-critical" />
        <StatCard icon={RotateCcw} label="Resubmissions Needed" value={resubmissionsNeeded.length} color="text-critical" />
        <StatCard icon={Mail} label="Sent Today" value={sentToday.length} color="text-info" />
        <StatCard icon={CheckCircle2} label="Completed" value={completed.length} color="text-success" />
      </div>

      {/* Queues */}
      <Tabs defaultValue="all">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="all">All ({packets.length})</TabsTrigger>
          <TabsTrigger value="ready">Ready ({readyToMail.length})</TabsTrigger>
          <TabsTrigger value="certified">In Transit ({certifiedInTransit.length})</TabsTrigger>
          <TabsTrigger value="awaiting_ack">Awaiting Ack ({deliveredAwaitingAck.length})</TabsTrigger>
          <TabsTrigger value="receipt_pending">Receipt Pending ({receiptPending.length})</TabsTrigger>
          <TabsTrigger value="exceptions" className={exceptions.length > 0 ? 'text-critical' : ''}>Exceptions ({exceptions.length})</TabsTrigger>
          <TabsTrigger value="resubmission" className={resubmissionsNeeded.length > 0 ? 'text-critical' : ''}>Resubmit ({resubmissionsNeeded.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completed.length})</TabsTrigger>
        </TabsList>

        {Object.entries(QUEUES).map(([key, list]) => (
          <TabsContent key={key} value={key} className="mt-4">
            {isLoading ? (
              <div className="py-10 text-center text-muted-foreground text-sm">Loading…</div>
            ) : list.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground text-sm italic">No packets in this queue.</div>
            ) : (
              <div className="space-y-2">
                {list.map(p => <PacketRow key={p.id} p={p} />)}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
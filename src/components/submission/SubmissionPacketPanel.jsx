import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import MobileSelect from '@/components/common/MobileSelect';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PackageStatusBadge, DeliveryStatusBadge, AckStatusBadge, ReceiptStatusBadge } from './SubmissionStatusBadge';
import DeliveryTimeline from './DeliveryTimeline';
import MailingProofPanel from './MailingProofPanel';
import TrackingEventLogger from './TrackingEventLogger';
import CountyAcknowledgmentCard from './CountyAcknowledgmentCard';
import ResubmissionPanel from './ResubmissionPanel';
import { SUBMISSION_METHOD_LABELS, PACKAGE_STATUS_LABELS, DELIVERY_STATUS_LABELS, RECEIPT_STATUS_LABELS, ACK_STATUS_LABELS, isCertifiedMail, isException } from '@/lib/submissionEnums';
import { Package, Plus, AlertTriangle, Mail, FileCheck } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const METHOD_OPTIONS = Object.entries(SUBMISSION_METHOD_LABELS).map(([value, label]) => ({ value, label }));
const PKG_STATUS_OPTIONS = Object.entries(PACKAGE_STATUS_LABELS).map(([value, label]) => ({ value, label }));
const DELIVERY_OPTIONS = Object.entries(DELIVERY_STATUS_LABELS).map(([value, label]) => ({ value, label }));
const RECEIPT_OPTIONS = Object.entries(RECEIPT_STATUS_LABELS).map(([value, label]) => ({ value, label }));
const ACK_OPTIONS = Object.entries(ACK_STATUS_LABELS).map(([value, label]) => ({ value, label }));
const RR_TYPE_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'physical_green_card', label: 'Physical Green Card (PS 3811)' },
  { value: 'electronic', label: 'Electronic' },
  { value: 'unknown', label: 'Unknown' },
];

const BLANK_PACKET = {
  packet_name: 'Initial County Claim Packet',
  submission_method: 'certified_mail',
  package_status: 'draft',
  delivery_status: 'not_sent',
  receipt_status: 'none',
  acknowledgment_status: 'none',
  tracking_number: '',
  carrier_name: 'USPS',
  return_receipt_requested: false,
  return_receipt_type: 'none',
  sent_date: '',
  accepted_date: '',
  delivered_date: '',
  expected_delivery_date: '',
  expected_ack_date: '',
  destination_name: '',
  destination_department: '',
  destination_address: '',
  notes: '',
};

export default function SubmissionPacketPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(BLANK_PACKET);

  const { data: packets = [], isLoading } = useQuery({
    queryKey: ['submission_packets', claim.id],
    queryFn: () => base44.entities.SubmissionPacket.filter({ claim_id: claim.id }, '-created_date', 20),
    enabled: !!claim.id,
  });

  const selected = packets.find(p => p.id === selectedId) || packets[0] || null;

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.SubmissionPacket.create({
      ...data,
      claim_id: claim.id,
      county_slug: claim.county_slug,
      county_name: claim.county_name,
      state: claim.state,
      sent_by_user: user?.email,
    }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['submission_packets', claim.id] });
      setSelectedId(created.id);
      setShowCreate(false);
      setForm(BLANK_PACKET);
      toast.success('Submission packet created');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.SubmissionPacket.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['submission_packets', claim.id] }); toast.success('Updated'); },
  });

  const quickUpdate = (field, value) => {
    if (!selected) return;
    updateMutation.mutate({ id: selected.id, data: { [field]: value } });
  };

  const certifiedMail = selected && isCertifiedMail(selected.submission_method);
  const hasException = selected && isException(selected.delivery_status);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-display text-lg flex items-center gap-2">
          <Package className="w-4 h-4 text-primary" /> Submission Ops
          <span className="text-sm font-sans text-muted-foreground">({packets.length})</span>
        </h3>
        <Button size="sm" onClick={() => setShowCreate(v => !v)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> New Packet
        </Button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <Card className="p-5 space-y-4 border-primary/20">
          <h4 className="text-sm font-semibold">Create Submission Packet</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <Label className="text-xs">Packet Name</Label>
              <Input className="mt-1" value={form.packet_name} onChange={e => setForm(f => ({ ...f, packet_name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Submission Method</Label>
              <div className="mt-1">
                <MobileSelect value={form.submission_method} onValueChange={v => setForm(f => ({ ...f, submission_method: v }))} label="Method" options={METHOD_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Carrier</Label>
              <Input className="mt-1" value={form.carrier_name} onChange={e => setForm(f => ({ ...f, carrier_name: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <Label className="text-xs">Tracking Number (20–22 digits for USPS Certified)</Label>
              <Input className="mt-1" value={form.tracking_number} onChange={e => setForm(f => ({ ...f, tracking_number: e.target.value }))} placeholder="70211230000123456789" />
            </div>
            <div>
              <Label className="text-xs">Sent Date</Label>
              <Input type="date" className="mt-1" value={form.sent_date} onChange={e => setForm(f => ({ ...f, sent_date: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Destination Name</Label>
              <Input className="mt-1" value={form.destination_name} onChange={e => setForm(f => ({ ...f, destination_name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Destination Department</Label>
              <Input className="mt-1" value={form.destination_department} onChange={e => setForm(f => ({ ...f, destination_department: e.target.value }))} />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <Label className="text-xs">Mailing Address</Label>
              <Input className="mt-1" value={form.destination_address} onChange={e => setForm(f => ({ ...f, destination_address: e.target.value }))} />
            </div>
          </div>
          {isCertifiedMail(form.submission_method) && (
            <div className="p-3 rounded-lg bg-info-soft border border-info-soft space-y-2">
              <div className="text-xs font-semibold text-info flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Certified Mail Options</div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Switch checked={form.return_receipt_requested} onCheckedChange={v => setForm(f => ({ ...f, return_receipt_requested: v }))} />
                Return Receipt Requested
              </label>
              {form.return_receipt_requested && (
                <div className="w-64">
                  <Label className="text-xs">Receipt Type</Label>
                  <div className="mt-1">
                    <MobileSelect value={form.return_receipt_type} onValueChange={v => setForm(f => ({ ...f, return_receipt_type: v }))} label="Receipt Type" options={RR_TYPE_OPTIONS} />
                  </div>
                </div>
              )}
            </div>
          )}
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea rows={2} className="mt-1" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending || !form.packet_name}>Create Packet</Button>
            <Button size="sm" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      {/* Packet Selector */}
      {packets.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {packets.map(p => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${selectedId === p.id || (!selectedId && p === packets[0]) ? 'border-primary bg-primary/10 text-primary font-semibold' : 'border-border hover:bg-muted'}`}
            >
              {p.packet_name || 'Packet'}
              {p.is_resubmission && ' (Resubmission)'}
            </button>
          ))}
        </div>
      )}

      {isLoading && <div className="py-8 text-center text-muted-foreground text-sm">Loading…</div>}
      {!isLoading && packets.length === 0 && !showCreate && (
        <div className="py-10 text-center text-muted-foreground text-sm italic">No submission packets yet. Create one to start tracking certified mail.</div>
      )}

      {/* Selected Packet Detail */}
      {selected && (
        <div className="space-y-4">
          {/* Status Row */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <PackageStatusBadge status={selected.package_status} />
              <DeliveryStatusBadge status={selected.delivery_status} />
              <ReceiptStatusBadge status={selected.receipt_status} />
              <AckStatusBadge status={selected.acknowledgment_status} />
              {certifiedMail && (
                <span className="text-[10px] font-semibold bg-info-soft text-info px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Mail className="w-2.5 h-2.5" /> Certified Mail
                </span>
              )}
              {selected.return_receipt_requested && (
                <span className="text-[10px] font-semibold bg-new-soft text-status-new px-2 py-0.5 rounded-full">Return Receipt</span>
              )}
            </div>

            {hasException && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-critical-soft border border-critical/20 text-sm text-critical font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Exception: {DELIVERY_STATUS_LABELS[selected.delivery_status]}. Review tracking and take action.
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              {selected.tracking_number && (
                <div>
                  <div className="text-xs text-muted-foreground">Tracking #</div>
                  <div className="font-mono font-semibold">{selected.tracking_number}</div>
                </div>
              )}
              {selected.carrier_name && (
                <div>
                  <div className="text-xs text-muted-foreground">Carrier</div>
                  <div>{selected.carrier_name}</div>
                </div>
              )}
              {selected.sent_date && (
                <div>
                  <div className="text-xs text-muted-foreground">Sent</div>
                  <div>{format(new Date(selected.sent_date), 'MMM d, yyyy')}</div>
                </div>
              )}
              {selected.accepted_date && (
                <div>
                  <div className="text-xs text-muted-foreground">Accepted</div>
                  <div>{format(new Date(selected.accepted_date), 'MMM d, yyyy')}</div>
                </div>
              )}
              {selected.delivered_date && (
                <div>
                  <div className="text-xs text-muted-foreground">Delivered</div>
                  <div>{format(new Date(selected.delivered_date), 'MMM d, yyyy')}</div>
                </div>
              )}
              {selected.destination_name && (
                <div>
                  <div className="text-xs text-muted-foreground">Destination</div>
                  <div>{selected.destination_name}{selected.destination_department && ` — ${selected.destination_department}`}</div>
                </div>
              )}
            </div>

            {/* Quick Status Updates */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border">
              <div>
                <Label className="text-xs">Package Status</Label>
                <div className="mt-1">
                  <MobileSelect value={selected.package_status} onValueChange={v => quickUpdate('package_status', v)} label="Package Status" options={PKG_STATUS_OPTIONS} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Delivery Status</Label>
                <div className="mt-1">
                  <MobileSelect value={selected.delivery_status} onValueChange={v => quickUpdate('delivery_status', v)} label="Delivery Status" options={DELIVERY_OPTIONS} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Receipt Status</Label>
                <div className="mt-1">
                  <MobileSelect value={selected.receipt_status} onValueChange={v => quickUpdate('receipt_status', v)} label="Receipt Status" options={RECEIPT_OPTIONS} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Ack Status</Label>
                <div className="mt-1">
                  <MobileSelect value={selected.acknowledgment_status} onValueChange={v => quickUpdate('acknowledgment_status', v)} label="Ack Status" options={ACK_OPTIONS} />
                </div>
              </div>
            </div>
          </Card>

          {/* Sub-tabs */}
          <Tabs defaultValue="timeline">
            <TabsList className="flex-wrap h-auto gap-1">
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="proof">Proof Files</TabsTrigger>
              <TabsTrigger value="ack">County Ack</TabsTrigger>
              <TabsTrigger value="resubmission">Resubmission</TabsTrigger>
            </TabsList>

            <TabsContent value="timeline" className="mt-4 space-y-3">
              <TrackingEventLogger packet={selected} onLogged={() => qc.invalidateQueries({ queryKey: ['submission_packets', claim.id] })} />
              <DeliveryTimeline packetId={selected.id} />
            </TabsContent>

            <TabsContent value="proof" className="mt-4">
              <Card className="p-4">
                <MailingProofPanel packet={selected} />
              </Card>
            </TabsContent>

            <TabsContent value="ack" className="mt-4">
              <CountyAcknowledgmentCard packet={selected} />
            </TabsContent>

            <TabsContent value="resubmission" className="mt-4">
              <ResubmissionPanel packet={selected} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
}
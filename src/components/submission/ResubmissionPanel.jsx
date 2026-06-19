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
import { RESUBMISSION_REASON_LABELS } from '@/lib/submissionEnums';
import { RotateCcw, AlertTriangle, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const REASON_OPTIONS = Object.entries(RESUBMISSION_REASON_LABELS).map(([value, label]) => ({ value, label }));

export default function ResubmissionPanel({ packet }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    resubmission_reason: 'unknown',
    requested_by_county: false,
    request_date: new Date().toISOString().slice(0, 10),
    cure_deadline: '',
    correction_summary: '',
    replacement_packet_generated: false,
    notes: '',
  });

  const { data: records = [] } = useQuery({
    queryKey: ['resubmissions', packet?.id],
    queryFn: () => base44.entities.ResubmissionRecord.filter({ original_packet_id: packet.id }, '-created_date', 20),
    enabled: !!packet?.id,
  });

  const saveMutation = useMutation({
    mutationFn: (data) => base44.entities.ResubmissionRecord.create({
      ...data,
      original_packet_id: packet.id,
      claim_id: packet.claim_id,
      county_name: packet.county_name,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resubmissions', packet.id] });
      setShowForm(false);
      setForm({ resubmission_reason: 'unknown', requested_by_county: false, request_date: new Date().toISOString().slice(0, 10), cure_deadline: '', correction_summary: '', replacement_packet_generated: false, notes: '' });
      toast.success('Resubmission record created');
    },
  });

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold flex items-center gap-2"><RotateCcw className="w-4 h-4 text-critical" /> Resubmission History</h4>
        <Button size="sm" variant="outline" onClick={() => setShowForm(v => !v)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> New Resubmission
        </Button>
      </div>

      {packet?.package_status === 'resubmission_needed' && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-critical-soft border border-critical/20 text-sm text-critical font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          This packet requires resubmission. Create a record below.
        </div>
      )}

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Reason</Label>
              <div className="mt-1">
                <MobileSelect value={form.resubmission_reason} onValueChange={v => setForm(f => ({ ...f, resubmission_reason: v }))} label="Reason" options={REASON_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Request Date</Label>
              <Input type="date" className="mt-1" value={form.request_date} onChange={e => setForm(f => ({ ...f, request_date: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Cure Deadline</Label>
              <Input type="date" className="mt-1" value={form.cure_deadline} onChange={e => setForm(f => ({ ...f, cure_deadline: e.target.value }))} />
            </div>
          </div>
          <div>
            <Label className="text-xs">Correction Summary</Label>
            <Textarea rows={2} className="mt-1" value={form.correction_summary} onChange={e => setForm(f => ({ ...f, correction_summary: e.target.value }))} placeholder="What needs to be corrected?" />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={form.requested_by_county} onCheckedChange={v => setForm(f => ({ ...f, requested_by_county: v }))} />
              Requested by County
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={form.replacement_packet_generated} onCheckedChange={v => setForm(f => ({ ...f, replacement_packet_generated: v }))} />
              Replacement Packet Generated
            </label>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>Create Record</Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {records.length === 0 ? (
        <div className="py-3 text-center text-muted-foreground text-sm italic">No resubmission history.</div>
      ) : (
        <div className="space-y-2">
          {records.map(r => (
            <div key={r.id} className="p-3 rounded-lg border border-border bg-card space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-semibold bg-critical-soft text-critical px-2 py-0.5 rounded-full uppercase tracking-wider">
                  {RESUBMISSION_REASON_LABELS[r.resubmission_reason] || r.resubmission_reason}
                </span>
                {r.requested_by_county && <span className="text-[10px] font-semibold bg-warning-soft text-warning px-2 py-0.5 rounded-full">County Requested</span>}
                {r.resolved && <span className="text-[10px] font-semibold bg-success-soft text-success px-2 py-0.5 rounded-full">Resolved</span>}
              </div>
              {r.correction_summary && <div className="text-sm">{r.correction_summary}</div>}
              {r.cure_deadline && <div className="text-xs text-critical font-medium">Cure by: {format(new Date(r.cure_deadline), 'MMM d, yyyy')}</div>}
              <div className="text-xs text-muted-foreground">
                {r.request_date && format(new Date(r.request_date), 'MMM d, yyyy')}
                {r.replacement_packet_generated && ' · Replacement generated'}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
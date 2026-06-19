import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { toast } from 'sonner';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const DEADLINE_SOURCES = [
  { value: 'county_rules', label: 'County Rules' },
  { value: 'statute', label: 'Statute' },
  { value: 'county_notice', label: 'County Notice' },
  { value: 'staff_entered', label: 'Staff Entered' },
  { value: 'unknown', label: 'Unknown / Pending Confirmation' },
];

const SUBMISSION_STATUSES = [
  { value: 'not_submitted', label: 'Not Submitted' },
  { value: 'ready_to_submit', label: 'Ready to Submit' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'deficiency', label: 'Deficiency' },
  { value: 'approved', label: 'Approved' },
  { value: 'denied', label: 'Denied' },
  { value: 'paid', label: 'Paid' },
];

export default function ClaimSubmissionDetails({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();

  const mutation = useMutation({
    mutationFn: (data) => base44.entities.Claim.update(claim.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim', claim.id] });
      toast.success('Saved');
    },
  });

  const save = (field, value) => {
    if ((claim[field] ?? '') === (value ?? '')) return;
    mutation.mutate({ [field]: value });
  };

  return (
    <Card className="p-6 space-y-5">
      <h3 className="font-display text-xl">Filing & Deadline Details</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Claim Reference #</Label>
          <Input className="mt-1.5" defaultValue={claim.claim_ref || ''} onBlur={e => save('claim_ref', e.target.value)} placeholder="Internal ref number" />
        </div>
        <div>
          <Label>Court Case #</Label>
          <Input className="mt-1.5" defaultValue={claim.court_case_num || ''} onBlur={e => save('court_case_num', e.target.value)} />
        </div>
        <div>
          <Label>Sale Date</Label>
          <Input type="date" className="mt-1.5" defaultValue={claim.sale_date || ''} onBlur={e => save('sale_date', e.target.value || null)} />
        </div>
        <div>
          <Label>Deed Recording Date</Label>
          <Input type="date" className="mt-1.5" defaultValue={claim.deed_recording_date || ''} onBlur={e => save('deed_recording_date', e.target.value || null)} />
        </div>
        <div>
          <Label>Notice Mailing Date</Label>
          <Input type="date" className="mt-1.5" defaultValue={claim.notice_mailing_date || ''} onBlur={e => save('notice_mailing_date', e.target.value || null)} />
        </div>
        <div>
          <Label>Filed Date</Label>
          <Input type="date" className="mt-1.5" defaultValue={claim.filed_date || ''} onBlur={e => save('filed_date', e.target.value || null)} />
        </div>
        <div>
          <Label>Claim Deadline</Label>
          <Input type="date" className="mt-1.5" defaultValue={claim.deadline_date || ''} onBlur={e => save('deadline_date', e.target.value || null)} />
        </div>
        <div>
          <Label>Deadline Source</Label>
          <div className="mt-1.5">
            <MobileSelect value={claim.deadline_source || 'unknown'} onValueChange={v => save('deadline_source', v)} label="Deadline source" options={DEADLINE_SOURCES} />
          </div>
        </div>
        <div>
          <Label>Next Follow-up Date</Label>
          <Input type="date" className="mt-1.5" defaultValue={claim.next_followup_date || ''} onBlur={e => save('next_followup_date', e.target.value || null)} />
        </div>
        <div>
          <Label>Submission Status</Label>
          <div className="mt-1.5">
            <MobileSelect value={claim.submission_status || 'not_submitted'} onValueChange={v => save('submission_status', v)} label="Submission status" options={SUBMISSION_STATUSES} />
          </div>
        </div>
        <div>
          <Label>Assigned Case Manager</Label>
          <Input className="mt-1.5" defaultValue={claim.assigned_to || ''} onBlur={e => save('assigned_to', e.target.value)} placeholder="staff@email.com" />
        </div>
        <div>
          <Label>APN / Parcel Number</Label>
          <Input className="mt-1.5" defaultValue={claim.apn || ''} onBlur={e => save('apn', e.target.value)} />
        </div>
      </div>

      {claim.county_process_notes && (
        <div className="rounded-lg bg-info-soft/40 border border-info-soft p-4">
          <div className="text-xs font-semibold text-info mb-1 uppercase tracking-wider">County Process Notes</div>
          <div className="text-sm text-foreground/80 whitespace-pre-line">{claim.county_process_notes}</div>
        </div>
      )}

      <div>
        <Label>County Process Notes (internal)</Label>
        <Textarea
          className="mt-1.5"
          rows={3}
          defaultValue={claim.county_process_notes || ''}
          onBlur={e => save('county_process_notes', e.target.value)}
          placeholder="County-specific timing notes, processing quirks, noticed patterns…"
        />
      </div>
    </Card>
  );
}
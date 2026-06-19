import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save } from 'lucide-react';
import { VERIFICATION_STATUS_LABELS, CONFIDENCE_LABELS, VERIFICATION_METHOD_LABELS } from '@/lib/formLibraryEnums';

const EMPTY = {
  verification_status: 'pending_review',
  confidence_level: 'medium',
  verification_method: 'manual_official_site_review',
  findings_summary: '',
  broken_reason: '',
  verified_by: '',
  review_due_at: '',
  notes: '',
};

export default function FormVerificationForm({ countyFormId, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({ ...EMPTY, county_form_id: countyFormId, verified_at: new Date().toISOString() });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="font-semibold text-sm">Log Verification</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Verification Status *</Label>
          <Select value={form.verification_status} onValueChange={v => set('verification_status', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(VERIFICATION_STATUS_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Confidence Level</Label>
          <Select value={form.confidence_level} onValueChange={v => set('confidence_level', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(CONFIDENCE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label>Verification Method</Label>
          <Select value={form.verification_method} onValueChange={v => set('verification_method', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(VERIFICATION_METHOD_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Verified By</Label>
          <Input className="mt-1" value={form.verified_by} onChange={e => set('verified_by', e.target.value)} placeholder="Staff name or email" />
        </div>
        <div>
          <Label>Review Due At</Label>
          <Input type="date" className="mt-1" value={form.review_due_at} onChange={e => set('review_due_at', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label>Findings Summary</Label>
          <Textarea className="mt-1" rows={3} value={form.findings_summary} onChange={e => set('findings_summary', e.target.value)} placeholder="Describe what was verified, what was found, any concerns…" />
        </div>
        <div className="sm:col-span-2">
          <Label>Broken / Issue Notes (if applicable)</Label>
          <Input className="mt-1" value={form.broken_reason} onChange={e => set('broken_reason', e.target.value)} placeholder="e.g. 404 on PDF, county changed form numbering" />
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => onSave(form)} disabled={isSaving}>
          <Save className="w-3.5 h-3.5 mr-1.5" />{isSaving ? 'Saving…' : 'Log Verification'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
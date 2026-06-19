import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { DEADLINE_TRIGGER_LABELS } from '@/lib/ruleEngineEnums';

export default function DeadlineRuleForm({ rule, ruleSetId, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({
    deadline_name: '',
    trigger_type: 'tax_deed_recording_date',
    trigger_offset_days: 365,
    filing_window_type: 'received',
    deadline_description: '',
    warning_threshold_days: 30,
    critical_threshold_days: 7,
    active: true,
    notes: '',
    source_reference: '',
  });

  useEffect(() => { if (rule) setForm({ ...rule }); }, [rule]);

  const handleSave = () => onSave({ ...form, rule_set_id: ruleSetId });

  return (
    <div className="space-y-4">
      <div>
        <Label>Deadline Name *</Label>
        <Input className="mt-1" value={form.deadline_name} onChange={e => setForm(f => ({ ...f, deadline_name: e.target.value }))} placeholder="e.g. CA 1-Year Tax Deed Recording Deadline" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Trigger Type</Label>
          <Select value={form.trigger_type} onValueChange={v => setForm(f => ({ ...f, trigger_type: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(DEADLINE_TRIGGER_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Offset Days</Label>
          <Input type="number" className="mt-1" value={form.trigger_offset_days} onChange={e => setForm(f => ({ ...f, trigger_offset_days: parseInt(e.target.value) || 0 }))} />
        </div>
        <div>
          <Label>Filing Window Type</Label>
          <Select value={form.filing_window_type} onValueChange={v => setForm(f => ({ ...f, filing_window_type: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="received">Must be Received</SelectItem>
              <SelectItem value="postmark">Must be Postmarked</SelectItem>
              <SelectItem value="filed">Must be Filed</SelectItem>
              <SelectItem value="unknown">Unknown</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Warning Threshold (days before)</Label>
          <Input type="number" className="mt-1" value={form.warning_threshold_days} onChange={e => setForm(f => ({ ...f, warning_threshold_days: parseInt(e.target.value) || 30 }))} />
        </div>
        <div>
          <Label>Critical Threshold (days before)</Label>
          <Input type="number" className="mt-1" value={form.critical_threshold_days} onChange={e => setForm(f => ({ ...f, critical_threshold_days: parseInt(e.target.value) || 7 }))} />
        </div>
        <div className="flex items-center gap-3 pt-5">
          <Switch checked={form.active} onCheckedChange={v => setForm(f => ({ ...f, active: v }))} />
          <Label>Active</Label>
        </div>
      </div>
      <div>
        <Label>Deadline Description *</Label>
        <Textarea className="mt-1" rows={2} value={form.deadline_description} onChange={e => setForm(f => ({ ...f, deadline_description: e.target.value }))} placeholder="e.g. Claim must be filed within one year of the date the tax deed was recorded." />
      </div>
      <div>
        <Label>Source Reference</Label>
        <Input className="mt-1" value={form.source_reference || ''} onChange={e => setForm(f => ({ ...f, source_reference: e.target.value }))} placeholder="Statute citation or URL" />
      </div>
      <div>
        <Label>Notes</Label>
        <Textarea className="mt-1" rows={2} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>
      <div className="flex gap-2 pt-2">
        <Button onClick={handleSave} disabled={isSaving || !form.deadline_name || !form.deadline_description}>
          {isSaving ? 'Saving…' : rule?.id ? 'Update Deadline' : 'Add Deadline Rule'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save } from 'lucide-react';
import { EVIDENCE_TYPE_LABELS, CONFIDENCE_LABELS } from '@/lib/formLibraryEnums';

const EMPTY = {
  evidence_type: 'rule_support',
  quoted_excerpt: '',
  page_reference: '',
  evidence_summary: '',
  confidence_level: 'medium',
  verified_by: '',
  notes: '',
};

export default function RuleEvidenceForm({ countyFormId, ruleSetId, requirementRuleId, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({
    ...EMPTY,
    county_form_id: countyFormId,
    rule_set_id: ruleSetId || '',
    requirement_rule_id: requirementRuleId || '',
    verified_at: new Date().toISOString(),
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="font-semibold text-sm">Add Rule Evidence</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Evidence Type *</Label>
          <Select value={form.evidence_type} onValueChange={v => set('evidence_type', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(EVIDENCE_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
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
          <Label>Evidence Summary</Label>
          <Input className="mt-1" value={form.evidence_summary} onChange={e => set('evidence_summary', e.target.value)} placeholder="Short description of what this evidence proves" />
        </div>
        <div className="sm:col-span-2">
          <Label>Quoted Excerpt</Label>
          <Textarea className="mt-1" rows={3} value={form.quoted_excerpt} onChange={e => set('quoted_excerpt', e.target.value)} placeholder="Direct quote from the source document…" />
        </div>
        <div>
          <Label>Page / Section Reference</Label>
          <Input className="mt-1" value={form.page_reference} onChange={e => set('page_reference', e.target.value)} placeholder="e.g. Page 2, Section 4(b)" />
        </div>
        <div>
          <Label>Verified By</Label>
          <Input className="mt-1" value={form.verified_by} onChange={e => set('verified_by', e.target.value)} placeholder="Staff name or email" />
        </div>
        <div className="sm:col-span-2">
          <Label>Notes</Label>
          <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} />
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => onSave(form)} disabled={isSaving}>
          <Save className="w-3.5 h-3.5 mr-1.5" />{isSaving ? 'Saving…' : 'Save Evidence'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
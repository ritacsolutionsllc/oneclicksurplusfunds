import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import { Save, ChevronLeft } from 'lucide-react';
import {
  FORM_CATEGORY_LABELS, FORM_STATUS_LABELS, VERIFICATION_STATUS_LABELS,
  CONFIDENCE_LABELS, REVISION_DATE_TYPE_LABELS
} from '@/lib/formLibraryEnums';

const CLAIM_TYPES = ['tax_sale_excess_proceeds','tax_deed_surplus','foreclosure_surplus','unclaimed_funds_other'];
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];

const EMPTY = {
  form_name: '',
  form_category: 'claim_form',
  claim_type: 'tax_sale_excess_proceeds',
  county_name: '',
  county_slug: '',
  state: 'CA',
  official_use_case: '',
  current_form_status: 'candidate',
  current_verification_status: 'unverified',
  confidence_level: 'low',
  current_revision_label: '',
  revision_date: '',
  revision_date_type: 'unknown',
  effective_notes: '',
  source_of_truth_notes: '',
  stale_review_flag: false,
  packet_export_ready: false,
  active: true,
  notes: '',
};

export default function FormRecordForm({ record, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({ ...EMPTY, ...record });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <Card className="p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div className="font-semibold">{form.id ? 'Edit Form Record' : 'New Form Record'}</div>
        <Button variant="ghost" size="sm" onClick={onCancel}><ChevronLeft className="w-4 h-4" /></Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Label>Form Name *</Label>
          <Input className="mt-1" value={form.form_name} onChange={e => set('form_name', e.target.value)} placeholder="e.g. Claim for Excess Proceeds" />
        </div>
        <div>
          <Label>Form Category *</Label>
          <Select value={form.form_category} onValueChange={v => set('form_category', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(FORM_CATEGORY_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Claim Type</Label>
          <Select value={form.claim_type} onValueChange={v => set('claim_type', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{CLAIM_TYPES.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g,' ')}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>State</Label>
          <Select value={form.state} onValueChange={v => set('state', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{US_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>County Name</Label>
          <Input className="mt-1" value={form.county_name} onChange={e => set('county_name', e.target.value)} placeholder="e.g. Sacramento County" />
        </div>
        <div>
          <Label>County Slug</Label>
          <Input className="mt-1" value={form.county_slug} onChange={e => set('county_slug', e.target.value)} placeholder="e.g. sacramento-ca" />
        </div>
        <div className="sm:col-span-2">
          <Label>Official Use Case</Label>
          <Input className="mt-1" value={form.official_use_case} onChange={e => set('official_use_case', e.target.value)} placeholder="Purpose / use of this form" />
        </div>

        <div>
          <Label>Form Status</Label>
          <Select value={form.current_form_status} onValueChange={v => set('current_form_status', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(FORM_STATUS_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Verification Status</Label>
          <Select value={form.current_verification_status} onValueChange={v => set('current_verification_status', v)}>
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
        <div>
          <Label>Current Revision Label</Label>
          <Input className="mt-1" value={form.current_revision_label} onChange={e => set('current_revision_label', e.target.value)} placeholder="e.g. May 2025 Rev." />
        </div>
        <div>
          <Label>Revision Date</Label>
          <Input type="date" className="mt-1" value={form.revision_date} onChange={e => set('revision_date', e.target.value)} />
        </div>
        <div>
          <Label>Revision Date Type</Label>
          <Select value={form.revision_date_type} onValueChange={v => set('revision_date_type', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(REVISION_DATE_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Last Reviewed At</Label>
          <Input type="date" className="mt-1" value={form.last_reviewed_at || ''} onChange={e => set('last_reviewed_at', e.target.value)} />
        </div>
        <div>
          <Label>Review Due At</Label>
          <Input type="date" className="mt-1" value={form.review_due_at || ''} onChange={e => set('review_due_at', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label>Source of Truth Notes</Label>
          <Textarea className="mt-1" rows={2} value={form.source_of_truth_notes} onChange={e => set('source_of_truth_notes', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label>Effective Notes</Label>
          <Textarea className="mt-1" rows={2} value={form.effective_notes} onChange={e => set('effective_notes', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label>Notes</Label>
          <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} />
        </div>

        <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            ['active', 'Active'],
            ['stale_review_flag', 'Stale / Needs Review'],
            ['packet_export_ready', 'Packet Export Ready'],
          ].map(([key, lbl]) => (
            <div key={key} className="flex items-center gap-2">
              <Switch checked={!!form[key]} onCheckedChange={v => set(key, v)} />
              <Label className="text-sm">{lbl}</Label>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <Button onClick={() => onSave(form)} disabled={isSaving || !form.form_name}>
          <Save className="w-3.5 h-3.5 mr-1.5" />{isSaving ? 'Saving…' : form.id ? 'Save Changes' : 'Create Record'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </Card>
  );
}
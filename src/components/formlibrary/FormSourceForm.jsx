import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Save } from 'lucide-react';
import { SOURCE_TYPE_LABELS, ACCESS_STATUS_LABELS } from '@/lib/formLibraryEnums';

const EMPTY = {
  source_type: 'official_county_page',
  source_title: '',
  source_url: '',
  direct_file_url: '',
  source_domain: '',
  access_status: 'unknown',
  source_page_last_updated_text: '',
  source_file_revision_text: '',
  is_preferred: false,
  notes: '',
};

export default function FormSourceForm({ source, countyFormId, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({ ...EMPTY, county_form_id: countyFormId, ...source });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="font-semibold text-sm">{source?.id ? 'Edit Source' : 'Add Source Record'}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Source Type *</Label>
          <Select value={form.source_type} onValueChange={v => set('source_type', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(SOURCE_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Access Status</Label>
          <Select value={form.access_status} onValueChange={v => set('access_status', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(ACCESS_STATUS_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label>Source Title</Label>
          <Input className="mt-1" value={form.source_title} onChange={e => set('source_title', e.target.value)} placeholder="e.g. Sacramento County Tax Sales — Excess Proceeds" />
        </div>
        <div className="sm:col-span-2">
          <Label>Source / Landing Page URL</Label>
          <Input className="mt-1" value={form.source_url} onChange={e => set('source_url', e.target.value)} placeholder="https://..." />
        </div>
        <div className="sm:col-span-2">
          <Label>Direct File URL (PDF)</Label>
          <Input className="mt-1" value={form.direct_file_url} onChange={e => set('direct_file_url', e.target.value)} placeholder="https://...pdf" />
        </div>
        <div>
          <Label>Source Domain</Label>
          <Input className="mt-1" value={form.source_domain} onChange={e => set('source_domain', e.target.value)} placeholder="e.g. saccounty.gov" />
        </div>
        <div>
          <Label>Page Last Updated Text</Label>
          <Input className="mt-1" value={form.source_page_last_updated_text} onChange={e => set('source_page_last_updated_text', e.target.value)} placeholder="e.g. Updated May 2025" />
        </div>
        <div className="sm:col-span-2">
          <Label>File Revision Text</Label>
          <Input className="mt-1" value={form.source_file_revision_text} onChange={e => set('source_file_revision_text', e.target.value)} placeholder="e.g. Rev. 05/2025 (from filename or footer)" />
        </div>
        <div>
          <Label>Source Page Last Seen</Label>
          <Input type="date" className="mt-1" value={form.source_page_last_seen_at || ''} onChange={e => set('source_page_last_seen_at', e.target.value)} />
        </div>
        <div>
          <Label>File Last Seen</Label>
          <Input type="date" className="mt-1" value={form.source_file_last_seen_at || ''} onChange={e => set('source_file_last_seen_at', e.target.value)} />
        </div>
        <div>
          <Label>Checksum / Fingerprint</Label>
          <Input className="mt-1" value={form.checksum_or_fingerprint || ''} onChange={e => set('checksum_or_fingerprint', e.target.value)} placeholder="MD5 or SHA hash" />
        </div>
        <div>
          <Label>HTTP Status</Label>
          <Input type="number" className="mt-1" value={form.http_status || ''} onChange={e => set('http_status', parseInt(e.target.value) || null)} placeholder="200" />
        </div>
        <div className="sm:col-span-2">
          <Label>Notes</Label>
          <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={!!form.is_preferred} onCheckedChange={v => set('is_preferred', v)} />
          <Label>Mark as Preferred Source</Label>
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => onSave(form)} disabled={isSaving}>
          <Save className="w-3.5 h-3.5 mr-1.5" />{isSaving ? 'Saving…' : 'Save Source'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
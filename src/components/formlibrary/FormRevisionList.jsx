import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Plus, Save, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { REVISION_DATE_TYPE_LABELS } from '@/lib/formLibraryEnums';

const EMPTY = {
  revision_label: '',
  revision_date: '',
  revision_date_type: 'unknown',
  is_current: false,
  detected_change_summary: '',
  archived_copy_url: '',
  notes: '',
};

export default function FormRevisionList({ countyFormId }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY, county_form_id: countyFormId });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const { data: revisions = [] } = useQuery({
    queryKey: ['form_revisions', countyFormId],
    queryFn: () => base44.entities.FormRevisionRecord.filter({ county_form_id: countyFormId }),
  });

  const save = useMutation({
    mutationFn: (data) => data.id ? base44.entities.FormRevisionRecord.update(data.id, data) : base44.entities.FormRevisionRecord.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['form_revisions', countyFormId] }); setShowForm(false); setForm({ ...EMPTY, county_form_id: countyFormId }); toast.success('Revision saved'); },
  });

  const sorted = [...revisions].sort((a, b) => (b.revision_date || '').localeCompare(a.revision_date || ''));

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <div className="text-sm font-medium">{revisions.length} revision record{revisions.length !== 1 ? 's' : ''}</div>
        <Button size="sm" onClick={() => setShowForm(true)}><Plus className="w-3.5 h-3.5 mr-1.5" />Add Revision</Button>
      </div>

      {showForm && (
        <Card className="p-4 space-y-4">
          <div className="font-semibold text-sm">New Revision Record</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Revision Label *</Label>
              <Input className="mt-1" value={form.revision_label} onChange={e => set('revision_label', e.target.value)} placeholder="e.g. May 2025 Rev." />
            </div>
            <div>
              <Label>Revision Date</Label>
              <Input type="date" className="mt-1" value={form.revision_date} onChange={e => set('revision_date', e.target.value)} />
            </div>
            <div>
              <Label>Date Type</Label>
              <Select value={form.revision_date_type} onValueChange={v => set('revision_date_type', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(REVISION_DATE_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Archived Copy URL</Label>
              <Input className="mt-1" value={form.archived_copy_url} onChange={e => set('archived_copy_url', e.target.value)} placeholder="https://…" />
            </div>
            <div className="sm:col-span-2">
              <Label>Detected Change Summary</Label>
              <Textarea className="mt-1" rows={2} value={form.detected_change_summary} onChange={e => set('detected_change_summary', e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={!!form.is_current} onCheckedChange={v => set('is_current', v)} />
              <Label>Current Revision</Label>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => save.mutate(form)} disabled={save.isPending}>
              <Save className="w-3.5 h-3.5 mr-1.5" />{save.isPending ? 'Saving…' : 'Save Revision'}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      {sorted.length === 0 && !showForm ? (
        <div className="text-center py-8 text-muted-foreground text-sm">No revision records yet.</div>
      ) : sorted.map(r => (
        <Card key={r.id} className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm">{r.revision_label}</span>
                {r.is_current && <Badge className="text-[10px] bg-green-100 text-green-800">Current</Badge>}
                <Badge variant="outline" className="text-[10px]">{REVISION_DATE_TYPE_LABELS[r.revision_date_type]}</Badge>
              </div>
              {r.revision_date && <div className="text-xs text-muted-foreground">Date: {r.revision_date}</div>}
              {r.detected_change_summary && <div className="text-xs text-muted-foreground mt-1">{r.detected_change_summary}</div>}
              {r.archived_copy_url && (
                <a href={r.archived_copy_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 mt-1 hover:underline">
                  <ExternalLink className="w-3 h-3" />Archived copy
                </a>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
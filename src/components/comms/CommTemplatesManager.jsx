import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import MobileSelect from '@/components/common/MobileSelect';
import { ChannelBadge } from './CommsBadge';
import { Plus, Edit2, Trash2, Eye, Search, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { COMM_TEMPLATE_SEEDS } from '@/lib/commTemplateSeeds';
// resolveMergeFields sourced from commsEnums via commTemplateSeeds re-export

const CATEGORY_OPTIONS = [
  { value: 'welcome_intake', label: 'Welcome / Intake' },
  { value: 'document_request', label: 'Document Request' },
  { value: 'missing_docs_reminder', label: 'Missing Docs Reminder' },
  { value: 'packet_ready', label: 'Packet Ready' },
  { value: 'signature_needed', label: 'Signature Needed' },
  { value: 'packet_submitted', label: 'Packet Submitted' },
  { value: 'county_followup_update', label: 'County Follow-up Update' },
  { value: 'deficiency_notice', label: 'Deficiency Notice' },
  { value: 'additional_docs_needed', label: 'Additional Docs Needed' },
  { value: 'approval_update', label: 'Approval Update' },
  { value: 'payment_pending', label: 'Payment Pending' },
  { value: 'payment_received', label: 'Payment Received' },
  { value: 'stale_claim_reminder', label: 'Stale Claim Reminder' },
  { value: 'no_response_followup', label: 'No Response Follow-up' },
  { value: 'escalation_notice', label: 'Escalation Notice' },
  { value: 'county_submission_cover', label: 'County Submission Cover' },
  { value: 'county_deficiency_response', label: 'County Deficiency Response' },
  { value: 'county_status_request', label: 'County Status Request' },
  { value: 'county_payment_followup', label: 'County Payment Follow-up' },
  { value: 'internal_ops_note', label: 'Internal Ops Note' },
];

const CHANNEL_OPTIONS = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'internal_note', label: 'Internal Note' },
  { value: 'mail', label: 'Mail' },
];

const AUDIENCE_OPTIONS = [
  { value: 'claimant', label: 'Claimant' },
  { value: 'county', label: 'County' },
  { value: 'internal', label: 'Internal' },
];

const BLANK_FORM = {
  name: '', category: 'document_request', audience: 'claimant', channel: 'email',
  subject: '', body: '', requires_human_review: false, is_active: true, notes: '',
};

export default function CommTemplatesManager() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [showForm, setShowForm] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['comm_templates'],
    queryFn: () => base44.entities.CommTemplate.list('-created_date', 100),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editingId
      ? base44.entities.CommTemplate.update(editingId, data)
      : base44.entities.CommTemplate.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comm_templates'] });
      setForm(BLANK_FORM);
      setEditingId(null);
      setShowForm(false);
      toast.success(editingId ? 'Template updated' : 'Template created');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CommTemplate.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comm_templates'] });
      toast.success('Template deleted');
    },
  });

  const handleSeedTemplates = async () => {
    setSeeding(true);
    try {
      for (const seed of COMM_TEMPLATE_SEEDS) {
        await base44.entities.CommTemplate.create(seed);
      }
      qc.invalidateQueries({ queryKey: ['comm_templates'] });
      toast.success(`${COMM_TEMPLATE_SEEDS.length} templates loaded`);
    } catch {
      toast.error('Could not seed templates');
    } finally {
      setSeeding(false);
    }
  };

  const startEdit = (t) => {
    setForm({ name: t.name, category: t.category, audience: t.audience, channel: t.channel, subject: t.subject || '', body: t.body || '', requires_human_review: t.requires_human_review || false, is_active: t.is_active !== false, notes: t.notes || '' });
    setEditingId(t.id);
    setShowForm(true);
  };

  const filtered = templates.filter(t => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (t.name || '').toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search templates…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {templates.length === 0 && (
            <Button variant="outline" size="sm" onClick={handleSeedTemplates} disabled={seeding}>
              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> {seeding ? 'Loading…' : 'Load Starter Templates'}
            </Button>
          )}
          <Button size="sm" onClick={() => { setEditingId(null); setForm(BLANK_FORM); setShowForm(v => !v); }}>
            <Plus className="w-3.5 h-3.5 mr-1" /> New Template
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-5 space-y-3 border-primary/20">
          <h4 className="font-semibold text-sm">{editingId ? 'Edit Template' : 'New Template'}</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2">
              <Label className="text-xs">Name</Label>
              <Input className="mt-1" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Template name…" />
            </div>
            <div>
              <Label className="text-xs">Channel</Label>
              <div className="mt-1"><MobileSelect value={form.channel} onValueChange={v => setForm(f => ({ ...f, channel: v }))} label="Channel" options={CHANNEL_OPTIONS} /></div>
            </div>
            <div>
              <Label className="text-xs">Audience</Label>
              <div className="mt-1"><MobileSelect value={form.audience} onValueChange={v => setForm(f => ({ ...f, audience: v }))} label="Audience" options={AUDIENCE_OPTIONS} /></div>
            </div>
            <div className="col-span-2">
              <Label className="text-xs">Category</Label>
              <div className="mt-1"><MobileSelect value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))} label="Category" options={CATEGORY_OPTIONS} /></div>
            </div>
            {form.channel === 'email' && (
              <div className="col-span-2">
                <Label className="text-xs">Subject</Label>
                <Input className="mt-1" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="Email subject…" />
              </div>
            )}
          </div>
          <div>
            <Label className="text-xs">Body</Label>
            <Textarea className="mt-1 font-mono text-sm" rows={8} value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder="Use {{merge_field}} for dynamic values…" />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={form.requires_human_review} onCheckedChange={v => setForm(f => ({ ...f, requires_human_review: v }))} />
              Requires human review before send
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
              Active
            </label>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending || !form.name || !form.body}>
              {editingId ? 'Update Template' : 'Create Template'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</Button>
          </div>
        </Card>
      )}

      {isLoading ? (
        <div className="py-10 text-center text-muted-foreground text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center text-muted-foreground text-sm italic">
          {templates.length === 0 ? 'No templates yet. Load starter templates to get going.' : 'No templates match your search.'}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(t => (
            <Card key={t.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <ChannelBadge channel={t.channel} />
                  <span className="text-sm font-semibold">{t.name}</span>
                  {t.requires_human_review && (
                    <span className="text-[10px] bg-warning-soft text-warning px-1.5 py-0.5 rounded-full flex items-center gap-1">
                      <Eye className="w-2.5 h-2.5" /> Review Required
                    </span>
                  )}
                  {!t.is_active && (
                    <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">Inactive</span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-1 truncate">{(t.body || '').slice(0, 100)}…</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => startEdit(t)}>
                  <Edit2 className="w-3.5 h-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => {
                  if (confirm('Delete this template?')) deleteMutation.mutate(t.id);
                }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ChannelBadge } from './CommsBadge';
import { Search, AlertCircle, Eye } from 'lucide-react';
import { resolveMergeFields } from '@/lib/commsEnums';
import { format } from 'date-fns';

function buildMergeData(claim) {
  return {
    claimant_first_name: (claim?.owner_name || '').split(' ')[0] || '',
    claimant_full_name: claim?.owner_name || '',
    county_name: claim?.county_name || '',
    state_name: claim?.state || '',
    parcel_number: claim?.parcel_id || claim?.apn || '',
    deadline_date: claim?.deadline_date ? format(new Date(claim.deadline_date), 'MMMM d, yyyy') : '',
    submission_date: claim?.filed_date ? format(new Date(claim.filed_date), 'MMMM d, yyyy') : '',
    approved_amount: claim?.approved_amount ? `$${Number(claim.approved_amount).toLocaleString()}` : '',
    claim_type: (claim?.claim_type || '').replace(/_/g, ' '),
    support_email: 'support@oneclickit.online',
    assigned_staff_name: 'Your Claims Team',
  };
}

export default function CommTemplatePickerDialog({ open, onOpenChange, onApply, claim }) {
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState(null);

  const { data: templates = [] } = useQuery({
    queryKey: ['comm_templates'],
    queryFn: () => base44.entities.CommTemplate.list('-created_date', 100),
    enabled: open,
    // Reopened for every message; template edits invalidate this key.
    staleTime: 60_000,
  });

  const mergeData = claim ? buildMergeData(claim) : {};

  const filtered = templates.filter(t => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (t.name || '').toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q);
  });

  const handleApply = (template) => {
    const resolved = {
      ...template,
      subject: resolveMergeFields(template.subject || '', mergeData),
      body: resolveMergeFields(template.body || '', mergeData),
    };
    onApply(resolved);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Choose a Communication Template</DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search templates…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {preview ? (
            <div className="space-y-3">
              <button className="text-sm text-primary hover:underline" onClick={() => setPreview(null)}>← Back to list</button>
              <div className="border border-border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <ChannelBadge channel={preview.channel} />
                  <span className="font-semibold text-sm">{preview.name}</span>
                  {preview.requires_human_review && (
                    <span className="text-[10px] bg-warning-soft text-warning px-1.5 py-0.5 rounded-full flex items-center gap-1">
                      <Eye className="w-2.5 h-2.5" /> Review Required
                    </span>
                  )}
                </div>
                {preview.subject && (
                  <div className="text-xs text-muted-foreground mb-1">Subject: {resolveMergeFields(preview.subject, mergeData)}</div>
                )}
                <div className="text-sm bg-muted/20 rounded p-3 whitespace-pre-wrap leading-relaxed border border-border mt-2">
                  {resolveMergeFields(preview.body, mergeData)}
                </div>
                {preview.requires_human_review && (
                  <div className="flex items-center gap-2 mt-3 text-xs text-warning">
                    <AlertCircle className="w-3.5 h-3.5" />
                    This template requires staff review before sending.
                  </div>
                )}
                <div className="flex gap-2 mt-4">
                  <Button size="sm" onClick={() => handleApply(preview)}>Use This Template</Button>
                  <Button size="sm" variant="outline" onClick={() => setPreview(null)}>Back</Button>
                </div>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground text-sm italic">No templates found.</div>
          ) : (
            filtered.map(t => (
              <div key={t.id} className="border border-border rounded-lg p-3 hover:bg-muted/20 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ChannelBadge channel={t.channel} />
                    <span className="text-sm font-medium">{t.name}</span>
                    {t.requires_human_review && (
                      <span className="text-[10px] bg-warning-soft text-warning px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <Eye className="w-2.5 h-2.5" /> Review
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 truncate">{(t.body || '').slice(0, 80)}…</div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Button size="sm" variant="outline" onClick={() => setPreview(t)}>Preview</Button>
                  <Button size="sm" onClick={() => handleApply(t)}>Use</Button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
import React, { useState, useMemo, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import MobileSelect from '@/components/common/MobileSelect';
import { Sparkles, FileText, ListChecks, User, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { convertLeadToClaim } from '@/lib/leadConversion';
import { buildSeedDocs } from '@/lib/documentSeeds';
import { CLAIM_PRIORITIES } from '@/lib/claimStageLabels';
import { formatCurrency } from '@/lib/plan';

export default function ConvertLeadDialog({ open, onOpenChange, lead, county }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();

  const [form, setForm] = useState({
    owner_name: '',
    property_addr: '',
    parcel_id: '',
    amount: '',
    deadline_date: '',
    priority: 'medium',
    seedTasks: true,
    seedDocs: true,
  });

  // Reset form when a new lead is opened
  useEffect(() => {
    if (open && lead) {
      setForm({
        owner_name: lead.owner_name || '',
        property_addr: lead.property_addr || '',
        parcel_id: lead.parcel_id || '',
        amount: lead.surplus_amount ?? '',
        deadline_date: lead.deadline_date || '',
        priority: 'medium',
        seedTasks: true,
        seedDocs: true,
      });
    }
  }, [open, lead]);

  // Preview the doc seeds so the user knows what's about to be created
  const docPreview = useMemo(() => buildSeedDocs(county), [county]);

  const mutation = useMutation({
    mutationFn: () => convertLeadToClaim({
      lead,
      county,
      user,
      overrides: {
        ...form,
        amount: form.amount === '' || form.amount === null ? null : parseFloat(form.amount),
      },
    }),
    onSuccess: ({ claim, taskCount, docCount, existing }) => {
      qc.invalidateQueries({ queryKey: ['surplus_leads'] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      if (existing) toast.info('This lead is already in your workspace.');
      else toast.success(`Claim created · ${taskCount} task${taskCount === 1 ? '' : 's'} · ${docCount} doc${docCount === 1 ? '' : 's'} seeded`);
      onOpenChange(false);
      navigate(`/workspace/${claim.id}`);
    },
    onError: () => toast.error('Could not convert lead to claim'),
  });

  if (!lead) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Convert lead to claim
          </DialogTitle>
          <DialogDescription>
            {county?.name ? `${county.name}, ${county.state} · ` : ''}
            Pre-fills the claim, links the claimant, and seeds tasks + required documents.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Lead summary chip */}
          <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="font-medium">{lead.owner_name || 'Unknown owner'}</div>
                <div className="text-xs text-muted-foreground">
                  {county?.name ? `${county.name}, ${county.state}` : lead.county_slug}
                  {lead.parcel_id ? ` · Parcel ${lead.parcel_id}` : ''}
                </div>
              </div>
              <div className="font-display text-lg">{formatCurrency(lead.surplus_amount)}</div>
            </div>
          </div>

          {/* Editable claim fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Owner / claimant name" value={form.owner_name} onChange={(v) => setForm({ ...form, owner_name: v })} />
            <Field label="Property address" value={form.property_addr} onChange={(v) => setForm({ ...form, property_addr: v })} />
            <Field label="Parcel ID" value={form.parcel_id} onChange={(v) => setForm({ ...form, parcel_id: v })} />
            <Field label="Surplus amount" type="number" value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} />
            <Field label="Deadline" type="date" value={form.deadline_date} onChange={(v) => setForm({ ...form, deadline_date: v })} />
            <div>
              <Label>Priority</Label>
              <div className="mt-1.5">
                <MobileSelect
                  value={form.priority}
                  onValueChange={(v) => setForm({ ...form, priority: v })}
                  label="Priority"
                  options={CLAIM_PRIORITIES}
                />
              </div>
            </div>
          </div>

          {/* Seed toggles */}
          <div className="rounded-lg border border-border p-4 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <Checkbox
                checked={form.seedTasks}
                onCheckedChange={(v) => setForm({ ...form, seedTasks: !!v })}
                className="mt-0.5"
              />
              <div className="flex-1">
                <div className="text-sm font-medium flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4 text-muted-foreground" /> Seed starter tasks
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  5 intake tasks (research, outreach, packet prep) so the claim is actionable immediately.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <Checkbox
                checked={form.seedDocs}
                onCheckedChange={(v) => setForm({ ...form, seedDocs: !!v })}
                className="mt-0.5"
              />
              <div className="flex-1">
                <div className="text-sm font-medium flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  Seed required documents
                  {county?.recommended_docs && (
                    <span className="text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded bg-info-soft text-info ml-1">
                      county rules
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {docPreview.length} document{docPreview.length === 1 ? '' : 's'}: {docPreview.slice(0, 3).map((d) => d.name).join(', ')}
                  {docPreview.length > 3 ? `, +${docPreview.length - 3} more` : ''}.
                </div>
              </div>
            </label>

            <div className="flex items-start gap-3 pt-1 border-t border-border">
              <User className="w-4 h-4 text-muted-foreground mt-0.5" />
              <div className="flex-1 text-xs text-muted-foreground">
                A <span className="font-medium text-foreground">Claimant</span> record will be created and linked automatically if an owner name is provided.
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Converting…' : (<>Convert to claim <ArrowRight className="w-4 h-4 ml-1.5" /></>)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value, type = 'text', onChange }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5"
      />
    </div>
  );
}
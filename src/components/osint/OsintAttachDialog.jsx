import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Phone, Mail, MapPin, Loader2, CheckCircle2 } from 'lucide-react';

/**
 * Attach dialog — pick a target (lead / claim / new claimant) and tick the
 * specific phones / emails / addresses to save. Single component so the page
 * stays clean.
 */
export default function OsintAttachDialog({ open, onOpenChange, result, onSubmit, isSaving }) {
  const [targetType, setTargetType] = useState('claimant'); // 'lead' | 'claim' | 'claimant'
  const [targetId, setTargetId] = useState('');
  const [sel, setSel] = useState({ phones: {}, emails: {}, addresses: {} });

  // Reset on open / new result.
  useEffect(() => {
    if (!open || !result) return;
    setTargetType('claimant');
    setTargetId('');
    setSel({
      phones: Object.fromEntries((result.phones || []).map((_, i) => [i, i === 0])),
      emails: Object.fromEntries((result.emails || []).map((_, i) => [i, i === 0])),
      addresses: Object.fromEntries((result.addresses || []).map((_, i) => [i, i === 0])),
    });
  }, [open, result]);

  const { data: leads = [] } = useQuery({
    queryKey: ['osint_attach_leads'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-created_date', limit: 50 });
      return res.data.items || [];
    },
    enabled: open && targetType === 'lead',
  });
  const { data: claims = [] } = useQuery({
    queryKey: ['osint_attach_claims'],
    queryFn: () => base44.entities.Claim.list('-created_date', 50),
    enabled: open && targetType === 'claim',
  });

  const selection = useMemo(() => ({
    phones: (result?.phones || []).filter((_, i) => sel.phones[i]),
    emails: (result?.emails || []).filter((_, i) => sel.emails[i]),
    addresses: (result?.addresses || []).filter((_, i) => sel.addresses[i]),
  }), [result, sel]);

  const total = selection.phones.length + selection.emails.length + selection.addresses.length;
  const canSubmit = total > 0 && (targetType === 'claimant' || !!targetId);

  const toggle = (group, idx) =>
    setSel((s) => ({ ...s, [group]: { ...s[group], [idx]: !s[group][idx] } }));

  const handleSubmit = () => {
    onSubmit({ targetType, targetId, selection });
  };

  if (!result) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Attach research — {result.name}</DialogTitle>
          <DialogDescription>
            Pick where to save it and tick the fields you want. We'll only fill blanks on existing records.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
          {/* Target */}
          <div className="space-y-2">
            <Label className="text-[10px] tracking-widest uppercase text-muted-foreground">Save to</Label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'claimant', label: 'New claimant' },
                { id: 'lead', label: 'Existing lead' },
                { id: 'claim', label: 'Existing claim' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => { setTargetType(opt.id); setTargetId(''); }}
                  className={`text-xs px-3 py-2 rounded-md border transition-colors ${
                    targetType === opt.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card hover:bg-muted/40 border-border'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {targetType === 'lead' && (
              <Select value={targetId} onValueChange={setTargetId}>
                <SelectTrigger><SelectValue placeholder="Pick a lead…" /></SelectTrigger>
                <SelectContent>
                  {leads.length === 0
                    ? <SelectItem disabled value="none">No leads yet</SelectItem>
                    : leads.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.owner_name || '—'} · {l.county_slug}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
            {targetType === 'claim' && (
              <Select value={targetId} onValueChange={setTargetId}>
                <SelectTrigger><SelectValue placeholder="Pick a claim…" /></SelectTrigger>
                <SelectContent>
                  {claims.length === 0
                    ? <SelectItem disabled value="none">No claims yet</SelectItem>
                    : claims.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.owner_name || '—'} · {c.county_name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Field selection */}
          <FieldGroup icon={Phone} title="Phones" items={result.phones || []} render={(p) => `${p.value}${p.line_type ? ` · ${p.line_type}` : ''}`} checked={sel.phones} onToggle={(i) => toggle('phones', i)} />
          <FieldGroup icon={Mail} title="Emails" items={result.emails || []} render={(e) => e.value} checked={sel.emails} onToggle={(i) => toggle('emails', i)} />
          <FieldGroup icon={MapPin} title="Addresses" items={result.addresses || []} render={(a) => `[${a.type || 'past'}] ${[a.line1, a.city, a.state, a.postalCode].filter(Boolean).join(', ')}`} checked={sel.addresses} onToggle={(i) => toggle('addresses', i)} />
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <div className="text-xs text-muted-foreground mr-auto flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {total} field{total === 1 ? '' : 's'} selected
          </div>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isSaving}>
            {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />}
            Attach
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FieldGroup({ icon: Icon, title, items, render, checked, onToggle }) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[10px] tracking-widest uppercase text-muted-foreground mb-1.5">
        <Icon className="w-3 h-3" /> {title}
      </div>
      <div className="space-y-1.5">
        {items.map((item, i) => (
          <label
            key={i}
            className="flex items-start gap-2 text-xs px-2 py-1.5 rounded-md hover:bg-muted/30 cursor-pointer"
          >
            <Checkbox checked={!!checked[i]} onCheckedChange={() => onToggle(i)} className="mt-0.5" />
            <span className="min-w-0 break-words">{render(item)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

const NEED_OPTIONS = [
  { value: 'notary', label: 'Notary' },
  { value: 'attorney', label: 'Attorney' },
  { value: 'skip_trace', label: 'Skip-trace' },
  { value: 'boots_on_ground', label: 'Boots on ground' },
  { value: 'court_filing', label: 'Court filing' },
  { value: 'spanish_speaker', label: 'Spanish speaker' },
  { value: 'title_research', label: 'Title research' },
  { value: 'other', label: 'Other' },
];

export default function PostDealShareDialog({ open, onOpenChange, user, onPosted }) {
  const [form, setForm] = useState({
    title: '', description: '', county_name: '', state: '',
    estimated_surplus: '', split_pct_offered: '', needs: [],
  });
  const [busy, setBusy] = useState(false);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleNeed = (n) => {
    setForm((f) => ({
      ...f,
      needs: f.needs.includes(n) ? f.needs.filter((x) => x !== n) : [...f.needs, n],
    }));
  };

  const submit = async () => {
    if (!form.title || !form.state || !user?.email) {
      toast.error('Title and state are required');
      return;
    }
    setBusy(true);
    try {
      await base44.entities.DealShare.create({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        county_name: form.county_name.trim() || undefined,
        state: form.state.trim().toUpperCase(),
        estimated_surplus: form.estimated_surplus ? Number(form.estimated_surplus) : undefined,
        split_pct_offered: form.split_pct_offered ? Number(form.split_pct_offered) : undefined,
        needs: form.needs,
        contact_email: user.email,
        poster_name: user.full_name || undefined,
        status: 'open',
        interested_emails: [],
      });
      toast.success('Deal posted to marketplace');
      setForm({ title: '', description: '', county_name: '', state: '', estimated_surplus: '', split_pct_offered: '', needs: [] });
      onPosted?.();
      onOpenChange(false);
    } catch (e) {
      toast.error('Failed to post deal');
      console.error(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Post a JV / deal share</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Title*</Label>
            <Input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Inyo, CA — need notary for $12k claim" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>County</Label>
              <Input value={form.county_name} onChange={(e) => update('county_name', e.target.value)} placeholder="Inyo" />
            </div>
            <div>
              <Label>State*</Label>
              <Input value={form.state} onChange={(e) => update('state', e.target.value.toUpperCase())} maxLength={2} placeholder="CA" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Est. surplus ($)</Label>
              <Input type="number" value={form.estimated_surplus} onChange={(e) => update('estimated_surplus', e.target.value)} placeholder="12000" />
            </div>
            <div>
              <Label>Split offered (%)</Label>
              <Input type="number" value={form.split_pct_offered} onChange={(e) => update('split_pct_offered', e.target.value)} placeholder="25" />
            </div>
          </div>

          <div>
            <Label>What do you need?</Label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {NEED_OPTIONS.map((n) => (
                <label key={n.value} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox checked={form.needs.includes(n.value)} onCheckedChange={() => toggleNeed(n.value)} />
                  {n.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Brief overview of the opportunity, requirements, timeline…"
              rows={4}
              maxLength={4000}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Posting…' : 'Post deal'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
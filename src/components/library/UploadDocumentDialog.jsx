import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import MobileSelect from '@/components/common/MobileSelect';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Upload, Loader2 } from 'lucide-react';
import { LIBRARY_CATEGORIES, US_STATES } from '@/lib/libraryCategories';

const STATE_OPTIONS = [{ value: '__none__', label: 'Generic / all states' }, ...US_STATES.map((s) => ({ value: s, label: s }))];

export default function UploadDocumentDialog({ open, onOpenChange, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'county_instructions',
    state: '__none__',
    county_name: '',
    version: '',
    tags: '',
    is_template: false,
  });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setForm({ title: '', description: '', category: 'county_instructions', state: '__none__', county_name: '', version: '', tags: '', is_template: false });
    setFile(null);
  };

  const handleSubmit = async () => {
    if (!file) { toast.error('Pick a file first'); return; }
    if (!form.title.trim()) { toast.error('Add a title'); return; }
    setBusy(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await base44.entities.LibraryDocument.create({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        category: form.category,
        state: form.state === '__none__' ? '' : form.state,
        county_name: form.county_name.trim() || undefined,
        version: form.version.trim() || undefined,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        is_template: !!form.is_template,
        file_url,
        file_name: file.name,
        file_size: file.size,
        file_type: file.type,
      });
      toast.success('Document uploaded');
      reset();
      onCreated?.();
      onOpenChange(false);
    } catch (e) {
      toast.error(e.message || 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!busy) { onOpenChange(o); if (!o) reset(); } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload document</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Title *</Label>
            <Input className="mt-1.5" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Inyo County Surplus Claim Form" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <div className="mt-1.5">
                <MobileSelect value={form.category} onValueChange={(v) => setForm({ ...form, category: v })} label="Category" options={LIBRARY_CATEGORIES} />
              </div>
            </div>
            <div>
              <Label>State</Label>
              <div className="mt-1.5">
                <MobileSelect value={form.state} onValueChange={(v) => setForm({ ...form, state: v })} label="State" options={STATE_OPTIONS} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>County (optional)</Label>
              <Input className="mt-1.5" value={form.county_name} onChange={(e) => setForm({ ...form, county_name: e.target.value })} placeholder="e.g. Inyo" />
            </div>
            <div>
              <Label>Version (optional)</Label>
              <Input className="mt-1.5" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} placeholder="e.g. 2025-Q4" />
            </div>
          </div>
          <div>
            <Label>Tags (comma-separated)</Label>
            <Input className="mt-1.5" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="notarization, mortgage, foreclosure" />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea className="mt-1.5" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="When to use this doc, special notes…" />
          </div>
          <div>
            <Label>File *</Label>
            <Input className="mt-1.5" type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            {file && <div className="text-xs text-muted-foreground mt-1">{file.name} · {(file.size / 1024).toFixed(0)} KB</div>}
          </div>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input type="checkbox" checked={form.is_template} onChange={(e) => setForm({ ...form, is_template: e.target.checked })} />
            This is a reusable blank template
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Upload className="w-4 h-4 mr-1.5" />}
            Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
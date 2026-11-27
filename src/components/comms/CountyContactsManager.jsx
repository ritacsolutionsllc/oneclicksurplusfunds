import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { Building2, Plus, Edit2, Search, CheckCircle2, AlertTriangle, Phone, Mail } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const ROLE_OPTIONS = [
  { value: 'tax_collector', label: 'Tax Collector' },
  { value: 'treasurer', label: 'Treasurer' },
  { value: 'clerk_of_court', label: 'Clerk of Court' },
  { value: 'legal_section', label: 'Legal Section' },
  { value: 'tax_deed_department', label: 'Tax Deed Department' },
  { value: 'excess_proceeds_desk', label: 'Excess Proceeds Desk' },
  { value: 'public_administrator', label: 'Public Administrator' },
  { value: 'probate_contact', label: 'Probate Contact' },
  { value: 'general_support', label: 'General Support' },
  { value: 'records_office', label: 'Records Office' },
  { value: 'other', label: 'Other' },
];

const QUALITY_OPTIONS = [
  { value: 'verified', label: 'Verified' },
  { value: 'unverified', label: 'Unverified' },
  { value: 'bounced', label: 'Bounced' },
  { value: 'invalid', label: 'Invalid' },
  { value: 'outdated', label: 'Outdated' },
];

const QUALITY_COLORS = {
  verified: 'bg-success-soft text-success',
  unverified: 'bg-muted text-muted-foreground',
  bounced: 'bg-critical-soft text-critical',
  invalid: 'bg-critical-soft text-critical',
  outdated: 'bg-warning-soft text-warning',
};

const BLANK_FORM = {
  county_slug: '', county_name: '', state: '', department_name: '', contact_name: '',
  contact_role: 'general_support', phone: '', extension: '', email: '',
  mailing_address: '', preferred_contact: 'phone', office_hours: '', source_url: '',
  quality_flag: 'unverified', notes: '', is_active: true,
};

export default function CountyContactsManager() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['county_contacts'],
    queryFn: () => base44.entities.CountyContact.list('-created_date', 200),
    // Save/verify mutations invalidate this key, so a short cache stays accurate.
    staleTime: 60_000,
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editingId
      ? base44.entities.CountyContact.update(editingId, data)
      : base44.entities.CountyContact.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['county_contacts'] });
      setForm(BLANK_FORM);
      setEditingId(null);
      setShowForm(false);
      toast.success(editingId ? 'Contact updated' : 'Contact created');
    },
  });

  const markVerified = useMutation({
    mutationFn: (id) => base44.entities.CountyContact.update(id, {
      quality_flag: 'verified',
      verified_at: new Date().toISOString().slice(0, 10),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['county_contacts'] });
      toast.success('Marked as verified');
    },
  });

  const startEdit = (c) => {
    setForm({
      county_slug: c.county_slug || '', county_name: c.county_name || '', state: c.state || '',
      department_name: c.department_name || '', contact_name: c.contact_name || '',
      contact_role: c.contact_role || 'general_support', phone: c.phone || '',
      extension: c.extension || '', email: c.email || '', mailing_address: c.mailing_address || '',
      preferred_contact: c.preferred_contact || 'phone', office_hours: c.office_hours || '',
      source_url: c.source_url || '', quality_flag: c.quality_flag || 'unverified',
      notes: c.notes || '', is_active: c.is_active !== false,
    });
    setEditingId(c.id);
    setShowForm(true);
  };

  const filtered = contacts.filter(c => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (c.county_name || '').toLowerCase().includes(q) ||
      (c.contact_name || '').toLowerCase().includes(q) ||
      (c.state || '').toLowerCase().includes(q) ||
      (c.department_name || '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search county contacts…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Button size="sm" onClick={() => { setEditingId(null); setForm(BLANK_FORM); setShowForm(v => !v); }}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Contact
        </Button>
      </div>

      {showForm && (
        <Card className="p-5 space-y-3 border-primary/20">
          <h4 className="font-semibold text-sm">{editingId ? 'Edit County Contact' : 'New County Contact'}</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">County Name</Label>
              <Input className="mt-1" value={form.county_name} onChange={e => setForm(f => ({ ...f, county_name: e.target.value }))} placeholder="e.g. Riverside County" />
            </div>
            <div>
              <Label className="text-xs">State</Label>
              <Input className="mt-1" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} placeholder="CA" />
            </div>
            <div>
              <Label className="text-xs">County Slug</Label>
              <Input className="mt-1" value={form.county_slug} onChange={e => setForm(f => ({ ...f, county_slug: e.target.value }))} placeholder="riverside-ca" />
            </div>
            <div>
              <Label className="text-xs">Department</Label>
              <Input className="mt-1" value={form.department_name} onChange={e => setForm(f => ({ ...f, department_name: e.target.value }))} placeholder="Tax Collector's Office" />
            </div>
            <div>
              <Label className="text-xs">Contact Name</Label>
              <Input className="mt-1" value={form.contact_name} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} placeholder="John Doe" />
            </div>
            <div>
              <Label className="text-xs">Role</Label>
              <div className="mt-1">
                <MobileSelect value={form.contact_role} onValueChange={v => setForm(f => ({ ...f, contact_role: v }))} label="Role" options={ROLE_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Phone</Label>
              <Input className="mt-1" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="(555) 555-5555" />
            </div>
            <div>
              <Label className="text-xs">Extension</Label>
              <Input className="mt-1" value={form.extension} onChange={e => setForm(f => ({ ...f, extension: e.target.value }))} placeholder="x123" />
            </div>
            <div>
              <Label className="text-xs">Email</Label>
              <Input className="mt-1" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="office@county.gov" />
            </div>
            <div>
              <Label className="text-xs">Office Hours</Label>
              <Input className="mt-1" value={form.office_hours} onChange={e => setForm(f => ({ ...f, office_hours: e.target.value }))} placeholder="Mon–Fri 8am–5pm" />
            </div>
            <div>
              <Label className="text-xs">Quality Flag</Label>
              <div className="mt-1">
                <MobileSelect value={form.quality_flag} onValueChange={v => setForm(f => ({ ...f, quality_flag: v }))} label="Quality" options={QUALITY_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Source URL</Label>
              <Input className="mt-1" value={form.source_url} onChange={e => setForm(f => ({ ...f, source_url: e.target.value }))} placeholder="https://county.gov/contact" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Mailing Address</Label>
            <Input className="mt-1" value={form.mailing_address} onChange={e => setForm(f => ({ ...f, mailing_address: e.target.value }))} placeholder="123 Main St, City, CA 90000" />
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Best time to call, who handles surplus claims…" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending || !form.county_name}>
              {editingId ? 'Update' : 'Create'} Contact
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</Button>
          </div>
        </Card>
      )}

      {isLoading ? (
        <div className="py-10 text-center text-muted-foreground text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center text-muted-foreground text-sm italic">No county contacts yet.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map(c => (
            <Card key={c.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Building2 className="w-4 h-4 text-primary shrink-0" />
                    <span className="font-semibold text-sm">{c.county_name}{c.state ? `, ${c.state}` : ''}</span>
                    <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-semibold ${QUALITY_COLORS[c.quality_flag] || 'bg-muted text-muted-foreground'}`}>
                      {c.quality_flag}
                    </span>
                  </div>
                  {c.department_name && <div className="text-xs text-muted-foreground mt-1">{c.department_name}</div>}
                  {c.contact_name && <div className="text-sm mt-1">{c.contact_name} <span className="text-xs text-muted-foreground">({ROLE_OPTIONS.find(r => r.value === c.contact_role)?.label || c.contact_role})</span></div>}
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
                    {c.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}{c.extension ? ` x${c.extension}` : ''}</span>}
                    {c.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{c.email}</span>}
                  </div>
                  {c.office_hours && <div className="text-xs text-muted-foreground mt-1">{c.office_hours}</div>}
                  {c.verified_at && <div className="text-xs text-success mt-1 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Verified {format(new Date(c.verified_at), 'MMM d, yyyy')}</div>}
                  {c.notes && <div className="text-xs text-muted-foreground mt-2 border-t border-border pt-2">{c.notes}</div>}
                </div>
                <div className="flex gap-1.5 shrink-0">
                  {c.quality_flag !== 'verified' && (
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => markVerified.mutate(c.id)}>
                      <CheckCircle2 className="w-3 h-3" />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => startEdit(c)}>
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
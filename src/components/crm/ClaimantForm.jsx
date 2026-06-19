import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { toast } from 'sonner';
import { X } from 'lucide-react';

const CLAIMANT_TYPES = [
  { value: 'individual', label: 'Individual' },
  { value: 'estate', label: 'Estate' },
  { value: 'trust', label: 'Trust' },
  { value: 'business', label: 'Business / Entity' },
  { value: 'heir_group', label: 'Heir Group' },
];

const CLAIMANT_ROLES = [
  { value: 'owner', label: 'Owner' },
  { value: 'heir', label: 'Heir' },
  { value: 'estate_representative', label: 'Estate Representative' },
  { value: 'trust_representative', label: 'Trust Representative' },
  { value: 'lienholder', label: 'Lienholder' },
  { value: 'assignee', label: 'Assignee' },
  { value: 'attorney_in_fact', label: 'Attorney-in-Fact (POA)' },
  { value: 'business_entity', label: 'Business Entity' },
];

const CONTACT_METHODS = [
  { value: 'phone', label: 'Phone' },
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'mail', label: 'Mail' },
];

const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'unresponsive', label: 'Unresponsive' },
  { value: 'signed', label: 'Signed' },
  { value: 'declined', label: 'Declined' },
  { value: 'do_not_contact', label: 'Do Not Contact' },
  { value: 'closed', label: 'Closed' },
];

const BLANK = {
  full_name: '', first_name: '', last_name: '', entity_name: '',
  claimant_type: 'individual', claimant_role: 'owner',
  phone: '', alt_phone: '', email: '', preferred_contact: 'phone',
  mailing_address: '', city: '', state: '', zip: '',
  deceased_owner_name: '', lead_source: '', status: 'active', notes: '',
};

export default function ClaimantForm({ claimId, existing, onClose, onSaved }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(existing ? { ...existing } : { ...BLANK, claim_id: claimId });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const mutation = useMutation({
    mutationFn: () => existing
      ? base44.entities.Claimant.update(existing.id, form)
      : base44.entities.Claimant.create({ ...form, claim_id: claimId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claimants', claimId] });
      qc.invalidateQueries({ queryKey: ['claimants'] });
      toast.success(existing ? 'Claimant updated' : 'Claimant added');
      onSaved?.();
      if (!existing) setForm({ ...BLANK, claim_id: claimId });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">{existing ? 'Edit Claimant' : 'Add Claimant'}</h3>
        {onClose && <button onClick={onClose}><X className="w-4 h-4 text-muted-foreground hover:text-foreground" /></button>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Label>Full Name *</Label>
          <Input className="mt-1.5" value={form.full_name} onChange={e => set('full_name', e.target.value)} placeholder="John Doe" />
        </div>
        <div>
          <Label>First Name</Label>
          <Input className="mt-1.5" value={form.first_name} onChange={e => set('first_name', e.target.value)} />
        </div>
        <div>
          <Label>Last Name</Label>
          <Input className="mt-1.5" value={form.last_name} onChange={e => set('last_name', e.target.value)} />
        </div>
        <div>
          <Label>Entity / Business Name</Label>
          <Input className="mt-1.5" value={form.entity_name} onChange={e => set('entity_name', e.target.value)} placeholder="If applicable" />
        </div>
        <div>
          <Label>Deceased Owner Name</Label>
          <Input className="mt-1.5" value={form.deceased_owner_name} onChange={e => set('deceased_owner_name', e.target.value)} placeholder="If heir / estate" />
        </div>
        <div>
          <Label>Claimant Type</Label>
          <div className="mt-1.5">
            <MobileSelect value={form.claimant_type} onValueChange={v => set('claimant_type', v)} label="Type" options={CLAIMANT_TYPES} />
          </div>
        </div>
        <div>
          <Label>Claimant Role</Label>
          <div className="mt-1.5">
            <MobileSelect value={form.claimant_role} onValueChange={v => set('claimant_role', v)} label="Role" options={CLAIMANT_ROLES} />
          </div>
        </div>
        <div>
          <Label>Phone</Label>
          <Input className="mt-1.5" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} />
        </div>
        <div>
          <Label>Alt Phone</Label>
          <Input className="mt-1.5" type="tel" value={form.alt_phone} onChange={e => set('alt_phone', e.target.value)} />
        </div>
        <div>
          <Label>Email</Label>
          <Input className="mt-1.5" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
        </div>
        <div>
          <Label>Preferred Contact</Label>
          <div className="mt-1.5">
            <MobileSelect value={form.preferred_contact} onValueChange={v => set('preferred_contact', v)} label="Preferred" options={CONTACT_METHODS} />
          </div>
        </div>
        <div className="sm:col-span-2">
          <Label>Mailing Address</Label>
          <Input className="mt-1.5" value={form.mailing_address} onChange={e => set('mailing_address', e.target.value)} />
        </div>
        <div>
          <Label>City</Label>
          <Input className="mt-1.5" value={form.city} onChange={e => set('city', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>State</Label>
            <Input className="mt-1.5" value={form.state} onChange={e => set('state', e.target.value)} maxLength={2} placeholder="CA" />
          </div>
          <div>
            <Label>Zip</Label>
            <Input className="mt-1.5" value={form.zip} onChange={e => set('zip', e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Status</Label>
          <div className="mt-1.5">
            <MobileSelect value={form.status} onValueChange={v => set('status', v)} label="Status" options={STATUSES} />
          </div>
        </div>
        <div>
          <Label>Lead Source</Label>
          <Input className="mt-1.5" value={form.lead_source} onChange={e => set('lead_source', e.target.value)} placeholder="Skip trace, referral, portal…" />
        </div>
        <div className="sm:col-span-2">
          <Label>Notes</Label>
          <Textarea className="mt-1.5" rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Internal notes about this claimant…" />
        </div>
      </div>

      <div className="flex gap-2 justify-end pt-2">
        {onClose && <Button variant="outline" onClick={onClose}>Cancel</Button>}
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.full_name}>
          {mutation.isPending ? 'Saving…' : existing ? 'Save Changes' : 'Add Claimant'}
        </Button>
      </div>
    </div>
  );
}
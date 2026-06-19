import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, User, Mail, Phone, MapPin, Tag, Pencil } from 'lucide-react';
import ClaimantForm from './ClaimantForm';
import { toast } from 'sonner';

const ROLE_LABELS = {
  owner: 'Owner', heir: 'Heir', estate_representative: 'Estate Rep',
  trust_representative: 'Trust Rep', lienholder: 'Lienholder',
  assignee: 'Assignee', attorney_in_fact: 'POA', business_entity: 'Business',
};

const STATUS_COLORS = {
  active: 'bg-success-soft text-success',
  unresponsive: 'bg-warning-soft text-warning',
  signed: 'bg-info-soft text-info',
  declined: 'bg-critical-soft text-critical',
  do_not_contact: 'bg-critical-soft text-critical',
  closed: 'bg-muted text-muted-foreground',
};

export default function ClaimantPanel({ claim }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const qc = useQueryClient();

  const { data: claimants = [], isLoading } = useQuery({
    queryKey: ['claimants', claim.id],
    queryFn: () => base44.entities.Claimant.filter({ claim_id: claim.id }, '-created_date'),
    enabled: !!claim.id,
  });

  if (isLoading) return <div className="py-6 text-muted-foreground text-sm">Loading claimants…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">Claimants ({claimants.length})</h3>
        <Button size="sm" onClick={() => { setEditing(null); setShowForm(true); }}>
          <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Claimant
        </Button>
      </div>

      {(showForm && !editing) && (
        <Card className="p-5">
          <ClaimantForm
            claimId={claim.id}
            onClose={() => setShowForm(false)}
            onSaved={() => setShowForm(false)}
          />
        </Card>
      )}

      {claimants.length === 0 && !showForm && (
        <div className="text-center py-10 text-muted-foreground text-sm italic">
          No claimants added yet. Add the first claimant above.
        </div>
      )}

      <div className="space-y-3">
        {claimants.map(c => (
          <Card key={c.id} className="p-4">
            {editing?.id === c.id ? (
              <ClaimantForm
                claimId={claim.id}
                existing={c}
                onClose={() => setEditing(null)}
                onSaved={() => setEditing(null)}
              />
            ) : (
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{c.full_name}</span>
                      {c.entity_name && <span className="text-xs text-muted-foreground">({c.entity_name})</span>}
                      <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {ROLE_LABELS[c.claimant_role] || c.claimant_role}
                      </span>
                      <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded ${STATUS_COLORS[c.status] || 'bg-muted text-muted-foreground'}`}>
                        {c.status}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {c.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</span>}
                      {c.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{c.email}</span>}
                      {c.city && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{c.city}{c.state ? `, ${c.state}` : ''}</span>}
                      {c.lead_source && <span className="flex items-center gap-1"><Tag className="w-3 h-3" />{c.lead_source}</span>}
                    </div>
                    {c.deceased_owner_name && (
                      <div className="text-xs text-muted-foreground mt-1">Re: {c.deceased_owner_name}</div>
                    )}
                    {c.notes && <div className="text-xs text-foreground/70 mt-2 max-w-lg">{c.notes}</div>}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setEditing(c)}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
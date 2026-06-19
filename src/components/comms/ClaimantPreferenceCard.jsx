import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import MobileSelect from '@/components/common/MobileSelect';
import { Settings, Save } from 'lucide-react';
import { toast } from 'sonner';

const CHANNEL_OPTIONS = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'phone', label: 'Phone' },
  { value: 'mail', label: 'Mail' },
];

export default function ClaimantPreferenceCard({ claim }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    email_opt_in: true, sms_opt_in: false,
    preferred_channel: 'email', do_not_contact: false,
    quiet_hours_start: '', quiet_hours_end: '',
  });

  const { data: prefs = [] } = useQuery({
    queryKey: ['claimant_prefs', claim.id],
    queryFn: () => base44.entities.ClaimantPreference.filter({ claim_id: claim.id }, '-created_date', 1),
    enabled: !!claim.id,
  });

  const existing = prefs[0];

  useEffect(() => {
    if (existing) {
      setForm({
        email_opt_in: existing.email_opt_in !== false,
        sms_opt_in: existing.sms_opt_in || false,
        preferred_channel: existing.preferred_channel || 'email',
        do_not_contact: existing.do_not_contact || false,
        quiet_hours_start: existing.quiet_hours_start || '',
        quiet_hours_end: existing.quiet_hours_end || '',
      });
    }
  }, [existing]);

  const saveMutation = useMutation({
    mutationFn: (data) => existing
      ? base44.entities.ClaimantPreference.update(existing.id, data)
      : base44.entities.ClaimantPreference.create({ ...data, claim_id: claim.id, claimant_id: claim.claimant_id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claimant_prefs', claim.id] });
      toast.success('Preferences saved');
    },
  });

  return (
    <Card className="p-5 space-y-4">
      <h3 className="font-display text-base flex items-center gap-2">
        <Settings className="w-4 h-4 text-primary" /> Communication Preferences
      </h3>

      {form.do_not_contact && (
        <div className="p-2 rounded bg-critical-soft text-critical text-xs font-semibold">
          DO NOT CONTACT flag is active for this claimant.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {[
          ['email_opt_in', 'Email Opt-In'],
          ['sms_opt_in', 'SMS Opt-In'],
          ['do_not_contact', 'Do Not Contact'],
        ].map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
            <Switch
              checked={form[key]}
              onCheckedChange={v => setForm(f => ({ ...f, [key]: v }))}
              className={key === 'do_not_contact' && form[key] ? 'data-[state=checked]:bg-destructive' : ''}
            />
            {label}
          </label>
        ))}
        <div>
          <Label className="text-xs">Preferred Channel</Label>
          <div className="mt-1">
            <MobileSelect value={form.preferred_channel} onValueChange={v => setForm(f => ({ ...f, preferred_channel: v }))} label="Channel" options={CHANNEL_OPTIONS} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Quiet Hours Start (HH:MM)</Label>
          <Input className="mt-1" placeholder="21:00" value={form.quiet_hours_start} onChange={e => setForm(f => ({ ...f, quiet_hours_start: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs">Quiet Hours End (HH:MM)</Label>
          <Input className="mt-1" placeholder="08:00" value={form.quiet_hours_end} onChange={e => setForm(f => ({ ...f, quiet_hours_end: e.target.value }))} />
        </div>
      </div>

      <Button size="sm" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
        <Save className="w-3.5 h-3.5 mr-1.5" /> Save Preferences
      </Button>
    </Card>
  );
}
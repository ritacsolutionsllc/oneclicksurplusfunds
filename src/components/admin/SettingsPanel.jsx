import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Renders editable system settings for a given category.
 * category: "system_parameter" | "alert_threshold"
 */
export default function SettingsPanel({ category, emptyLabel = 'No settings found.' }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState({});

  const { data: settings = [], isLoading } = useQuery({
    queryKey: ['system_settings', category],
    queryFn: () => base44.entities.SystemSetting.filter({ category }, 'label'),
  });

  useEffect(() => {
    const next = {};
    settings.forEach((s) => {
      next[s.id] = s.value_type === 'boolean' ? s.value === 'true' : (s.value ?? '');
    });
    setDraft(next);
  }, [settings]);

  const save = useMutation({
    mutationFn: ({ id, value }) => base44.entities.SystemSetting.update(id, { value }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['system_settings', category] });
      toast.success('Setting saved');
    },
    onError: () => toast.error('Could not save setting'),
  });

  if (isLoading) return <div className="p-6 text-muted-foreground">Loading…</div>;
  if (settings.length === 0) return <div className="p-6 text-muted-foreground">{emptyLabel}</div>;

  return (
    <div className="space-y-4">
      {settings.map((s) => {
        const val = draft[s.id];
        return (
          <Card key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <Label className="text-sm font-medium">{s.label}</Label>
              {s.description && <p className="text-xs text-muted-foreground mt-1">{s.description}</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {s.value_type === 'boolean' ? (
                <Switch
                  checked={!!val}
                  onCheckedChange={(checked) => save.mutate({ id: s.id, value: String(checked) })}
                />
              ) : (
                <>
                  <Input
                    type={s.value_type === 'number' ? 'number' : 'text'}
                    value={val ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, [s.id]: e.target.value }))}
                    className="h-9 w-40"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => save.mutate({ id: s.id, value: String(val ?? '') })}
                    disabled={save.isPending}
                  >
                    {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  </Button>
                </>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
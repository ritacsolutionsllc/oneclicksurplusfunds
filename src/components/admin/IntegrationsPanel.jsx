import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Plug } from 'lucide-react';
import { toast } from 'sonner';

export default function IntegrationsPanel() {
  const qc = useQueryClient();

  const { data: integrations = [], isLoading } = useQuery({
    queryKey: ['system_settings', 'integration'],
    queryFn: () => base44.entities.SystemSetting.filter({ category: 'integration' }, 'label'),
  });

  const toggle = useMutation({
    mutationFn: ({ id, enabled }) => base44.entities.SystemSetting.update(id, { enabled }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['system_settings', 'integration'] });
      toast.success('Integration updated');
    },
    onError: () => toast.error('Could not update integration'),
  });

  if (isLoading) return <div className="p-6 text-muted-foreground">Loading…</div>;
  if (integrations.length === 0) return <div className="p-6 text-muted-foreground">No integrations configured.</div>;

  return (
    <div className="space-y-4">
      {integrations.map((i) => (
        <Card key={i.id} className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-info-soft text-info flex items-center justify-center shrink-0">
              <Plug className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-medium text-sm">{i.label}</div>
              {i.description && <p className="text-xs text-muted-foreground mt-0.5">{i.description}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-xs font-medium ${i.enabled ? 'text-success' : 'text-muted-foreground'}`}>
              {i.enabled ? 'Connected' : 'Disabled'}
            </span>
            <Switch
              checked={!!i.enabled}
              onCheckedChange={(checked) => toggle.mutate({ id: i.id, enabled: checked })}
            />
          </div>
        </Card>
      ))}
    </div>
  );
}
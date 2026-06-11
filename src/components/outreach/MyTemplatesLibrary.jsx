import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Copy, Mail } from 'lucide-react';
import { toast } from 'sonner';
import TemplateEditorDialog, { TEMPLATE_CATEGORY_OPTIONS } from './TemplateEditorDialog';

const CATEGORY_LABEL = Object.fromEntries(TEMPLATE_CATEGORY_OPTIONS.map((c) => [c.value, c.label]));

// Personal outreach template library: save, edit, copy, and delete reusable email snippets.
export default function MyTemplatesLibrary() {
  const qc = useQueryClient();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['outreach_templates'],
    queryFn: () => base44.entities.OutreachTemplate.list('-updated_date', 100),
  });

  const saveMutation = useMutation({
    mutationFn: (form) => editing
      ? base44.entities.OutreachTemplate.update(editing.id, form)
      : base44.entities.OutreachTemplate.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['outreach_templates'] });
      setEditorOpen(false);
      setEditing(null);
      toast.success(editing ? 'Template updated' : 'Template saved');
    },
    onError: () => toast.error('Could not save template'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.OutreachTemplate.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['outreach_templates'] });
      toast.success('Template deleted');
    },
    onError: () => toast.error('Could not delete template'),
  });

  const copyBody = async (t) => {
    await navigator.clipboard.writeText(t.subject ? `Subject: ${t.subject}\n\n${t.body}` : t.body).catch(() => {});
    toast.success('Copied to clipboard');
  };

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 flex-wrap bg-muted/30">
        <div>
          <div className="font-display text-xl flex items-center gap-2"><Mail className="w-4 h-4 text-primary" /> My templates</div>
          <div className="text-sm text-muted-foreground mt-0.5">Your saved email snippets — reusable directly from any claim's communication log.</div>
        </div>
        <Button size="sm" onClick={() => { setEditing(null); setEditorOpen(true); }}>
          <Plus className="w-4 h-4 mr-1.5" /> New template
        </Button>
      </div>

      {isLoading ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">Loading…</div>
      ) : templates.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <Mail className="w-8 h-8 mx-auto text-muted-foreground/40 mb-3" />
          <div className="font-medium">No saved templates yet</div>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            Save your best-performing outreach emails once and reuse them on every claim.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => { setEditing(null); setEditorOpen(true); }}>
            <Plus className="w-4 h-4 mr-1.5" /> Create your first template
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {templates.map((t) => (
            <div key={t.id} className="px-5 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {CATEGORY_LABEL[t.category] || t.category}
                  </span>
                  {(t.use_count || 0) > 0 && (
                    <span className="text-xs text-muted-foreground">used {t.use_count}×</span>
                  )}
                </div>
                {t.subject && <div className="text-sm text-foreground/80 mt-1 truncate">Subject: {t.subject}</div>}
                <div className="text-sm text-muted-foreground mt-1 line-clamp-2 whitespace-pre-line">{t.body}</div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button size="icon" variant="ghost" onClick={() => copyBody(t)} aria-label="Copy">
                  <Copy className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => { setEditing(t); setEditorOpen(true); }} aria-label="Edit">
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(t.id)} aria-label="Delete">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <TemplateEditorDialog
        open={editorOpen}
        onOpenChange={(v) => { setEditorOpen(v); if (!v) setEditing(null); }}
        template={editing}
        onSave={(form) => saveMutation.mutate(form)}
        isPending={saveMutation.isPending}
      />
    </Card>
  );
}
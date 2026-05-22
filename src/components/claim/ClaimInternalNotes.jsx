import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import MobileSelect from '@/components/common/MobileSelect';
import { Plus, Trash2, NotebookPen, Phone, Mail, MessageSquare, Users, Search, Voicemail, MoreHorizontal } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

const TYPE_META = {
  note: { label: 'Note', icon: NotebookPen, color: 'bg-muted text-muted-foreground' },
  call: { label: 'Call', icon: Phone, color: 'bg-blue-100 text-blue-800' },
  voicemail: { label: 'Voicemail', icon: Voicemail, color: 'bg-amber-100 text-amber-800' },
  email: { label: 'Email', icon: Mail, color: 'bg-indigo-100 text-indigo-800' },
  sms: { label: 'SMS', icon: MessageSquare, color: 'bg-green-100 text-green-800' },
  meeting: { label: 'Meeting', icon: Users, color: 'bg-purple-100 text-purple-800' },
  research: { label: 'Research', icon: Search, color: 'bg-slate-100 text-slate-800' },
  other: { label: 'Other', icon: MoreHorizontal, color: 'bg-muted text-muted-foreground' },
};

function makeId() {
  return (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36));
}

export default function ClaimInternalNotes({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [type, setType] = useState('note');
  const [body, setBody] = useState('');

  const notes = Array.isArray(claim.internal_notes) ? claim.internal_notes : [];
  const sortedNotes = [...notes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const saveMutation = useMutation({
    mutationFn: (next) => base44.entities.Claim.update(claim.id, { internal_notes: next }),
    onMutate: async (next) => {
      await qc.cancelQueries({ queryKey: ['claim', claim.id] });
      const prev = qc.getQueryData(['claim', claim.id]);
      qc.setQueryData(['claim', claim.id], (old) => old ? { ...old, internal_notes: next } : old);
      return { prev };
    },
    onError: (_err, _data, ctx) => {
      if (ctx?.prev) qc.setQueryData(['claim', claim.id], ctx.prev);
      toast.error('Could not save note');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['claim', claim.id] });
    },
  });

  const handleAdd = () => {
    const text = body.trim();
    if (!text) {
      toast.error('Write something before saving.');
      return;
    }
    const entry = {
      id: makeId(),
      created_at: new Date().toISOString(),
      author_email: user?.email || '',
      author_name: user?.full_name || user?.email || 'Unknown',
      type,
      body: text,
    };
    const next = [entry, ...notes];
    setBody('');
    setType('note');
    saveMutation.mutate(next, {
      onSuccess: () => toast.success('Note added'),
    });
  };

  const handleDelete = (noteId) => {
    if (!window.confirm('Delete this note? This cannot be undone.')) return;
    const next = notes.filter((n) => n.id !== noteId);
    saveMutation.mutate(next, {
      onSuccess: () => toast.success('Note deleted'),
    });
  };

  return (
    <>
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl">Internal notes</h3>
          <span className="text-xs text-muted-foreground">{notes.length} {notes.length === 1 ? 'entry' : 'entries'}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[180px,1fr] gap-3">
          <div>
            <Label>Type</Label>
            <div className="mt-1.5">
              <MobileSelect
                value={type}
                onValueChange={setType}
                label="Note type"
                options={Object.entries(TYPE_META).map(([key, meta]) => ({ value: key, label: meta.label }))}
              />
            </div>
          </div>
          <div>
            <Label>Note</Label>
            <Textarea
              className="mt-1.5"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Spoke with owner's daughter — she will call back Tuesday. Confirmed mailing address."
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
            />
            <div className="text-[11px] text-muted-foreground mt-1">⌘/Ctrl + Enter to save</div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button onClick={handleAdd} disabled={saveMutation.isPending}>
            <Plus className="w-4 h-4 mr-1.5" /> {saveMutation.isPending ? 'Saving…' : 'Add note'}
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-3 bg-muted/30 border-b border-border text-sm font-medium">Timeline</div>
        {sortedNotes.length === 0 ? (
          <div className="px-5 py-10 text-center text-muted-foreground italic text-sm">
            No internal notes yet. Log your first call or conversation above.
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {sortedNotes.map((n) => {
              const meta = TYPE_META[n.type] || TYPE_META.note;
              const Icon = meta.icon;
              const created = n.created_at ? new Date(n.created_at) : null;
              return (
                <li key={n.id} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${meta.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium">{meta.label}</span>
                          <span className="text-muted-foreground">·</span>
                          <span className="text-muted-foreground truncate">{n.author_name || n.author_email || '—'}</span>
                        </div>
                        <div className="text-xs text-muted-foreground" title={created ? format(created, 'PPpp') : ''}>
                          {created ? `${format(created, 'MMM d, yyyy h:mm a')} · ${formatDistanceToNow(created, { addSuffix: true })}` : ''}
                        </div>
                      </div>
                      <div className="text-sm text-foreground/90 mt-1.5 whitespace-pre-wrap">{n.body}</div>
                    </div>
                    <button
                      onClick={() => handleDelete(n.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-1"
                      title="Delete note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </>
  );
}
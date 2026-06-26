import React, { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import MobileSelect from '@/components/common/MobileSelect';
import { Plus, Trash2, NotebookPen, Phone, Mail, MessageSquare, Users, Search, Voicemail, MoreHorizontal, Paperclip, X, Image, FileText, Loader2, ExternalLink } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

const TYPE_META = {
  note:     { label: 'Note',     icon: NotebookPen,   color: 'bg-muted text-muted-foreground' },
  call:     { label: 'Call',     icon: Phone,         color: 'bg-blue-100 text-blue-800' },
  voicemail:{ label: 'Voicemail',icon: Voicemail,     color: 'bg-amber-100 text-amber-800' },
  email:    { label: 'Email',    icon: Mail,          color: 'bg-indigo-100 text-indigo-800' },
  sms:      { label: 'SMS',      icon: MessageSquare, color: 'bg-green-100 text-green-800' },
  meeting:  { label: 'Meeting',  icon: Users,         color: 'bg-purple-100 text-purple-800' },
  research: { label: 'Research', icon: Search,        color: 'bg-slate-100 text-slate-800' },
  other:    { label: 'Other',    icon: MoreHorizontal,color: 'bg-muted text-muted-foreground' },
};

function makeId() {
  return (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36));
}

function isImage(url = '') {
  return /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(url);
}

export default function ClaimInternalNotes({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const fileInputRef = useRef(null);

  const [type, setType] = useState('note');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState([]); // [{name, url}]
  const [uploading, setUploading] = useState(false);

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

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded = await Promise.all(files.map(async (file) => {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        return { name: file.name, url: file_url };
      }));
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch {
      toast.error('Could not upload file. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (idx) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAdd = () => {
    const text = body.trim();
    if (!text && attachments.length === 0) {
      toast.error('Add a note or attachment before saving.');
      return;
    }
    const entry = {
      id: makeId(),
      created_at: new Date().toISOString(),
      author_email: user?.email || '',
      author_name: user?.full_name || user?.email || 'Unknown',
      type,
      body: text,
      attachments: attachments.length > 0 ? attachments : undefined,
    };
    const next = [entry, ...notes];
    setBody('');
    setType('note');
    setAttachments([]);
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

        {/* Attachment preview */}
        {attachments.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {attachments.map((att, idx) => (
              <div key={idx} className="relative flex items-center gap-2 bg-muted rounded-lg px-3 py-2 text-sm max-w-xs">
                {isImage(att.url)
                  ? <Image className="w-4 h-4 text-muted-foreground shrink-0" />
                  : <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                }
                <span className="truncate text-xs max-w-[160px]">{att.name}</span>
                <button onClick={() => removeAttachment(idx)} className="text-muted-foreground hover:text-destructive transition-colors ml-1">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx,.txt,.csv,.xls,.xlsx"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading
                ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                : <Paperclip className="w-4 h-4 mr-1.5" />}
              {uploading ? 'Uploading…' : 'Attach files'}
            </Button>
            <span className="text-[11px] text-muted-foreground">Images, PDFs, docs</span>
          </div>
          <Button onClick={handleAdd} disabled={saveMutation.isPending || uploading}>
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
              const noteAttachments = Array.isArray(n.attachments) ? n.attachments : [];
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
                      {n.body && <div className="text-sm text-foreground/90 mt-1.5 whitespace-pre-wrap">{n.body}</div>}

                      {/* Attachments */}
                      {noteAttachments.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {noteAttachments.map((att, idx) => (
                            isImage(att.url) ? (
                              <a key={idx} href={att.url} target="_blank" rel="noopener noreferrer" className="block">
                                <img
                                  src={att.url}
                                  alt={att.name}
                                  className="max-h-48 rounded-lg border border-border object-contain bg-muted cursor-zoom-in hover:opacity-90 transition-opacity"
                                />
                                <span className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                  <ExternalLink className="w-3 h-3" /> {att.name}
                                </span>
                              </a>
                            ) : (
                              <a
                                key={idx}
                                href={att.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg border border-border bg-muted hover:bg-muted/70 transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5 text-muted-foreground" />
                                {att.name}
                                <ExternalLink className="w-3 h-3 text-muted-foreground" />
                              </a>
                            )
                          ))}
                        </div>
                      )}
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
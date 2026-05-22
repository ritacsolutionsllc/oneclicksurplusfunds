import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Inbox, ThumbsUp, ThumbsDown } from 'lucide-react';

const FB_STATUSES = ['new', 'reviewed', 'planned', 'shipped', 'wont_do'];

const TYPE_BADGE = {
  idea: 'bg-blue-100 text-blue-900',
  bug: 'bg-red-100 text-red-900',
  question: 'bg-amber-100 text-amber-900',
  praise: 'bg-emerald-100 text-emerald-900',
  other: 'bg-muted text-muted-foreground',
};

export default function FeedbackInbox() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('all');

  const { data: feedback = [], isLoading: loadingFb } = useQuery({
    queryKey: ['admin_feedback'],
    queryFn: () => base44.entities.Feedback.list('-created_date', 300),
  });

  const { data: lessonFb = [], isLoading: loadingLf } = useQuery({
    queryKey: ['admin_lesson_feedback'],
    queryFn: () => base44.entities.LessonFeedback.list('-created_date', 300),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Feedback.update(id, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_feedback'] });
      toast.success('Updated');
    },
    onError: () => toast.error('Could not update'),
  });

  const filteredFeedback = useMemo(() => {
    if (filter === 'all') return feedback;
    return feedback.filter((f) => f.status === filter);
  }, [feedback, filter]);

  const lessonRollup = useMemo(() => {
    const map = new Map();
    for (const f of lessonFb) {
      const key = f.lesson_slug;
      const entry = map.get(key) || { slug: key, title: f.lesson_title || key, up: 0, down: 0, comments: [] };
      if (f.rating === 'up') entry.up += 1;
      else if (f.rating === 'down') entry.down += 1;
      if (f.comment) entry.comments.push({ comment: f.comment, rating: f.rating, created_date: f.created_date, user_email: f.user_email });
      map.set(key, entry);
    }
    return Array.from(map.values()).sort((a, b) => (b.up + b.down) - (a.up + a.down));
  }, [lessonFb]);

  return (
    <div className="space-y-10">
      {/* General feedback */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl flex items-center gap-2"><Inbox className="w-5 h-5" /> Product feedback</h2>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-44 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {FB_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Card className="overflow-hidden">
          {loadingFb ? (
            <div className="p-6 text-muted-foreground">Loading…</div>
          ) : filteredFeedback.length === 0 ? (
            <div className="p-6 text-muted-foreground text-sm">No feedback yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {filteredFeedback.map((f) => (
                <div key={f.id} className="p-5 grid md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-2 space-y-1.5">
                    <Badge className={`${TYPE_BADGE[f.type] || TYPE_BADGE.other} border-0 capitalize`}>{f.type}</Badge>
                    <div className="text-[11px] text-muted-foreground">
                      {format(new Date(f.created_date), 'MMM d, h:mm a')}
                    </div>
                  </div>
                  <div className="md:col-span-7">
                    <p className="text-sm whitespace-pre-wrap text-foreground/90">{f.message}</p>
                    <div className="text-[11px] text-muted-foreground mt-2 flex flex-wrap gap-x-3 gap-y-1">
                      {f.user_email && <span>{f.user_email}</span>}
                      {f.user_plan && <span>· {f.user_plan}</span>}
                      {f.page_path && <span>· {f.page_path}</span>}
                    </div>
                  </div>
                  <div className="md:col-span-3">
                    <Select
                      value={f.status || 'new'}
                      onValueChange={(status) => updateStatus.mutate({ id: f.id, status })}
                    >
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {FB_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Lesson feedback rollup */}
      <section>
        <h2 className="font-display text-2xl mb-4">Lesson ratings</h2>
        <Card className="overflow-hidden">
          {loadingLf ? (
            <div className="p-6 text-muted-foreground">Loading…</div>
          ) : lessonRollup.length === 0 ? (
            <div className="p-6 text-muted-foreground text-sm">No lesson ratings yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {lessonRollup.map((l) => (
                <div key={l.slug} className="p-5">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <div className="font-medium">{l.title}</div>
                      <div className="text-xs text-muted-foreground font-mono">{l.slug}</div>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="inline-flex items-center gap-1 text-emerald-700"><ThumbsUp className="w-3.5 h-3.5" /> {l.up}</span>
                      <span className="inline-flex items-center gap-1 text-red-700"><ThumbsDown className="w-3.5 h-3.5" /> {l.down}</span>
                    </div>
                  </div>
                  {l.comments.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {l.comments.slice(0, 5).map((c, i) => (
                        <li key={i} className="text-sm bg-muted/40 border border-border rounded-md p-3">
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-1">
                            {c.rating === 'up' ? '👍' : '👎'} · {c.user_email || 'anonymous'} · {format(new Date(c.created_date), 'MMM d')}
                          </div>
                          <div className="whitespace-pre-wrap">{c.comment}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LifeBuoy, Loader2 } from 'lucide-react';

const CATEGORIES = { billing: 'Billing', bug: 'Something is broken', data: 'Leads / data', county_rules: 'County rules', account: 'Account & team', feature_request: 'Feature request', other: 'Other' };
const STATUSES = ['open', 'in_progress', 'waiting_on_user', 'resolved', 'closed'];
const label = (s) => String(s || '').replace(/_/g, ' ');

function AdminReply({ ticket }) {
  const qc = useQueryClient();
  const [reply, setReply] = useState(ticket.admin_reply || '');
  const [status, setStatus] = useState(ticket.status || 'open');
  const save = useMutation({
    mutationFn: () => base44.entities.SupportTicket.update(ticket.id, {
      status,
      ...(reply.trim() && reply !== ticket.admin_reply ? { admin_reply: reply.trim(), replied_at: new Date().toISOString() } : {}),
    }),
    onSuccess: () => { toast.success('Ticket updated'); qc.invalidateQueries({ queryKey: ['tickets'] }); },
    onError: () => toast.error('Could not update the ticket'),
  });
  return (
    <div className="mt-3 space-y-2 border-t border-border pt-3">
      <Textarea rows={3} placeholder="Reply to the user (emailed to them)" value={reply} onChange={(e) => setReply(e.target.value)} />
      <div className="flex gap-2">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-48 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{label(s)}</SelectItem>)}</SelectContent>
        </Select>
        <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>Save</Button>
      </div>
    </div>
  );
}

export default function Support() {
  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === 'admin';
  const qc = useQueryClient();
  const [form, setForm] = useState({ subject: '', body: '', category: 'other', priority: 'normal' });
  const [filter, setFilter] = useState('active');

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['tickets', isAdmin],
    queryFn: () => base44.entities.SupportTicket.list('-created_date', isAdmin ? 200 : 50),
    enabled: !!user,
  });

  const create = useMutation({
    mutationFn: () => base44.entities.SupportTicket.create({
      subject: form.subject.trim().slice(0, 200),
      body: form.body.trim().slice(0, 5000),
      category: form.category,
      priority: form.priority,
      page_url: document.referrer ? String(document.referrer).slice(0, 300) : '',
      status: 'open',
    }),
    onSuccess: () => {
      toast.success("Ticket sent. We'll reply by email.");
      setForm({ subject: '', body: '', category: 'other', priority: 'normal' });
      qc.invalidateQueries({ queryKey: ['tickets'] });
    },
    onError: () => toast.error('Could not send the ticket. Email support@oneclickit.online instead.'),
  });

  const shown = tickets.filter((t) => filter === 'all' || !['resolved', 'closed'].includes(t.status));

  return (
    <div>
      <PageHeader eyebrow="Help" title="Support" description="Open a ticket and we'll reply by email, usually within one business day. You can also write to support@oneclickit.online." />
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10 grid grid-cols-1 lg:grid-cols-5 gap-8">
        {!isAdmin && (
          <form className="lg:col-span-2 bg-card border border-border rounded-xl p-5 space-y-3 h-fit" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
            <h2 className="font-semibold flex items-center gap-2"><LifeBuoy className="w-4 h-4" /> New ticket</h2>
            <Input required maxLength={200} placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(CATEGORIES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="normal">Normal</SelectItem><SelectItem value="high">High — blocking my work</SelectItem><SelectItem value="urgent">Urgent — claim deadline at risk</SelectItem></SelectContent>
            </Select>
            <Textarea required rows={6} maxLength={5000} placeholder="What happened, what you expected, and the claim or county involved. Please don't include SSNs or bank details." value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            <Button type="submit" className="w-full" disabled={create.isPending || !form.subject.trim() || !form.body.trim()}>{create.isPending ? 'Sending…' : 'Send ticket'}</Button>
          </form>
        )}

        <div className={isAdmin ? 'lg:col-span-5' : 'lg:col-span-3'}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">{isAdmin ? 'All tickets' : 'Your tickets'}</h2>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-36 h-8"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="all">All</SelectItem></SelectContent>
            </Select>
          </div>
          {isLoading && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
          {!isLoading && shown.length === 0 && <p className="text-sm text-muted-foreground">No tickets yet.</p>}
          <div className="space-y-3">
            {shown.map((t) => (
              <div key={t.id} className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{t.subject}</div>
                    <div className="text-xs text-muted-foreground">{String(t.created_date).slice(0, 10)} · {CATEGORIES[t.category] || label(t.category)}{isAdmin && t.user_email ? ` · ${t.user_email}` : ''}</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {t.priority !== 'normal' && <Badge variant="destructive">{t.priority}</Badge>}
                    <Badge variant="outline">{label(t.status)}</Badge>
                  </div>
                </div>
                <p className="text-sm mt-2 whitespace-pre-wrap text-muted-foreground">{t.body}</p>
                {!isAdmin && t.admin_reply && (
                  <div className="mt-3 border-l-2 border-primary pl-3 text-sm whitespace-pre-wrap"><div className="text-xs text-primary mb-1">Support replied {String(t.replied_at || '').slice(0, 10)}</div>{t.admin_reply}</div>
                )}
                {isAdmin && <AdminReply ticket={t} />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

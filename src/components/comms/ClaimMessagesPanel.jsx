import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import MobileSelect from '@/components/common/MobileSelect';
import { ChannelBadge, DeliveryBadge } from './CommsBadge';
import { Plus, Send, Eye, MessageSquare, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import CommTemplatePickerDialog from './CommTemplatePickerDialog';

const CHANNEL_OPTIONS = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'internal_note', label: 'Internal Note' },
  { value: 'call_log', label: 'Call Log' },
  { value: 'voicemail', label: 'Voicemail' },
  { value: 'mail', label: 'Mail' },
];

const CATEGORY_OPTIONS = [
  { value: 'document_request', label: 'Document Request' },
  { value: 'missing_docs_reminder', label: 'Missing Docs Reminder' },
  { value: 'signature_needed', label: 'Signature Needed' },
  { value: 'packet_submitted', label: 'Packet Submitted' },
  { value: 'county_followup_update', label: 'County Follow-up Update' },
  { value: 'deficiency_notice', label: 'Deficiency Notice' },
  { value: 'approval_update', label: 'Approval Update' },
  { value: 'payment_pending', label: 'Payment Pending' },
  { value: 'payment_received', label: 'Payment Received' },
  { value: 'stale_claim_reminder', label: 'Stale Claim Reminder' },
  { value: 'no_response_followup', label: 'No Response Follow-up' },
  { value: 'escalation_notice', label: 'Escalation Notice' },
  { value: 'internal_ops_note', label: 'Internal Ops Note' },
  { value: 'other', label: 'Other' },
];

const REVIEW_CATEGORIES = ['deficiency_notice', 'approval_update', 'escalation_notice', 'county_followup_update'];

export default function ClaimMessagesPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [form, setForm] = useState({
    channel: 'email',
    message_category: 'document_request',
    subject: '',
    body: '',
    recipient_email: '',
    delivery_status: 'draft',
  });

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['claim_messages', claim.id],
    queryFn: () => base44.entities.ClaimMessage.filter({ claim_id: claim.id }, '-created_date', 50),
    enabled: !!claim.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.ClaimMessage.create({
      ...data,
      claim_id: claim.id,
      county_name: claim.county_name,
      county_slug: claim.county_slug,
      sender_email: user?.email,
      sender_name: user?.full_name,
      requires_human_review: REVIEW_CATEGORIES.includes(data.message_category),
      sent_at: data.delivery_status === 'sent' ? new Date().toISOString() : null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_messages', claim.id] });
      setForm({ channel: 'email', message_category: 'document_request', subject: '', body: '', recipient_email: '', delivery_status: 'draft' });
      setShowForm(false);
      toast.success('Message logged');
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, delivery_status }) => base44.entities.ClaimMessage.update(id, {
      delivery_status,
      ...(delivery_status === 'sent' ? { sent_at: new Date().toISOString() } : {}),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['claim_messages', claim.id] }),
  });

  const handleTemplateApply = (template) => {
    setForm(f => ({
      ...f,
      subject: template.subject || '',
      body: template.body || '',
      channel: template.channel || f.channel,
      message_category: template.category || f.message_category,
    }));
    setTemplateDialogOpen(false);
  };

  const needsReview = messages.filter(m => m.requires_human_review && m.delivery_status === 'draft').length;

  return (
    <div className="space-y-4">
      {needsReview > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-warning-soft border border-warning-soft text-warning text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span><strong>{needsReview}</strong> message{needsReview > 1 ? 's' : ''} require human review before sending.</span>
        </div>
      )}

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            Communications
            <span className="text-sm font-sans text-muted-foreground">({messages.length})</span>
          </h3>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setTemplateDialogOpen(true)}>
              Use Template
            </Button>
            <Button size="sm" onClick={() => setShowForm(v => !v)}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Log Message
            </Button>
          </div>
        </div>

        {showForm && (
          <div className="border border-border rounded-lg p-4 mb-4 space-y-3 bg-muted/10">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Channel</Label>
                <div className="mt-1">
                  <MobileSelect value={form.channel} onValueChange={v => setForm(f => ({ ...f, channel: v }))} label="Channel" options={CHANNEL_OPTIONS} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <div className="mt-1">
                  <MobileSelect value={form.message_category} onValueChange={v => setForm(f => ({ ...f, message_category: v }))} label="Category" options={CATEGORY_OPTIONS} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <div className="mt-1">
                  <MobileSelect value={form.delivery_status} onValueChange={v => setForm(f => ({ ...f, delivery_status: v }))} label="Status" options={[
                    { value: 'draft', label: 'Draft' },
                    { value: 'sent', label: 'Sent' },
                    { value: 'delivered', label: 'Delivered' },
                  ]} />
                </div>
              </div>
            </div>
            {['email', 'sms'].includes(form.channel) && (
              <div>
                <Label className="text-xs">Recipient Email / Phone</Label>
                <Input className="mt-1" value={form.recipient_email} onChange={e => setForm(f => ({ ...f, recipient_email: e.target.value }))} placeholder="recipient@email.com" />
              </div>
            )}
            {form.channel === 'email' && (
              <div>
                <Label className="text-xs">Subject</Label>
                <Input className="mt-1" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="Email subject…" />
              </div>
            )}
            <div>
              <Label className="text-xs">Body / Notes</Label>
              <Textarea className="mt-1" rows={5} value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder="Message content or call summary…" />
            </div>
            {REVIEW_CATEGORIES.includes(form.message_category) && (
              <div className="flex items-center gap-2 text-xs text-warning">
                <AlertCircle className="w-3.5 h-3.5" />
                This category requires human review before sending.
              </div>
            )}
            <div className="flex gap-2">
              <Button size="sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending || !form.body.trim()}>
                <Send className="w-3.5 h-3.5 mr-1" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-6 text-center text-muted-foreground text-sm">Loading…</div>
        ) : messages.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground text-sm italic">No messages logged yet.</div>
        ) : (
          <div className="space-y-2">
            {messages.map(m => (
              <MessageRow
                key={m.id}
                message={m}
                expanded={expandedId === m.id}
                onToggle={() => setExpandedId(expandedId === m.id ? null : m.id)}
                onStatusChange={(status) => updateStatus.mutate({ id: m.id, delivery_status: status })}
              />
            ))}
          </div>
        )}
      </Card>

      <CommTemplatePickerDialog
        open={templateDialogOpen}
        onOpenChange={setTemplateDialogOpen}
        onApply={handleTemplateApply}
        claim={claim}
      />
    </div>
  );
}

function MessageRow({ message: m, expanded, onToggle, onStatusChange }) {
  const categoryLabel = CATEGORY_OPTIONS.find(c => c.value === m.message_category)?.label || m.message_category;

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer hover:bg-muted/20" onClick={onToggle}>
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <ChannelBadge channel={m.channel} />
          <span className="text-sm font-medium truncate max-w-xs">{m.subject || categoryLabel}</span>
          {m.requires_human_review && m.delivery_status === 'draft' && (
            <span className="text-[10px] bg-warning-soft text-warning px-1.5 py-0.5 rounded-full flex items-center gap-1">
              <Eye className="w-2.5 h-2.5" /> Review
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <DeliveryBadge status={m.delivery_status} />
          <span className="text-xs text-muted-foreground hidden sm:block">
            {m.created_date ? format(new Date(m.created_date), 'MMM d') : ''}
          </span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
        </div>
      </div>
      {expanded && (
        <div className="px-4 pb-4 border-t border-border bg-muted/5">
          <div className="pt-3 text-xs text-muted-foreground space-y-1 mb-3">
            {m.sender_name && <div>From: {m.sender_name} {m.sender_email ? `<${m.sender_email}>` : ''}</div>}
            {m.recipient_email && <div>To: {m.recipient_email}</div>}
            <div>Category: {categoryLabel}</div>
            {m.sent_at && <div>Sent: {format(new Date(m.sent_at), 'MMM d, yyyy h:mm a')}</div>}
          </div>
          {m.body && (
            <div className="text-sm bg-card rounded-md p-3 border border-border whitespace-pre-wrap leading-relaxed">
              {m.body}
            </div>
          )}
          {m.delivery_status === 'draft' && (
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => onStatusChange('sent')}>
                <Send className="w-3 h-3 mr-1" /> Mark Sent
              </Button>
              <Button size="sm" variant="outline" onClick={() => onStatusChange('cancelled')}>Cancel</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
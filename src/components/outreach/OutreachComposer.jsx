import React, { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import MobileSelect from '@/components/common/MobileSelect';
import { Send } from 'lucide-react';
import { OUTREACH_TEMPLATES, renderTemplate } from '@/lib/outreachTemplates';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

const TEMPLATE_OPTIONS = OUTREACH_TEMPLATES.map((t) => ({ value: t.id, label: t.label }));

export default function OutreachComposer({ claim, user, onSent }) {
  const [templateId, setTemplateId] = useState(OUTREACH_TEMPLATES[0].id);
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const template = useMemo(() => OUTREACH_TEMPLATES.find((t) => t.id === templateId), [templateId]);

  React.useEffect(() => {
    if (!template || !claim) return;
    const rendered = renderTemplate(template, {
      claimant: claim.owner_name,
      county: claim.county_name,
      state: claim.state,
      amount: claim.amount,
      your_name: user?.full_name,
    });
    setSubject(rendered.subject);
    setMessage(rendered.body);
  }, [templateId, claim, user, template]);

  const send = async () => {
    if (!toEmail || !subject || !message) {
      toast.error('Recipient, subject, and message are required');
      return;
    }
    setBusy(true);
    try {
      const res = await base44.functions.invoke('sendOutreachEmail', {
        claim_id: claim.id,
        to_email: toEmail,
        subject,
        message,
        from_name: user?.full_name,
      });
      if (res.data?.ok) {
        toast.success(`Email sent — ${res.data.used}/${res.data.limit} used today`);
        onSent?.();
      } else {
        toast.error(res.data?.message || 'Failed to send');
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to send');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <h3 className="font-display text-xl flex items-center gap-2 mb-1">
        <Send className="w-5 h-5 text-primary" /> Outreach composer
      </h3>
      <p className="text-sm text-muted-foreground mb-4">
        Send templated, county-aware outreach. Each send is logged automatically to the claim timeline.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <div>
          <Label>Template</Label>
          <MobileSelect value={templateId} onValueChange={setTemplateId} label="Template" options={TEMPLATE_OPTIONS} />
        </div>
        <div>
          <Label>Send to (claimant email on file)</Label>
          <Input type="email" value={toEmail} onChange={(e) => setToEmail(e.target.value)} placeholder="claimant@example.com" />
          <p className="text-xs text-muted-foreground mt-1">Must match the claimant&apos;s email saved on this claim.</p>
        </div>
      </div>

      <div className="mb-3">
        <Label>Subject</Label>
        <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>

      <div className="mb-3">
        <Label>Message</Label>
        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={10} />
      </div>

      <div className="flex justify-end">
        <Button onClick={send} disabled={busy}>
          <Send className="w-4 h-4 mr-1.5" />
          {busy ? 'Sending…' : 'Send email'}
        </Button>
      </div>
    </Card>
  );
}
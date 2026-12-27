import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, Copy, Check, MessageSquare, Mail, Mic } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';

export default function LeadMessageComposer({ lead, county, open, onOpenChange }) {
  const [messages, setMessages] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState('');

  async function generate() {
    setLoading(true);
    setMessages(null);
    try {
      // Server-built prompt (leadAssist): the browser no longer shapes the prompt.
      const res = await base44.functions.invoke('leadAssist', { op: 'draft_messages', lead_id: lead.id });
      const messages = res?.data?.messages;
      if (!messages?.sms && !messages?.email_body) throw new Error('empty');
      setMessages(messages);
    } catch (e) {
      toast.error('Could not generate messages. Please try again.');
    }
    setLoading(false);
  }

  function copyText(text, key) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
    toast.success('Copied to clipboard');
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Outreach Composer
          </DialogTitle>
        </DialogHeader>

        <div className="text-sm text-muted-foreground">
          Personalized messages for <span className="font-medium text-foreground">{lead?.owner_name || 'this owner'}</span>
          {lead?.surplus_amount ? ` — $${lead.surplus_amount.toLocaleString()} surplus` : ''}.
        </div>

        {!messages && (
          <Button onClick={generate} disabled={loading} className="w-full">
            {loading
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating messages…</>
              : <><Sparkles className="w-4 h-4 mr-2" /> Generate Outreach Messages</>}
          </Button>
        )}

        {messages && (
          <>
            <Tabs defaultValue="sms">
              <TabsList className="w-full">
                <TabsTrigger value="sms" className="flex-1">
                  <MessageSquare className="w-3.5 h-3.5 mr-1.5" /> SMS
                </TabsTrigger>
                <TabsTrigger value="email" className="flex-1">
                  <Mail className="w-3.5 h-3.5 mr-1.5" /> Email
                </TabsTrigger>
                <TabsTrigger value="voicemail" className="flex-1">
                  <Mic className="w-3.5 h-3.5 mr-1.5" /> Voicemail
                </TabsTrigger>
              </TabsList>

              <TabsContent value="sms" className="mt-3">
                <MessageBlock
                  label="SMS (160 chars)"
                  text={messages.sms}
                  id="sms"
                  copied={copied}
                  onCopy={copyText}
                />
              </TabsContent>

              <TabsContent value="email" className="mt-3 space-y-3">
                <MessageBlock
                  label="Subject line"
                  text={messages.email_subject}
                  id="email_subject"
                  copied={copied}
                  onCopy={copyText}
                />
                <MessageBlock
                  label="Email body"
                  text={messages.email_body}
                  id="email_body"
                  copied={copied}
                  onCopy={copyText}
                  multiline
                />
              </TabsContent>

              <TabsContent value="voicemail" className="mt-3">
                <MessageBlock
                  label="Voicemail script (~25 sec)"
                  text={messages.voicemail_script}
                  id="voicemail"
                  copied={copied}
                  onCopy={copyText}
                  multiline
                />
              </TabsContent>
            </Tabs>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={generate} disabled={loading}>
                <Sparkles className="w-4 h-4 mr-2" /> Regenerate
              </Button>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MessageBlock({ label, text, id, copied, onCopy, multiline }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
        <button
          onClick={() => onCopy(text, id)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {copied === id ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
          {copied === id ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className={`text-sm leading-relaxed ${multiline ? 'whitespace-pre-wrap' : ''}`}>{text}</p>
    </div>
  );
}
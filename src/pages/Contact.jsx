import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Mail, MessageCircle, Clock, Send, Loader2, CheckCircle2, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro } from '@/lib/plan';
import SupportTierPanel from '@/components/contact/SupportTierPanel';

const SUPPORT_EMAIL = 'support@oneclicksurplusfunds.com';

export default function Contact() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);
  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    topic: userIsPro ? 'Priority support' : 'General',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.message.trim()) {
      toast.error('Please add your email and a message.');
      return;
    }
    setSending(true);
    // Build a mailto fallback so the message reaches us even without a backend mailer
    const subject = encodeURIComponent(`[SurplusFunds] ${form.topic} — ${form.name || form.email}`);
    const body = encodeURIComponent(
      `From: ${form.name || '(no name)'} <${form.email}>\nTopic: ${form.topic}\n\n${form.message}`
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    setTimeout(() => {
      setSent(true);
      setSending(false);
    }, 400);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-10 py-12 lg:py-16 animate-fade-in">
      <div className="text-[11px] tracking-[0.24em] uppercase text-accent-foreground/80 mb-3">
        Contact
      </div>
      <h1 className="font-display text-4xl lg:text-5xl leading-tight">Get in touch</h1>
      <p className="text-muted-foreground mt-4 text-lg max-w-2xl">
        Questions about the platform, a county playbook, billing, or partnerships? We read every
        message and usually reply within one business day.
      </p>

      {/* Under-construction banner */}
      <div className="mt-8 rounded-xl border border-warning-soft bg-warning-soft p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-warning-soft text-warning flex items-center justify-center flex-shrink-0 border border-warning-soft">
          <Wrench className="w-4 h-4 animate-pulse-soft" />
        </div>
        <div className="flex-1">
          <div className="font-medium text-foreground">This page is under construction</div>
          <div className="text-sm text-muted-foreground mt-1">
            We're upgrading our contact &amp; support system and expect everything to be fully working within the next 24 hours.
            In the meantime, email us directly at{' '}
            <a className="underline font-medium" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Thanks for your patience!
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-10">
        {/* Contact methods */}
        <div className="space-y-4">
          <SupportTierPanel userIsPro={userIsPro} />

          <Card className="p-5">
            <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
              <Mail className="w-3.5 h-3.5 text-accent" /> Email
            </div>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-display text-xl mt-2 block hover:text-accent transition-colors break-all"
            >
              {SUPPORT_EMAIL}
            </a>
            <div className="text-xs text-muted-foreground mt-1">Best for support & detailed questions.</div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
              <MessageCircle className="w-3.5 h-3.5 text-accent" /> In-app
            </div>
            <div className="font-display text-xl mt-2 leading-tight">Use any page's help link</div>
            <div className="text-xs text-muted-foreground mt-1">
              Logged-in members can reach us directly from the Dashboard.
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
              <Clock className="w-3.5 h-3.5 text-accent" /> Hours
            </div>
            <div className="font-display text-xl mt-2 leading-tight">Mon–Fri · 9a–6p PT</div>
            <div className="text-xs text-muted-foreground mt-1">Weekend replies are best-effort.</div>
          </Card>
        </div>

        {/* Form */}
        <Card className="p-6 lg:col-span-2">
          {sent ? (
            <div className="text-center py-10">
              <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
              <h2 className="font-display text-2xl mt-4">Message ready to send</h2>
              <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
                Your email app should have opened with your message pre-filled. If it didn't, email us directly at{' '}
                <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
              </p>
              <Button variant="outline" className="mt-5" onClick={() => { setSent(false); setForm({ name: '', email: '', topic: 'General', message: '' }); }}>
                Send another
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-2xl">Send a message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="name">Your name</Label>
                  <Input id="name" className="mt-1.5" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="email">Email <span className="text-destructive">*</span></Label>
                  <Input id="email" type="email" required className="mt-1.5" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div>
                <Label htmlFor="topic">Topic</Label>
                <select
                  id="topic"
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {userIsPro && <option>Priority support</option>}
                  <option>General</option>
                  <option>Sales & plans</option>
                  <option>Billing</option>
                  <option>Bug report</option>
                  <option>Partnership</option>
                </select>
              </div>
              <div>
                <Label htmlFor="message">Message <span className="text-destructive">*</span></Label>
                <Textarea id="message" required rows={6} className="mt-1.5" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us how we can help…" />
              </div>
              <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
                <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground">
                  ← About the platform
                </Link>
                <Button type="submit" disabled={sending}>
                  {sending ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Send className="w-4 h-4 mr-1.5" />}
                  Send message
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
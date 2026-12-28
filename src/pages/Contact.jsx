import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Mail, MessageCircle, Clock, Send, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess } from '@/lib/plan';
import SupportTierPanel from '@/components/contact/SupportTierPanel';

const SUPPORT_EMAIL = 'support@oneclickit.online';

export default function Contact() {
  const { data: user } = useCurrentUser();
  const userIsPro = hasProAccess(user?.plan);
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

      <div className="mt-8 rounded-xl border border-success-soft bg-success-soft p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-card text-success flex items-center justify-center flex-shrink-0 border border-success-soft">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div className="flex-1">
          <div className="font-medium text-foreground">Responsive support for operators</div>
          <div className="text-sm text-muted-foreground mt-1">
            We handle platform questions, billing help, playbook feedback, and partnership inquiries with care. For sensitive claim details, include only the minimum information needed and we’ll follow up securely.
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

          <a
            href="https://whatsapp.com/channel/0029Vb8WOyCIiRokBH5IBg3D"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-green-600/40 bg-green-600/10 hover:bg-green-600/20 transition-colors px-5 py-4 text-green-500 font-medium text-sm"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current flex-shrink-0" xmlns="http://www.w3.org/2000/svg">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Join our WhatsApp Channel
          </a>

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
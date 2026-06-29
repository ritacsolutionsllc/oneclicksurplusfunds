import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';
import { Copy, Check, MessageSquare, Phone, Mail, ArrowRight } from 'lucide-react';

const SCRIPTS = [
  {
    id: 'hook',
    label: 'First Message — Hook',
    channel: 'DM / Text',
    icon: MessageSquare,
    color: 'text-primary',
    bg: 'bg-primary/10',
    text: `Hey — quick question.

Have you ever looked into surplus funds from foreclosures?

I've been finding real leads where people are owed $10k–$40k+ and most don't even know it exists.`,
  },
  {
    id: 'followup_interested',
    label: 'If They Respond — Send Tool',
    channel: 'DM / Text',
    icon: MessageSquare,
    color: 'text-info',
    bg: 'bg-info-soft',
    text: `I built a tool that finds these leads + shows exactly how to claim them.

Want me to send you a couple real ones?`,
  },
  {
    id: 'send_leads',
    label: 'Send Real Leads (This Closes)',
    channel: 'DM / Text / Email',
    icon: Mail,
    color: 'text-success',
    bg: 'bg-success-soft',
    text: `Here are a few from today:

$42,300 — Miami-Dade County
$18,900 — Los Angeles County
$27,500 — Maricopa County, AZ

These are legit — straight from county records.

You can see them here: [YOUR_LINK]`,
  },
  {
    id: 'no_reply_followup',
    label: 'Follow-Up (No Reply)',
    channel: 'DM / Text',
    icon: MessageSquare,
    color: 'text-warning',
    bg: 'bg-warning-soft',
    text: `Most people don't realize these funds exist.

Even one claim can be $5k–$20k.

Worth checking out if you're into side income.`,
  },
  {
    id: 'close_to_paid',
    label: 'Close to Paid (After Signup)',
    channel: 'Text / Call',
    icon: Phone,
    color: 'text-success',
    bg: 'bg-success-soft',
    text: `Want help closing your first deal?

I can show you exactly what to say to the property owner — takes about 5 minutes.

When's a good time to connect?`,
  },
  {
    id: 'call_opener',
    label: 'Cold Call Opener',
    channel: 'Phone',
    icon: Phone,
    color: 'text-status-new',
    bg: 'bg-new-soft',
    text: `Hi, is this [Owner Name]?

My name is [Your Name] — I'm reaching out because I found your name on a county record showing there may be unclaimed funds from a property you owned at [Address].

This is a real surplus from the sale — I help property owners recover these. It takes about 10 minutes and costs you nothing upfront.

Is that something you'd like to know more about?`,
  },
  {
    id: 'voicemail',
    label: 'Voicemail Script',
    channel: 'Voicemail',
    icon: Phone,
    color: 'text-muted-foreground',
    bg: 'bg-muted/40',
    text: `Hi [Name], this is [Your Name] calling about unclaimed funds from a property you may have owned.

There's a time-sensitive opportunity to recover money that's sitting with the county — I have the details ready for you.

Please call me back at [Your Number] — I'll be quick, I promise. Talk soon.`,
  },
];

function ScriptCard({ script }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(script.text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Card className="overflow-hidden">
      <div className={`flex items-center gap-2 px-5 py-3 border-b border-border ${script.bg}`}>
        <script.icon className={`w-4 h-4 ${script.color}`} />
        <span className="font-medium text-sm">{script.label}</span>
        <span className="ml-auto text-xs text-muted-foreground px-2 py-0.5 rounded bg-background/60 border border-border">
          {script.channel}
        </span>
      </div>
      <div className="p-5">
        <pre className="whitespace-pre-wrap text-sm text-foreground/90 font-sans leading-relaxed">
          {script.text}
        </pre>
        <Button variant="outline" size="sm" className="mt-4" onClick={copy}>
          {copied ? <><Check className="w-3.5 h-3.5 mr-1.5 text-success" />Copied!</> : <><Copy className="w-3.5 h-3.5 mr-1.5" />Copy script</>}
        </Button>
      </div>
    </Card>
  );
}

export default function OutreachScripts() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />

      <div className="max-w-3xl mx-auto px-5 py-12 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-primary bg-primary/10 px-3 py-1.5 rounded-full">
            Scripts & Outreach
          </div>
          <h1 className="font-display text-4xl text-foreground">Outreach Scripts</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Proven scripts to move prospects from curious → signed up → paying.
            Copy, paste, and customize with your name and lead details.
          </p>
        </div>

        {/* Funnel guide */}
        <Card className="p-5 bg-muted/30 border-dashed">
          <div className="text-xs tracking-widest uppercase text-muted-foreground mb-3">Conversion funnel</div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {['First message', 'They respond', 'Send leads', 'Follow up', 'Close to paid'].map((step, i, arr) => (
              <React.Fragment key={step}>
                <span className="px-2.5 py-1 rounded-full bg-background border border-border font-medium">{step}</span>
                {i < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />}
              </React.Fragment>
            ))}
          </div>
        </Card>

        {/* Where to find users */}
        <Card className="p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" /> Where to find your first users
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            {[
              { title: 'Facebook Groups', items: ['Real Estate Investors', 'Foreclosure Investing', 'Wholesaling Houses'] },
              { title: 'Reddit', items: ['r/realestateinvesting', 'r/Entrepreneur', 'r/personalfinance'] },
              { title: 'YouTube Comments', items: ['Foreclosure videos', 'Side hustle channels', 'Tax sale tutorials'] },
            ].map(({ title, items }) => (
              <div key={title}>
                <div className="text-xs tracking-widest uppercase text-muted-foreground mb-2">{title}</div>
                <ul className="space-y-1">
                  {items.map(item => <li key={item} className="text-foreground/80">• {item}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        {/* Script cards */}
        <div className="space-y-5">
          {SCRIPTS.map(script => <ScriptCard key={script.id} script={script} />)}
        </div>
      </div>

      <AppFooter />
    </div>
  );
}
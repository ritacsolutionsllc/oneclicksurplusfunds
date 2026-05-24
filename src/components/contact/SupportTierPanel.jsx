import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, MessageSquare, Mail, Lock, Sparkles } from 'lucide-react';

const PRO_PHONE = '+1 (888) 555-0144';
const PRO_CHAT_URL = 'mailto:priority@oneclicksurplusfunds.com?subject=Pro%20Live%20Chat';

export default function SupportTierPanel({ userIsPro }) {
  if (userIsPro) {
    return (
      <Card className="p-5 border-accent/50 bg-accent/5">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-accent-foreground">
          <Sparkles className="w-3.5 h-3.5" /> Pro priority support
        </div>
        <div className="font-display text-xl mt-2 leading-tight">You get phone & live chat</div>
        <div className="text-xs text-muted-foreground mt-1 mb-4">
          Skip the queue — we respond to Pro within 2 business hours.
        </div>

        <div className="space-y-2">
          <a href={`tel:${PRO_PHONE.replace(/[^+\d]/g, '')}`} className="flex items-center gap-3 p-3 rounded-md border border-border hover:bg-muted/40 transition-colors">
            <Phone className="w-4 h-4 text-accent" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">Call support</div>
              <div className="text-xs text-muted-foreground">{PRO_PHONE} · Mon–Fri 9a–6p PT</div>
            </div>
          </a>
          <a href={PRO_CHAT_URL} className="flex items-center gap-3 p-3 rounded-md border border-border hover:bg-muted/40 transition-colors">
            <MessageSquare className="w-4 h-4 text-accent" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">Start a live chat</div>
              <div className="text-xs text-muted-foreground">Real human, real-time, business hours</div>
            </div>
          </a>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
        <Mail className="w-3.5 h-3.5 text-accent" /> Your support
      </div>
      <div className="font-display text-xl mt-2 leading-tight">Email support included</div>
      <div className="text-xs text-muted-foreground mt-1 mb-4">
        We reply within 1 business day. Use the form to send your question.
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-3 p-3 rounded-md border border-dashed border-border opacity-70">
          <Lock className="w-4 h-4 text-muted-foreground" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium">Phone support</div>
            <div className="text-xs text-muted-foreground">Pro only</div>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-md border border-dashed border-border opacity-70">
          <Lock className="w-4 h-4 text-muted-foreground" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium">Live chat</div>
            <div className="text-xs text-muted-foreground">Pro only · 2-hour response</div>
          </div>
        </div>
      </div>

      <Link to="/upgrade">
        <Button className="w-full mt-4 bg-accent text-accent-foreground hover:bg-accent/90">
          Upgrade for phone & live chat
        </Button>
      </Link>
    </Card>
  );
}
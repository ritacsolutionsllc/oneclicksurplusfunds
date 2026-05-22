import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LifeBuoy, Phone, MessageSquare, Mail, ArrowRight } from 'lucide-react';

export default function SupportCard({ userIsPro }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
            <LifeBuoy className="w-3.5 h-3.5" /> Need help?
          </div>
          <h3 className="font-display text-xl mt-1.5">
            {userIsPro ? 'Pro priority support is on.' : 'Send us a question.'}
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            {userIsPro
              ? 'Reach us by phone or live chat for fastest response — or send a detailed message.'
              : 'Email support included. Pro users get phone & live chat for under-2-hour responses.'}
          </p>

          <div className="flex flex-wrap gap-2 mt-3 text-xs">
            <Pill icon={Mail} label="Email" enabled />
            <Pill icon={Phone} label="Phone" enabled={userIsPro} />
            <Pill icon={MessageSquare} label="Live chat" enabled={userIsPro} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        <Link to="/contact">
          <Button size="sm">
            Contact us <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
        {!userIsPro && (
          <Link to="/upgrade">
            <Button size="sm" variant="outline">Unlock priority support</Button>
          </Link>
        )}
      </div>
    </Card>
  );
}

function Pill({ icon: Icon, label, enabled }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border ${
        enabled
          ? 'bg-accent/15 border-accent/30 text-accent-foreground'
          : 'border-dashed border-border text-muted-foreground opacity-70'
      }`}
    >
      <Icon className="w-3 h-3" />
      {label}
      {!enabled && <span className="text-[9px] tracking-widest uppercase">Pro</span>}
    </span>
  );
}
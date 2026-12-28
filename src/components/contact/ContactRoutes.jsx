import React from 'react';
import { CreditCard, LifeBuoy, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const ROUTES = [
  { icon: CreditCard, title: 'Sales', text: 'Plans, team seats, and demos.', topic: 'Sales & plans', cta: 'Ask about plans' },
  { icon: LifeBuoy, title: 'Support', text: 'Help with your account, billing, or a claim.', topic: 'Product support', cta: 'Get support' },
  { icon: ShieldCheck, title: 'Compliance & privacy', text: 'Data requests, legal notices, or a concern about how someone contacted you.', topic: 'Compliance & privacy', cta: 'Contact compliance' },
];

export default function ContactRoutes({ onPick }) {
  return (
    <div className="grid sm:grid-cols-3 gap-4 mt-8">
      {ROUTES.map((r) => (
        <Card key={r.title} className="p-5 flex flex-col items-start">
          <r.icon className="w-5 h-5 text-primary mb-3" aria-hidden="true" />
          <h2 className="font-display text-xl text-foreground">{r.title}</h2>
          <p className="text-sm text-muted-foreground mt-1 mb-4 flex-1">{r.text}</p>
          <Button variant="outline" size="sm" onClick={() => onPick(r.topic)}>{r.cta}</Button>
        </Card>
      ))}
    </div>
  );
}

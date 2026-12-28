import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const FAQS = [
  {
    q: 'Is this a government website?',
    a: 'No. OneClick Surplus Funds is a private research, workflow, and operations platform. We are not affiliated with any government agency or state treasury.',
  },
  {
    q: 'Can I search official state unclaimed property for free?',
    a: 'Yes. Official state unclaimed-property searches are free through government programs such as your state treasury and MissingMoney/NAUPA. Our platform is a paid workflow and operations layer on top of public records — it does not replace those free official searches.',
  },
  {
    q: 'What is included in the free plan?',
    a: 'The free plan lets you explore the product: up to 2 active claims in the pipeline, a masked lead preview, document tracking basics, and the public county claim guides, state directory, and glossary. Lesson tracks and county playbooks are part of Pro.',
  },
  {
    q: 'Do I need Pro to convert leads into claims?',
    a: 'Starter and above include the lead-to-claim workflow and claim tracking. Pro adds unlimited claims, OSINT and skip tracing, outreach, lessons and county playbooks, and the Pro Hub.',
  },
  {
    q: 'Are agreements and outreach included in every plan?',
    a: 'Every plan tracks claims and documents, with limits that grow by plan. Outreach, agreements, and e-signatures are part of Pro, Agency, and Agency Plus. The plan cards above list what each one includes.',
  },
  {
    q: 'Can I change plans or cancel anytime?',
    a: 'Yes. You can upgrade, downgrade, or cancel at any time. Paid plans bill securely through Stripe and start with a 7-day free trial.',
  },
];

export default function PricingFAQ() {
  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="font-display text-3xl text-foreground text-center mb-2">Billing &amp; product FAQ</h2>
      <p className="text-muted-foreground text-center mb-8">Straight answers about plans, official searches, and what's included.</p>
      <Accordion type="single" collapsible className="space-y-3">
        {FAQS.map((f, i) => (
          <AccordionItem key={i} value={`item-${i}`} className="border border-border rounded-xl px-4 bg-card">
            <AccordionTrigger className="text-left font-medium text-foreground hover:no-underline">{f.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
import React, { useEffect } from 'react';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';

const FAQS = [
  ['What are surplus funds?', 'When a property is sold at a tax auction or foreclosure for more than the debt owed, the leftover money is the surplus (also called overage or excess proceeds). It belongs to the former owner, who usually must file a claim before a deadline.'],
  ['Is this legal?', 'Yes. Recovering surplus funds is a legal business, but rules differ by state and county, including fee caps, contact timing, and licensing. The guide shows you what to check, and you should confirm current rules with a licensed attorney.'],
  ['How much money can be recovered?', 'It varies widely. Some files are worth thousands, many are dead ends after liens and other claims. The guide teaches you to calculate the owner\'s net claimable amount first. No income is guaranteed.'],
  ['Do I need a license?', 'It depends on the state. Some require licensing or bonding, and some restrict non-attorneys entirely. The guide covers where to look and the questions to ask before you start.'],
  ['How long does the process take?', 'Counties can take weeks to months to process a claim. The guide includes a 30-day plan to get from learning to your first compliant file, and sets realistic expectations for the first 90 days.'],
];

export default function BookFaq() {
  useEffect(() => {
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    });
    document.head.appendChild(el);
    return () => el.remove();
  }, []);

  return (
    <section className="bg-background py-16">
      <div className="max-w-3xl mx-auto px-6">
        <h2 className="font-display text-3xl sm:text-4xl text-center text-foreground">Frequently Asked Questions</h2>
        <Accordion type="single" collapsible className="mt-8">
          {FAQS.map(([q, a], i) => (
            <AccordionItem key={q} value={`faq-${i}`}>
              <AccordionTrigger className="text-left text-foreground">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
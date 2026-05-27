import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const FAQS = [
  {
    q: 'Is SurplusFunds legal advice?',
    a: 'No. SurplusFunds is an education and operations platform for surplus-funds operators. Nothing in the app — playbooks, lessons, generated agreements, or AI output — is legal advice. State laws vary, and edge cases (estates, competing claimants, court-supervised funds) should involve a licensed attorney.',
  },
  {
    q: 'How is SurplusFunds different from a lead-list subscription?',
    a: 'Most competitors give you a list and stop there. SurplusFunds adds the operating system around the lead: county playbooks with fee caps and deadlines, claim workspace with stages, document checklists, signed agreements, contact logs, OSINT enrichment, alerts, and recovery metrics.',
  },
  {
    q: 'Do I need experience to use the platform?',
    a: 'No. The Learn section starts with the fundamentals — how surplus funds are created, who can claim them, and the rules that vary by state. Pro members get the full curriculum plus county-by-county playbooks built for real-world operators.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. All Starter and Pro plans are managed through Stripe and can be cancelled from your billing portal. Pro monthly includes a 14-day trial; annual plans include a 7-day trial.',
  },
  {
    q: 'Do you provide skip tracing?',
    a: 'Pro members get OSINT enrichment built into the workspace, including an Enformion-powered lookup for claim research. You can also import existing skip-trace data and keep everything tied to the claim record.',
  },
  {
    q: 'Is my data private?',
    a: 'Your claims, leads, and contact logs are scoped to your account. Admins on shared accounts can access the data their plan permits. See Trust & Compliance for our anti-scam stance and data-handling principles.',
  },
];

export default function LandingFAQ() {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <section className="py-16 lg:py-24 px-6 lg:px-10">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="text-[11px] tracking-[0.24em] uppercase text-primary mb-3">Frequently asked</div>
          <h2 className="font-display text-4xl text-foreground">Common questions</h2>
        </div>
        <div className="divide-y divide-border border border-border rounded-xl bg-card">
          {FAQS.map((faq, idx) => {
            const open = idx === openIdx;
            return (
              <button
                key={faq.q}
                onClick={() => setOpenIdx(open ? -1 : idx)}
                className="w-full text-left p-5 hover:bg-muted/30 transition-colors"
                aria-expanded={open}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="font-medium text-foreground">{faq.q}</div>
                  <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
                </div>
                {open && (
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{faq.a}</p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
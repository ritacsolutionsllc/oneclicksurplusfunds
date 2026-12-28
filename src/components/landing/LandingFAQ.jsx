import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const FAQS = [
  {
    q: 'Is OneClick Surplus Funds legal advice?',
    a: 'No. OneClick Surplus Funds is an education and operations platform for surplus-funds operators. Nothing in the app — playbooks, lessons, generated agreements, or AI output — is legal advice. State laws vary, and edge cases (estates, competing claimants, court-supervised funds) should involve a licensed attorney.',
  },
  {
    q: 'How is OneClick Surplus Funds different from a lead-list subscription?',
    a: 'A list gives you names and amounts. OneClick Surplus Funds also gives you a place to work them: a claim workspace, document checklists, agreements, contact logs, owner research, and reporting. Which of these you get depends on your plan.',
  },
  {
    q: 'Do I need experience to use the platform?',
    a: 'No. The Learn section starts with the fundamentals — how surplus funds are created, who can claim them, and the rules that vary by state. Pro members get the full curriculum plus county-by-county playbooks.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Paid plans are managed through Stripe and can be cancelled from Billing. Every paid plan starts with a 7-day free trial.',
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
              <div key={faq.q}>
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? -1 : idx)}
                    className="w-full text-left p-5 hover:bg-muted/30 transition-colors flex items-center justify-between gap-4 font-medium text-foreground"
                    aria-expanded={open}
                    aria-controls={`landing-faq-${idx}`}
                  >
                    {faq.q}
                    <ChevronDown className={cn('w-4 h-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
                  </button>
                </h3>
                <p id={`landing-faq-${idx}`} hidden={!open} className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
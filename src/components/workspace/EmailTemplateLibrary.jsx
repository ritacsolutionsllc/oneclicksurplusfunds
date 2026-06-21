import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mail, Copy, Check, Search, ChevronDown, ChevronUp, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const CATEGORIES = ['All', 'Initial Contact', 'Document Request', 'Follow-Up', 'Status Update', 'Closure'];

const TEMPLATES = [
  {
    id: 'initial_intro',
    category: 'Initial Contact',
    title: 'Initial introduction — surplus funds',
    subject: 'Possible surplus funds in your name — [County], [State]',
    body: `Hi [Claimant Name],

My name is [Your Name], and I specialize in helping property owners recover surplus funds — money left over after a tax sale or foreclosure that belongs to you by law.

Based on public records, there may be surplus funds held by [County] County, [State] in connection with a property you previously owned at [Property Address]. The estimated amount on file is approximately $[Amount].

These funds have a filing deadline and can be forfeited if not claimed in time. I'd be happy to walk you through the process at no upfront cost to you — my fee is only collected if and when you receive your funds.

Would you be open to a 10-minute call this week to go over the details?

Best regards,
[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'initial_heir',
    category: 'Initial Contact',
    title: 'Initial contact — heir / estate claim',
    subject: 'Potential estate funds — [Decedent Name]',
    body: `Hi [Heir Name],

I'm reaching out because public records indicate there may be unclaimed surplus funds connected to the estate of [Decedent Name], related to a property at [Property Address] in [County] County, [State].

As a potential heir or estate representative, you may have a legal right to claim these funds. The process typically requires documentation such as a death certificate, proof of relationship, and possibly a short probate proceeding depending on the amount.

I help families navigate this process and only collect a fee when funds are successfully recovered. I'm happy to answer any questions with no obligation.

Please feel free to call or email me at your convenience.

Warm regards,
[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'doc_request_basic',
    category: 'Document Request',
    title: 'Document request — standard ID & deed',
    subject: 'Documents needed for your surplus funds claim — Action Required',
    body: `Hi [Claimant Name],

I'm following up on your surplus funds claim for the property at [Property Address] in [County] County, [State].

To move forward with filing, I need the following documents from you:

1. Copy of a valid government-issued photo ID (driver's license or passport)
2. Proof of ownership — a copy of your recorded deed or property tax record for [Property Address]
3. Completed and signed claim form (attached / enclosed)
${`4. [Any additional county-specific requirement]`}

Please send these to me by [Due Date] so we can meet the county's filing deadline of [Deadline Date].

You can email scanned copies to [Your Email], text photos to [Your Phone], or mail originals to [Your Mailing Address].

If you have any questions about what's needed, please don't hesitate to reach out.

Thank you,
[Your Name]`,
  },
  {
    id: 'doc_request_notary',
    category: 'Document Request',
    title: 'Document request — notarization reminder',
    subject: 'Action needed: Notarization required for [County] claim',
    body: `Hi [Claimant Name],

Quick update on your claim — [County] County requires the claim form to be notarized before submission.

What you need to do:
1. Print the attached claim form
2. Sign it in front of a notary public (do NOT sign before seeing the notary)
3. Return the notarized form to me by [Due Date]

Where to get notarized: Most UPS Store, FedEx Office, banks, and credit unions offer notary services for a small fee (usually $5–15). Some libraries offer free notary services.

Once I receive the notarized form, I can finalize your packet and submit it to the county. The filing deadline is [Deadline Date] so please try to complete this as soon as possible.

Thank you for your help with this — we're almost there!

[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'followup_no_response',
    category: 'Follow-Up',
    title: 'Follow-up — no response (1st)',
    subject: 'Following up — surplus funds claim for [Property Address]',
    body: `Hi [Claimant Name],

I wanted to follow up on my earlier message about the potential surplus funds connected to [Property Address] in [County] County, [State].

I understand you may be busy — I just wanted to make sure this didn't fall through the cracks, as these funds do have a filing deadline. Based on public records, the amount on file is approximately $[Amount].

If you've already handled this or have questions, please let me know and I'm happy to help.

You can reply to this email or call me directly at [Your Phone].

Best,
[Your Name]`,
  },
  {
    id: 'followup_docs_overdue',
    category: 'Follow-Up',
    title: 'Follow-up — documents overdue',
    subject: 'Urgent: Documents still needed for your claim — deadline approaching',
    body: `Hi [Claimant Name],

I wanted to reach out because I still haven't received the documents I requested for your surplus funds claim (originally requested on [Request Date]).

The county's filing deadline is [Deadline Date] — that's only [X] days away. Without the required documents, I won't be able to submit your claim in time, and the funds could be lost.

Documents still needed:
- [Doc 1]
- [Doc 2]

Please send these as soon as possible. If you're having trouble getting any of these documents, please call me at [Your Phone] — there may be alternatives we can work with.

I really want to get this across the finish line for you. Let me know how I can help.

[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'status_submitted',
    category: 'Status Update',
    title: 'Status update — claim submitted to county',
    subject: 'Your surplus funds claim has been submitted! — [County]',
    body: `Hi [Claimant Name],

Great news — I've officially submitted your surplus funds claim to [County] County on [Submission Date].

Here are your submission details:
- Claim Reference: [Claim Number]
- Submission Method: [Certified Mail / Portal / In Person]
- Tracking Number: [Tracking #]
- Expected Review Timeline: [X–Y weeks / months]

What happens next:
The county will review your claim and may contact me if they have any questions. I'll be monitoring the status and will reach out as soon as I have any updates. You don't need to take any action at this time.

If you have any questions in the meantime, please feel free to reach out.

Best regards,
[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'status_approved',
    category: 'Status Update',
    title: 'Status update — claim approved!',
    subject: '🎉 Your claim has been approved — [County] surplus funds',
    body: `Hi [Claimant Name],

I have great news — your surplus funds claim with [County] County has been approved!

Approved amount: $[Approved Amount]
Expected disbursement: [X–Y weeks]
Payment method: [Check / ACH / Wire]

The county will send payment to [Payment Address / Account on File]. Once you receive the funds, please let me know so I can issue my invoice for the agreed fee of [Fee %] ($[Fee Amount]).

It's been a pleasure working on this for you. If you have any questions about the payment or the fee arrangement, don't hesitate to reach out.

Congratulations!

[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'status_deficiency',
    category: 'Status Update',
    title: 'Status update — county deficiency notice',
    subject: 'Action needed: County has requested additional information',
    body: `Hi [Claimant Name],

I received a deficiency notice from [County] County regarding your surplus funds claim. This is not uncommon — the county is requesting some additional information or documentation before they can proceed.

What they've requested:
- [Deficiency Item 1]
- [Deficiency Item 2]

I'm working on resolving this as quickly as possible. I may need your help obtaining [specific doc if applicable]. If so, I'll follow up with a separate message with instructions.

The county has given us until [Response Deadline] to respond. I'll keep you updated on progress.

Thank you for your patience — we're still on track.

[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'closure_paid',
    category: 'Closure',
    title: 'Closure — funds received, invoice',
    subject: 'Claim complete — invoice enclosed for your records',
    body: `Hi [Claimant Name],

Congratulations again on the successful recovery of your surplus funds from [County] County!

I'm attaching my invoice for the agreed fee of [Fee %] of the recovered amount.

Recovery summary:
- Property: [Property Address]
- County: [County], [State]
- Amount recovered: $[Amount]
- My fee ([Fee %]): $[Fee Amount]
- Your net: $[Net Amount]

Please remit payment by [Due Date] via [payment method].

Thank you for trusting me to handle this for you. If you know anyone else who may have unclaimed surplus funds, I'd appreciate the referral.

Best regards,
[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'closure_denied',
    category: 'Closure',
    title: 'Closure — claim denied',
    subject: 'Update on your surplus funds claim — [County]',
    body: `Hi [Claimant Name],

I want to update you on the status of your surplus funds claim with [County] County. Unfortunately, the county has denied the claim. 

Reason provided: [Denial Reason]

What this means:
[Explain next steps — appeal possible? Another claimant filed? Funds already disbursed?]

I'm truly sorry this wasn't the outcome we were hoping for. [If applicable: I believe there may be grounds to appeal and would like to discuss options with you. / Per our agreement, there is no fee owed since the claim was not successful.]

Please feel free to call me if you'd like to talk through this.

[Your Name]
[Your Phone] · [Your Email]`,
  },
];

function TemplateCard({ tpl }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(`Subject: ${tpl.subject}\n\n${tpl.body}`);
    setCopied(true);
    toast.success('Template copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="overflow-hidden">
      <div
        className="flex items-center justify-between gap-3 px-5 py-3.5 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="font-medium text-sm truncate">{tpl.title}</div>
            <div className="text-xs text-muted-foreground truncate">{tpl.subject}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
            {tpl.category}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-border px-5 py-4 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-muted-foreground">
              <span className="font-semibold">Subject:</span> {tpl.subject}
            </div>
            <Button size="sm" variant="outline" onClick={handleCopy} className="h-7 text-xs">
              {copied ? <><Check className="w-3 h-3 mr-1.5" /> Copied</> : <><Copy className="w-3 h-3 mr-1.5" /> Copy template</>}
            </Button>
          </div>
          <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed bg-muted/30 rounded-lg p-4 border border-border text-xs">
            {tpl.body}
          </pre>
          <p className="text-[11px] text-muted-foreground/70">
            Replace all <span className="font-mono bg-muted px-1 rounded">[bracketed]</span> placeholders before sending.
          </p>
        </div>
      )}
    </Card>
  );
}

export default function EmailTemplateLibrary() {
  const [q, setQ] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const filtered = TEMPLATES.filter(t => {
    const matchCat = activeCategory === 'All' || t.category === activeCategory;
    const matchQ = !q.trim() || t.title.toLowerCase().includes(q.toLowerCase()) || t.body.toLowerCase().includes(q.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/20">
        <Mail className="w-4 h-4 text-primary" />
        <div className="flex-1">
          <span className="font-semibold text-sm">Email Template Library</span>
          <span className="text-xs text-muted-foreground ml-2">{TEMPLATES.length} ready-to-use templates</span>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search templates…" className="pl-8 h-8 w-44 text-xs" />
        </div>
      </div>

      <div className="flex items-center gap-2 px-5 py-3 border-b border-border overflow-x-auto">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              'shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors',
              activeCategory === cat
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            {cat !== 'All' && <Tag className="w-3 h-3" />}
            {cat}
          </button>
        ))}
      </div>

      <div className="p-5 space-y-3">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">No templates match your search.</div>
        ) : (
          filtered.map(tpl => <TemplateCard key={tpl.id} tpl={tpl} />)
        )}
      </div>
    </Card>
  );
}
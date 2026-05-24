import React from 'react';
import { Copy, Check, FileText, Phone, Mail, ListChecks } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const TEMPLATES = [
  {
    id: 'initial_outreach_email',
    title: 'Initial outreach email',
    icon: Mail,
    body: `Subject: Possible unclaimed funds in your name

Hello [Claimant Name],

I'm reaching out because you may be entitled to unclaimed property held by the [State] Unclaimed Property Office. The record shows a balance under your name and may be linked to a former address at [Address].

I help people verify and recover these funds. If you'd like, I can walk you through the official claim process at no cost to verify whether it's truly yours.

Best regards,
[Your Name]
[Your Phone] · [Your Email]`,
  },
  {
    id: 'voicemail_script',
    title: 'Voicemail follow-up script',
    icon: Phone,
    body: `Hi [Claimant Name], this is [Your Name]. I'm calling because there may be unclaimed funds held by [State] under your name. This is something you can verify yourself for free on the state's official website — I'd be happy to walk you through it. Please call me back at [Your Phone]. Thanks.`,
  },
  {
    id: 'claim_checklist',
    title: 'Standard claim checklist',
    icon: ListChecks,
    body: `1. Verify the match on the official state portal (name, address, last 4 of SSN if shown).
2. Download the state's claim form (PDF).
3. Gather proof of identity (driver's license or state ID).
4. Gather proof of address tied to the property (utility bill, lease, deed).
5. If claiming for a deceased relative: death certificate + proof of heirship.
6. If claiming for a business: EIN documentation + officer authorization.
7. Notarize the claim form if required.
8. Submit by mail or upload through the state portal.
9. Save the confirmation number and filing date in your workspace.`,
  },
  {
    id: 'status_followup_email',
    title: 'Status follow-up email',
    icon: Mail,
    body: `Subject: Following up on claim #[Confirmation Number]

Hello,

I'm writing to check the status of claim #[Confirmation Number], filed on [Filing Date] with the [State] Unclaimed Property Office on behalf of [Claimant Name].

Could you confirm receipt and let me know the expected timeline for review? Happy to provide any additional documentation.

Thank you,
[Your Name]`,
  },
  {
    id: 'state_guidance',
    title: 'State-specific guidance',
    icon: FileText,
    body: `• CA: California claims under $1,000 may be processed online with ID only. Larger amounts require a notarized form.
• TX: Texas allows online filing for most claim types. Heir claims require certified death and birth records.
• NY: NY requires a notarized affidavit for all claims over $1,000.
• FL: Florida processes most online claims within 90 days. Heir claims require probate documentation.

Always confirm requirements on the state's official portal — rules update frequently.`,
  },
];

function TemplateCard({ template }) {
  const [copied, setCopied] = React.useState(false);
  const Icon = template.icon;

  const copy = async () => {
    await navigator.clipboard.writeText(template.body);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" />
          <h3 className="font-display text-lg">{template.title}</h3>
        </div>
        <Button size="sm" variant="outline" onClick={copy}>
          {copied ? <><Check className="w-3.5 h-3.5 mr-1.5" /> Copied</> : <><Copy className="w-3.5 h-3.5 mr-1.5" /> Copy</>}
        </Button>
      </div>
      <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed bg-muted/30 rounded-md p-3 border border-border">
        {template.body}
      </pre>
    </Card>
  );
}

export default function HelpTemplates() {
  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Help & Templates"
        title="Templates, scripts, and state guidance."
        description="Copy-ready outreach emails, voicemail scripts, and a standard claim checklist for working unclaimed-property claims."
      />

      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10 space-y-5">
        {TEMPLATES.map((t) => (
          <TemplateCard key={t.id} template={t} />
        ))}
      </div>
    </div>
  );
}
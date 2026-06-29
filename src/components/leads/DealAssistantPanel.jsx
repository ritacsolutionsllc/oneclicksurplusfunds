import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, MessageSquare, Phone, FileText, CheckCircle2 } from 'lucide-react';

/**
 * Inline "Next Best Action" panel for a lead or claim.
 * Driven purely by lead/claim status fields — no network calls.
 *
 * Props: lead (SurplusLead or Claim object), onAction (optional callback)
 */
export default function DealAssistantPanel({ lead, onAction }) {
  const action = getNextAction(lead);

  if (!action) return null;

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
      <div className="text-[10px] tracking-widest uppercase text-primary mb-1">Next step</div>
      <div className="font-semibold text-foreground mb-1">{action.label}</div>
      <p className="text-sm text-muted-foreground mb-3">{action.reason}</p>
      <Button size="sm" onClick={() => onAction?.(action.key)}>
        <action.icon className="w-4 h-4 mr-1.5" />
        {action.cta} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
      </Button>
    </div>
  );
}

function getNextAction(lead) {
  if (!lead) return null;

  const status = lead.status || 'new';
  const contacted = status !== 'new' || lead.contacted;
  const responded = lead.responded;
  const contractSent = lead.contract_sent || status === 'claimed';

  if (!contacted) {
    return {
      key: 'contact',
      label: 'Contact the owner',
      reason: 'This lead is fresh — first contact has the highest response rate.',
      cta: 'Send Message',
      icon: MessageSquare,
    };
  }

  if (contacted && !responded) {
    return {
      key: 'followup',
      label: 'Send a follow-up',
      reason: 'Most deals close after 2–3 touches. Don\'t give up after one.',
      cta: 'Follow Up',
      icon: Phone,
    };
  }

  if (responded && !contractSent) {
    return {
      key: 'contract',
      label: 'Send the fee agreement',
      reason: 'Owner showed interest — strike while it\'s hot.',
      cta: 'Send Agreement',
      icon: FileText,
    };
  }

  if (contractSent && status !== 'paid') {
    return {
      key: 'reminder',
      label: 'Check on the agreement',
      reason: 'Agreement was sent but not yet signed. A quick reminder can close it.',
      cta: 'Send Reminder',
      icon: MessageSquare,
    };
  }

  return {
    key: 'done',
    label: 'Move to next lead',
    reason: 'This claim is active or complete. Keep the pipeline moving.',
    cta: 'View Next Lead',
    icon: CheckCircle2,
  };
}
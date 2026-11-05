import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lightbulb, Mail, Gift, ArrowRight } from 'lucide-react';

const SUGGESTION_EMAIL = 'support@oneclickit.online';

export default function SuggestionBox() {
  const subject = encodeURIComponent('[SurplusFunds] Suggestion / Change Request');
  const body = encodeURIComponent(
    `Hi OneClick team,\n\nHere's my suggestion:\n\n• What it is:\n\n• Why it would help:\n\n• How I'd use it:\n\nThanks!`
  );
  const mailto = `mailto:${SUGGESTION_EMAIL}?subject=${subject}&body=${body}`;

  return (
    <section>
      <div className="mb-5">
        <h2 className="font-display text-2xl leading-tight">Suggestion box</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Help shape the platform — and earn a free month of Pro when we ship your idea.
        </p>
      </div>

      <Card className="p-6 lg:p-7 bg-gradient-to-br from-accent/10 via-card to-background border-accent/30 relative overflow-hidden hover-lift">
        <div className="absolute top-0 right-0 w-48 h-48 bg-accent/10 rounded-full blur-3xl -translate-y-16 translate-x-16" />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-start lg:items-center">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-pro-soft text-pro flex items-center justify-center flex-shrink-0 border border-pro-soft">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-xl leading-tight">Got an idea or change request?</h3>
                <span className="inline-flex items-center gap-1 text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-pro-soft text-pro font-semibold border border-pro-soft">
                  <Gift className="w-3 h-3" /> 1 Month Free Pro
                </span>
              </div>
              <p className="text-muted-foreground text-sm mt-2 max-w-xl leading-relaxed">
                If your suggestion is useful and we build it, we'll credit your account with{' '}
                <span className="text-foreground font-medium">one month of Pro membership — free</span>.
                Tell us what would make the platform better: a missing feature, a workflow improvement,
                a county playbook gap, or anything that's slowing you down.
              </p>
              <div className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                Email us at <a href={`mailto:${SUGGESTION_EMAIL}`} className="text-foreground font-medium underline">{SUGGESTION_EMAIL}</a>
              </div>
            </div>
          </div>

          <a href={mailto}>
            <Button className="bg-gradient-pro text-accent-foreground hover:opacity-90 shadow-md">
              Send a suggestion <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </a>
        </div>
      </Card>
    </section>
  );
}
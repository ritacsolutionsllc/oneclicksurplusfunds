import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, Zap, Phone, Mail, FileText, ArrowRight, MessageSquare } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import LeadMessageComposer from './LeadMessageComposer';

const STATUS_ACTIONS = {
  new:          { icon: Zap,         label: 'Run skip trace to find contact info', action: 'skip_trace' },
  in_research:  { icon: Phone,       label: 'Send SMS or call the owner now', action: 'contact' },
  contacted:    { icon: MessageSquare, label: 'Follow up — no reply yet', action: 'followup' },
  claimed:      { icon: FileText,    label: 'Follow up on signed agreement', action: 'followup_contract' },
  paid:         { icon: ArrowRight,  label: 'Deal closed — log your profit', action: 'log_profit' },
  dead:         { icon: ArrowRight,  label: 'Move on — find a similar lead', action: 'next_lead' },
};

export default function LeadDealAssistant({ lead, county, open, onOpenChange }) {
  const [aiAdvice, setAiAdvice] = useState('');
  const [loading, setLoading] = useState(false);
  const [showComposer, setShowComposer] = useState(false);

  const status = lead?.status || 'new';
  const hint = STATUS_ACTIONS[status] || STATUS_ACTIONS.new;
  const HintIcon = hint.icon;

  const amt = lead?.surplus_amount || 0;
  const isHot = amt >= 50000;
  const daysOld = lead?.sale_date
    ? Math.floor((Date.now() - new Date(lead.sale_date).getTime()) / 86400000)
    : null;
  const isFresh = daysOld !== null && daysOld <= 30;

  async function getAIAdvice() {
    setLoading(true);
    setAiAdvice('');
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a surplus funds deal assistant. Give a 2–3 sentence recommendation on the single most important next action.

Lead details:
- Owner: ${lead.owner_name || 'Unknown'}
- County: ${lead.county_name || lead.county_slug || 'Unknown'}, ${lead.state || ''}
- Surplus amount: $${amt.toLocaleString()}
- Sale date: ${lead.sale_date || 'unknown'}
- Current status: ${status}
- Owner type: ${lead.owner_type || 'unknown'}
- Lead score: ${lead.score ?? 'not scored'}
- Tag: ${lead.tag || 'standard'}

Be direct, specific, and actionable. Do not repeat the status — tell them what to do next and why it matters right now.`,
      });
      setAiAdvice(typeof result === 'string' ? result : result?.text || result?.content || JSON.stringify(result));
    } catch (e) {
      setAiAdvice('Unable to generate advice right now. Use the rule-based guidance above.');
    }
    setLoading(false);
  }

  if (!lead) return null;

  return (
    <>
      <Dialog open={open && !showComposer} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              Deal Assistant
            </DialogTitle>
          </DialogHeader>

          {/* Lead summary */}
          <div className="rounded-lg bg-muted/50 p-4 space-y-1 text-sm">
            <div className="font-semibold text-base">{lead.owner_name || '—'}</div>
            <div className="text-muted-foreground">{lead.county_name || lead.county_slug} · {lead.state}</div>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-success font-display text-xl">${amt.toLocaleString()}</span>
              {isHot && <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-warning-soft text-warning font-semibold">💰 High Value</span>}
              {isFresh && <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-info-soft text-info font-semibold">⚡ Fresh</span>}
            </div>
          </div>

          {/* Rule-based next action */}
          <Card className="p-4 border-primary/30 bg-primary/5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <HintIcon className="w-4 h-4 text-primary" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Next best action</div>
                <div className="font-medium text-sm">{hint.label}</div>
              </div>
            </div>
          </Card>

          {/* AI advice */}
          {aiAdvice ? (
            <Card className="p-4 bg-card border-border text-sm leading-relaxed">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1.5">
                <Zap className="w-3 h-3" /> AI Recommendation
              </div>
              {aiAdvice}
            </Card>
          ) : (
            <Button variant="outline" onClick={getAIAdvice} disabled={loading} className="w-full">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing lead…</> : <><Zap className="w-4 h-4 mr-2" /> Get AI Recommendation</>}
            </Button>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 pt-1">
            <Button className="flex-1" onClick={() => setShowComposer(true)}>
              <MessageSquare className="w-4 h-4 mr-2" />
              Generate Outreach
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>

          {/* Profit estimate */}
          {amt > 0 && (
            <div className="text-xs text-muted-foreground text-center pt-1">
              Estimated profit at 30% fee: <span className="text-success font-semibold">${Math.round(amt * 0.3).toLocaleString()}</span>
              {' '}· Owner keeps <span className="font-semibold">${Math.round(amt * 0.7).toLocaleString()}</span>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <LeadMessageComposer
        lead={lead}
        county={county}
        open={showComposer}
        onOpenChange={(v) => {
          setShowComposer(v);
          if (!v) onOpenChange(true); // return to assistant
        }}
      />
    </>
  );
}
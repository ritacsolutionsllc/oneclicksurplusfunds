import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Phone, MessageSquare, FileSignature, Send, CheckCircle2, ArrowRight, Info, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

// Stages are evaluated independently against real records: a claim counts for a stage
// if it ever reached it. A claim can skip a step (filed without a logged call), so a
// later stage can exceed an earlier one — the numbers stay honest rather than being
// forced into a perfectly narrowing shape.
const STAGES = [
  {
    key: 'pipeline',
    label: 'In pipeline',
    hint: 'Claims created in this window',
    icon: Layers,
    bar: 'bg-gradient-to-r from-[hsl(var(--muted-foreground)/0.5)] to-[hsl(var(--status-info))]',
    dot: 'bg-[hsl(var(--status-info))]',
  },
  {
    key: 'contacted',
    label: 'Contacted',
    hint: 'At least one logged call, email, or note',
    icon: Phone,
    bar: 'bg-gradient-to-r from-[hsl(var(--status-info))] to-[hsl(var(--status-new))]',
    dot: 'bg-[hsl(var(--status-info))]',
  },
  {
    key: 'reached',
    label: 'Reached',
    hint: 'Connected or replied',
    icon: MessageSquare,
    bar: 'bg-gradient-to-r from-[hsl(var(--status-new))] to-[hsl(var(--status-teal))]',
    dot: 'bg-[hsl(var(--status-new))]',
  },
  {
    key: 'agreement',
    label: 'Agreement sent',
    hint: 'Fee agreement out for signature or signed',
    icon: FileSignature,
    bar: 'bg-gradient-to-r from-[hsl(var(--status-teal))] to-[hsl(var(--status-warning))]',
    dot: 'bg-[hsl(var(--status-teal))]',
  },
  {
    key: 'submitted',
    label: 'Submitted',
    hint: 'Claim packet filed with the county',
    icon: Send,
    bar: 'bg-gradient-to-r from-[hsl(var(--status-warning))] to-[hsl(var(--status-critical))]',
    dot: 'bg-[hsl(var(--status-warning))]',
  },
  {
    key: 'recovered',
    label: 'Recovered',
    hint: 'Funds disbursed',
    icon: CheckCircle2,
    bar: 'bg-gradient-to-r from-[hsl(var(--status-success))] to-[hsl(var(--status-teal))]',
    dot: 'bg-[hsl(var(--status-success))]',
  },
];

const WINDOWS = [
  { key: 30, label: '30d' },
  { key: 90, label: '90d' },
  { key: 0, label: 'All' },
];

// Only stages that actually mean "filed with the county". A terminal 'closed' stage
// is not proof of filing — some legacy claims carry it while still open and unfiled.
const SUBMITTED_STAGES = new Set([
  'submitted_to_county', 'county_review', 'county_info_requested',
  'approved', 'payment_pending', 'paid',
]);
const SUBMITTED_STATUSES = new Set(['submitted', 'paid']);
const CONTACT_NOTE_TYPES = new Set(['call', 'voicemail', 'email', 'sms', 'meeting']);

export default function ConversionFunnel({ contactLogs = [], agreements = [], claims = [] }) {
  const [windowDays, setWindowDays] = useState(0);

  const funnel = useMemo(() => {
    const cutoff = windowDays ? new Date(Date.now() - windowDays * 86400000) : null;
    const within = (value) => {
      if (!cutoff) return true;
      if (!value) return false;
      const t = new Date(value).getTime();
      return !Number.isNaN(t) && t >= cutoff;
    };

    const contacted = new Set();
    const reached = new Set();
    for (const log of contactLogs) {
      if (!log.claim_id || !within(log.created_date)) continue;
      contacted.add(log.claim_id);
      if (log.status === 'connected' || log.status === 'replied') reached.add(log.claim_id);
    }

    const agreementClaims = new Set();
    for (const a of agreements) {
      if (!a.claim_id || !['sent', 'signed'].includes(a.status)) continue;
      if (!within(a.sent_at || a.created_date)) continue;
      agreementClaims.add(a.claim_id);
    }

    let pipeline = 0;
    let submitted = 0;
    let recovered = 0;
    for (const c of claims) {
      if (!within(c.created_date)) continue;
      pipeline++;

      // Contact activity also lives on the claim's own call/email notes.
      const notes = Array.isArray(c.internal_notes) ? c.internal_notes : [];
      if (notes.some((n) => CONTACT_NOTE_TYPES.has(n.type))) contacted.add(c.id);
      if (notes.some((n) => n.type === 'call')) reached.add(c.id);

      const isSubmitted = !!c.filed_date || SUBMITTED_STATUSES.has(c.status) || SUBMITTED_STAGES.has(c.claim_stage);
      if (isSubmitted) submitted++;
      if (c.status === 'paid' || !!c.paid_date) recovered++;
    }

    return {
      pipeline,
      contacted: contacted.size,
      reached: reached.size,
      agreement: agreementClaims.size,
      submitted,
      recovered,
    };
  }, [contactLogs, agreements, claims, windowDays]);

  const counts = STAGES.map((s) => funnel[s.key]);
  const base = counts[0] || 0;

  const rate = (num, den) => (den > 0 ? Math.round((num / den) * 100) : null);
  const contactToSubmission = rate(funnel.submitted, funnel.contacted);
  const pipelineToSubmission = rate(funnel.submitted, funnel.pipeline);

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
        <div>
          <h3 className="font-display text-lg flex items-center gap-2">
            <ArrowRight className="w-4 h-4 text-primary" />
            Contact → submission funnel
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            How many leads you touch actually turn into filed claims.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-lg border border-border bg-background">
          {WINDOWS.map((w) => (
            <button
              key={w.key}
              onClick={() => setWindowDays(w.key)}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                windowDays === w.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
              aria-pressed={windowDays === w.key}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {/* Headline conversion */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="rounded-xl border border-border bg-primary/5 px-4 py-3">
          <div className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground">Contact → submitted</div>
          <div className="font-display text-3xl text-primary tabular-nums">
            {contactToSubmission === null ? '—' : `${contactToSubmission}%`}
          </div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            {funnel.contacted === 0
              ? 'No contacts logged in this window'
              : `${funnel.submitted} of ${funnel.contacted} contacted`}
          </div>
        </div>
        <div className="rounded-xl border border-success-soft bg-success-soft px-4 py-3">
          <div className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground">Pipeline → submitted</div>
          <div className="font-display text-3xl text-success tabular-nums">
            {pipelineToSubmission === null ? '—' : `${pipelineToSubmission}%`}
          </div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            {funnel.submitted} of {funnel.pipeline} claims
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {STAGES.map((stage, i) => {
          const count = counts[i];
          const prev = i > 0 ? counts[i - 1] : null;
          const pctOfBase = base > 0 ? Math.round((count / base) * 100) : 0;
          const stepPct = prev === null ? null : rate(count, prev);
          const Icon = stage.icon;
          return (
            <div key={stage.key}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium truncate">{stage.label}</span>
                  <span className="text-[10px] text-muted-foreground hidden sm:inline truncate">· {stage.hint}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="text-sm font-semibold">{count}</span>
                  <span className="text-[11px] text-muted-foreground w-9 text-right">{pctOfBase}%</span>
                </div>
              </div>
              <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full ${stage.bar} transition-all duration-500`}
                  style={{ width: `${Math.max(count > 0 ? 2 : 0, Math.min(100, pctOfBase))}%` }}
                />
              </div>
              {i > 0 && (
                <div className="text-[10px] text-muted-foreground mt-1 tabular-nums">
                  {stepPct === null
                    ? `No ${STAGES[i - 1].label.toLowerCase()} recorded yet`
                    : `${stepPct}% of ${STAGES[i - 1].label.toLowerCase()} moved here`}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {base === 0 && (
        <div className="mt-4 rounded-xl border border-dashed border-border px-4 py-3 text-center">
          <p className="text-sm text-muted-foreground">No claims in this window.</p>
          <Link to="/leads" className="text-sm text-primary underline underline-offset-2 mt-1 inline-block">
            Find leads to work
          </Link>
        </div>
      )}

      <p className="text-[10px] text-muted-foreground mt-4 flex items-start gap-1.5">
        <Info className="w-3 h-3 mt-0.5 shrink-0" />
        Each step counts claims that reached it, so a claim filed without a logged call can make a later step read higher than the one before it.
      </p>
    </Card>
  );
}
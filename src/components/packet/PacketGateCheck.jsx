import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  ShieldCheck, AlertTriangle, XCircle, CheckCircle2,
  Lock, Unlock, Info
} from 'lucide-react';

/**
 * PacketGateCheck — shown before final packet generation.
 * Evaluates readiness and allows admin override with a required note.
 */
export default function PacketGateCheck({ summary, rules, county, role, isAdmin, onProceed, onCancel }) {
  const [overrideNote, setOverrideNote] = useState('');
  const [showOverride, setShowOverride] = useState(false);

  const isReady = summary.badge === 'ready';
  const isMostlyReady = summary.badge === 'mostly_ready';
  const canProceed = isReady;
  const canOverride = isAdmin && (isMostlyReady || summary.badge === 'not_ready');

  const handleProceed = () => onProceed({ override: false });
  const handleOverride = () => {
    if (!overrideNote.trim()) return;
    onProceed({ override: true, note: overrideNote });
  };

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center gap-3">
        {isReady
          ? <ShieldCheck className="w-6 h-6 text-success" />
          : <AlertTriangle className="w-6 h-6 text-warning" />
        }
        <div>
          <h3 className="font-semibold text-base">Packet Generation Gate</h3>
          <p className="text-sm text-muted-foreground">Review document readiness before generating your packet.</p>
        </div>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <GateStat label="Required" value={summary.total} />
        <GateStat label="Verified" value={summary.verified} color="success" />
        <GateStat label="Needs review" value={summary.uploaded} color="warning" />
        <GateStat label="Missing" value={summary.missing} color={summary.missing > 0 ? 'critical' : 'success'} />
      </div>

      {/* Gate result */}
      {isReady && (
        <div className="flex items-start gap-2 rounded-lg border border-success-soft bg-success-soft px-4 py-3 text-sm">
          <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
          <span className="text-foreground"><strong>Ready.</strong> All required documents have been uploaded and verified. You can generate the packet now.</span>
        </div>
      )}

      {isMostlyReady && !isReady && (
        <div className="flex items-start gap-2 rounded-lg border border-warning-soft bg-warning-soft px-4 py-3 text-sm">
          <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
          <span className="text-foreground"><strong>Some items need review.</strong> {summary.uploaded} document{summary.uploaded !== 1 ? 's' : ''} uploaded but not yet verified. Review before submitting to the county.</span>
        </div>
      )}

      {summary.badge === 'not_ready' && (
        <div className="flex items-start gap-2 rounded-lg border border-critical-soft bg-critical-soft px-4 py-3 text-sm">
          <XCircle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />
          <span className="text-foreground"><strong>{summary.missing} required document{summary.missing !== 1 ? 's' : ''} missing.</strong> Upload all required documents before submitting to avoid rejection.</span>
        </div>
      )}

      {/* County rules check */}
      {!rules?.enabled && (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
          Note: County rules are in preview mode. Confirm all requirements with the county office before filing.
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3 flex-wrap">
        {canProceed && (
          <Button onClick={handleProceed}>
            <ShieldCheck className="w-4 h-4 mr-2" /> Generate Packet
          </Button>
        )}
        {canOverride && !showOverride && (
          <Button variant="outline" onClick={() => setShowOverride(true)} className="text-warning border-warning hover:bg-warning-soft">
            <Unlock className="w-4 h-4 mr-2" /> Admin Override
          </Button>
        )}
        {canProceed === false && !canOverride && (
          <Button disabled>
            <Lock className="w-4 h-4 mr-2" /> Documents incomplete
          </Button>
        )}
        <Button variant="ghost" onClick={onCancel} className="text-muted-foreground">Back</Button>
      </div>

      {/* Override panel */}
      {showOverride && (
        <div className="space-y-3 rounded-lg border border-warning-soft bg-warning-soft p-4">
          <div className="text-sm font-medium text-warning flex items-center gap-2">
            <Unlock className="w-4 h-4" /> Admin override — required note
          </div>
          <Textarea
            placeholder="e.g. 'Generating with pending probate docs for client review' or 'Manual exception approved — county allows supplemental filing'"
            value={overrideNote}
            onChange={e => setOverrideNote(e.target.value)}
            rows={3}
            className="text-sm bg-background resize-none"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="border-warning text-warning"
              disabled={!overrideNote.trim()}
              onClick={handleOverride}
            >
              Confirm Override & Generate
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowOverride(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function GateStat({ label, value, color }) {
  const colors = {
    success: 'text-success',
    warning: 'text-warning',
    critical: 'text-critical',
  };
  return (
    <div className="text-center rounded-lg border border-border bg-muted/20 py-3 px-2">
      <div className={`text-2xl font-bold ${colors[color] || 'text-foreground'}`}>{value}</div>
      <div className="text-[11px] text-muted-foreground mt-0.5">{label}</div>
    </div>
  );
}
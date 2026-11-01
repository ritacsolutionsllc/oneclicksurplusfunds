import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw, Radar, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

function Stat({ label, value, hint }) {
  return (
    <div>
      <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{label}</div>
      <div className="text-xl font-semibold text-foreground mt-0.5">{value}</div>
      {hint && <div className="text-[11px] text-muted-foreground mt-0.5">{hint}</div>}
    </div>
  );
}

export default function LeadIntakePanel({ intake, canRun, running, onRun }) {
  if (!intake) return null;

  const last = intake.last_run;
  const failed = last?.status === 'failed';
  const lastRunLabel = last?.started_at
    ? formatDistanceToNow(new Date(last.started_at), { addSuffix: true })
    : 'never';

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${failed ? 'bg-critical-soft text-critical' : 'bg-primary/10 text-primary'}`}>
            {failed ? <AlertTriangle className="w-4.5 h-4.5" /> : <Radar className="w-4.5 h-4.5" />}
          </div>
          <div>
            <div className="font-medium text-foreground flex items-center gap-2">
              County source intake
              {!failed && last?.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Last scan {lastRunLabel}
              {last?.duration_ms ? ` · ${Math.round(last.duration_ms / 1000)}s` : ''}
              {failed ? ' · last run failed' : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canRun ? (
            <Button size="sm" onClick={onRun} disabled={running}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${running ? 'animate-spin' : ''}`} />
              {running ? 'Scanning counties…' : 'Scan for new leads'}
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">Runs automatically every few hours</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5 pt-4 border-t border-border">
        <Stat
          label="New this week"
          value={intake.new_last_7d ?? 0}
          hint={intake.last_lead_at ? `latest filing ${formatDistanceToNow(new Date(intake.last_lead_at), { addSuffix: true })}` : 'no filings yet'}
        />
        <Stat label="Live sources" value={intake.active_sources ?? 0} hint="verified county lists" />
        <Stat label="Counties covered" value={intake.monitored_counties ?? 0} hint="with a verified list" />
        <Stat label="Last run" value={`${last?.leads_created ?? 0} leads`} hint={`${last?.monitors_processed ?? 0} sources scanned`} />
      </div>
    </Card>
  );
}
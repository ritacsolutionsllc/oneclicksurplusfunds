import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle, CheckCircle, XCircle, Clock, ExternalLink, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CRM_DOC_VERIFICATION_STATUS_LABELS, CRM_DOC_VERIFICATION_STATUS_COLORS,
  READINESS_IMPACT_LABELS, READINESS_IMPACT_COLORS,
  REVIEW_TASK_TYPE_LABELS, REVIEW_TASK_STATUS_COLORS, REVIEW_TASK_STATUS_LABELS,
  DRIFT_SEVERITY_LABELS, DRIFT_SEVERITY_COLORS,
} from '@/lib/monitorEnums';

export default function ClaimVerificationHealthPanel({ claimId, countySlug }) {
  const { data: snapshots = [] } = useQuery({
    queryKey: ['claim_verification_snapshot', claimId],
    queryFn: () => base44.entities.ClaimVerificationSnapshot.filter({ claim_id: claimId }),
    enabled: !!claimId,
  });

  const { data: openTasks = [] } = useQuery({
    queryKey: ['county_review_tasks', countySlug],
    queryFn: () => base44.entities.CountyReviewTask.filter({ county_slug: countySlug, status: { $in: ['open', 'in_progress'] } }),
    enabled: !!countySlug,
  });

  const { data: recentEvents = [] } = useQuery({
    queryKey: ['county_change_events', countySlug],
    queryFn: () => base44.entities.CountyChangeEvent.filter({ county_slug: countySlug, reviewed: false }, '-created_date', 3),
    enabled: !!countySlug,
  });

  const snap = snapshots[0];
  // Both reads already return only what the panel shows: open/in-progress tasks, and the
  // three newest unreviewed change events.
  const activeTasks = openTasks;
  const unreviewedEvents = recentEvents;

  const status = snap?.crm_document_verification_status || 'not_started';
  const impact = snap?.readiness_impact || 'none';

  const StatusIcon =
    status === 'verified_current' ? CheckCircle :
    status === 'blocked' || status === 'broken_source' ? XCircle :
    ['stale_review_needed', 'source_changed_review_needed'].includes(status) ? AlertTriangle :
    Shield;

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="font-semibold text-sm flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          Source Verification Health
        </div>
        {snap?.last_computed_at && (
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <RefreshCw className="w-3 h-3" />
            {new Date(snap.last_computed_at).toLocaleDateString()}
          </div>
        )}
      </div>

      {/* Status summary */}
      <div className="flex flex-wrap gap-2 items-center">
        <Badge className={`inline-flex items-center gap-1 ${CRM_DOC_VERIFICATION_STATUS_COLORS[status]}`}>
          <StatusIcon className="w-3 h-3" />
          {CRM_DOC_VERIFICATION_STATUS_LABELS[status]}
        </Badge>
        {impact !== 'none' && (
          <Badge className={`text-[10px] ${READINESS_IMPACT_COLORS[impact]}`}>
            {READINESS_IMPACT_LABELS[impact]}
          </Badge>
        )}
      </div>

      {snap?.summary && (
        <div className="text-xs text-muted-foreground">{snap.summary}</div>
      )}

      {/* Metric row */}
      {snap && (snap.broken_source_count > 0 || snap.stale_source_count > 0 || snap.changed_source_count > 0 || snap.mapper_review_count > 0) && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Broken', val: snap.broken_source_count, color: 'text-red-600' },
            { label: 'Stale', val: snap.stale_source_count, color: 'text-orange-600' },
            { label: 'Changed', val: snap.changed_source_count, color: 'text-yellow-700' },
            { label: 'Mapper Review', val: snap.mapper_review_count, color: 'text-yellow-700' },
          ].map(({ label, val, color }) => val > 0 && (
            <div key={label} className="text-center">
              <div className={`text-xl font-bold ${color}`}>{val}</div>
              <div className="text-[10px] text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Blocking alert */}
      {impact === 'blocking' && (
        <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-800 dark:text-red-300">
          <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          Packet generation blocked — resolve source issues before continuing.
        </div>
      )}

      {/* Unreviewed change events */}
      {unreviewedEvents.length > 0 && (
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Recent Source Changes</div>
          <div className="space-y-1.5">
            {unreviewedEvents.map(ev => (
              <div key={ev.id} className="flex items-center gap-2 px-3 py-2 bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900 rounded text-xs">
                <AlertTriangle className="w-3 h-3 text-orange-500 shrink-0" />
                <div className="flex-1 truncate">{ev.summary}</div>
                <Badge className={`text-[10px] shrink-0 ${DRIFT_SEVERITY_COLORS[ev.drift_severity]}`}>
                  {DRIFT_SEVERITY_LABELS[ev.drift_severity]}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Open review tasks */}
      {activeTasks.length > 0 && (
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Open Review Tasks ({activeTasks.length})</div>
          <div className="space-y-1.5">
            {activeTasks.slice(0, 4).map(task => (
              <div key={task.id} className="flex items-center gap-2 text-xs">
                <Badge className={`text-[10px] ${REVIEW_TASK_STATUS_COLORS[task.status]}`}>{REVIEW_TASK_STATUS_LABELS[task.status]}</Badge>
                <span className="flex-1 truncate text-muted-foreground">{REVIEW_TASK_TYPE_LABELS[task.task_type]}</span>
                <span className={`text-[10px] font-medium ${task.priority === 'critical' ? 'text-red-600' : task.priority === 'high' ? 'text-orange-600' : 'text-muted-foreground'}`}>
                  {task.priority}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Link to monitoring admin */}
      <div className="pt-1 border-t border-border">
        <Link to="/admin/county-monitor" className="text-[10px] text-primary hover:underline flex items-center gap-1">
          <ExternalLink className="w-3 h-3" />
          Open County Source Monitor
        </Link>
      </div>
    </Card>
  );
}
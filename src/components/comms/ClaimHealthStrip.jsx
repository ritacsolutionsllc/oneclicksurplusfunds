import React from 'react';
import { HEALTH_STATUS_COLORS } from '@/lib/commsEnums';
import { CheckCircle2, AlertTriangle, XCircle, Ban } from 'lucide-react';

const STATUS_FIELDS = [
  { key: 'document_status', label: 'Docs' },
  { key: 'packet_status', label: 'Packet' },
  { key: 'submission_status', label: 'Submission' },
  { key: 'county_status', label: 'County' },
  { key: 'payment_status', label: 'Payment' },
];

const HEALTH_ICONS = {
  green: CheckCircle2,
  yellow: AlertTriangle,
  red: XCircle,
  blocked: Ban,
};

export default function ClaimHealthStrip({ claim }) {
  if (!claim) return null;

  const health = claim.overall_health_status || 'yellow';
  const HealthIcon = HEALTH_ICONS[health] || AlertTriangle;
  const healthColor = HEALTH_STATUS_COLORS[health] || 'bg-muted text-muted-foreground';

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${healthColor}`}>
        <HealthIcon className="w-3 h-3" />
        {health.charAt(0).toUpperCase() + health.slice(1)} Health
      </span>
      {STATUS_FIELDS.map(({ key, label }) => {
        const val = claim[key];
        if (!val) return null;
        const isWarning = ['review_needed','resubmission_needed','more_info_requested','issue_flagged','blocked'].includes(val);
        const isGood = ['complete','acknowledged','approved','matched','reconciled'].includes(val);
        return (
          <span key={key} className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold ${
            isWarning ? 'bg-warning-soft text-warning' :
            isGood ? 'bg-success-soft text-success' :
            'bg-muted text-muted-foreground'
          }`}>
            {label}: {val.replace(/_/g, ' ')}
          </span>
        );
      })}
    </div>
  );
}
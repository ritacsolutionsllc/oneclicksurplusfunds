import React from 'react';
import { Sparkles, Clock, TrendingUp, Gauge } from 'lucide-react';
import { differenceInCalendarDays, isToday } from 'date-fns';

// Derives visual "intelligence" signals from a lead + its county.
// Pure presentation — no business logic, no mutations.
export function getLeadSignals(lead, county) {
  const signals = [];

  // New Today — created today
  if (lead.created_date && isToday(new Date(lead.created_date))) {
    signals.push({ key: 'new', label: 'New Today', icon: Sparkles, cls: 'bg-new-soft text-status-new border-new-soft' });
  }

  // Deadline Soon — within 30 days
  if (lead.deadline_date) {
    const days = differenceInCalendarDays(new Date(lead.deadline_date), new Date());
    if (days >= 0 && days <= 30) {
      signals.push({ key: 'deadline', label: 'Deadline Soon', icon: Clock, cls: 'bg-critical-soft text-critical border-critical-soft' });
    }
  }

  // High Value — surplus >= $25k
  if ((lead.surplus_amount || 0) >= 25000) {
    signals.push({ key: 'value', label: 'High Value', icon: TrendingUp, cls: 'bg-success-soft text-success border-success-soft' });
  }

  // Easier County — easy_rating >= 4
  if ((county?.easy_rating || 0) >= 4) {
    signals.push({ key: 'easy', label: 'Easier County', icon: Gauge, cls: 'bg-info-soft text-info border-info-soft' });
  }

  return signals;
}

export default function LeadSignalBadges({ lead, county }) {
  const signals = getLeadSignals(lead, county);
  if (signals.length === 0) {
    return <span className="text-xs text-muted-foreground/60">—</span>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {signals.map((s) => (
        <span
          key={s.key}
          className={`inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide uppercase px-1.5 py-0.5 rounded-md border ${s.cls}`}
        >
          <s.icon className="w-3 h-3" /> {s.label}
        </span>
      ))}
    </div>
  );
}
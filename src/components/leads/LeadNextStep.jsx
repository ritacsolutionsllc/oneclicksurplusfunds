import React from 'react';
import { formatCurrency } from '@/lib/plan';
import { estimateLeadProfit } from '@/lib/leadProfit';

// Per-row decision cue: claimability + fee potential + the suggested next step.
const NEXT_BY_STATUS = {
  new: 'Research owner',
  in_research: 'Skip trace & verify',
  contacted: 'Follow up / send agreement',
  claimed: 'File packet',
  paid: 'Closed — paid',
  dead: 'Archived',
};

export default function LeadNextStep({ lead, county, masked }) {
  const status = lead.status || 'new';
  const next = NEXT_BY_STATUS[status] || 'Research owner';
  const profit = estimateLeadProfit(lead, { feeCap: county?.fee_cap });

  return (
    <div className="space-y-0.5">
      <div className="text-xs font-medium text-foreground">{next}</div>
      <div className="text-[11px] text-muted-foreground">
        Est. fee {masked ? '••••' : formatCurrency(profit.net_profit)}
        {profit.capped && !masked && <span className="text-warning"> · capped</span>}
      </div>
    </div>
  );
}
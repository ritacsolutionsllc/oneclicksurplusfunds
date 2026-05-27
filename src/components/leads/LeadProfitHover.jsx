import React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calculator } from 'lucide-react';
import { estimateLeadProfit } from '@/lib/leadProfit';
import { formatCurrency } from '@/lib/plan';

export default function LeadProfitHover({ lead, feeCap }) {
  const p = estimateLeadProfit(lead, { feeCap });

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-success-soft text-success hover:bg-success-soft/80 transition-colors"
          title="Estimated net profit"
        >
          <Calculator className="w-3 h-3" />
          ~{formatCurrency(p.net_profit)}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="end" onClick={(e) => e.stopPropagation()}>
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Profitability estimate</div>
        <Row label="Surplus" value={formatCurrency(p.surplus)} />
        <Row
          label={`Fee @ ${p.effective_fee_pct}%${p.capped ? ' (capped)' : ''}`}
          value={formatCurrency(p.gross_fee)}
        />
        <Row label="Est. expenses" value={`− ${formatCurrency(p.expenses)}`} />
        <div className="h-px bg-border my-2" />
        <Row label="Net profit" value={formatCurrency(p.net_profit)} bold />
        <p className="text-[11px] text-muted-foreground mt-2">
          Estimate uses 30% fee, ${'<'} county cap if known, and typical expenses (notary, filing, postage, trace).
        </p>
      </PopoverContent>
    </Popover>
  );
}

function Row({ label, value, bold }) {
  return (
    <div className="flex items-center justify-between py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={bold ? 'font-semibold text-success' : ''}>{value}</span>
    </div>
  );
}
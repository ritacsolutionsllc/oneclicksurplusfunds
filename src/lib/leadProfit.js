// Compact profitability estimator for individual leads.
// Returns estimated net fee after typical expenses.

const DEFAULT_FEE_PCT = 30;
const DEFAULT_EXPENSES = {
  notary: 25,
  filing: 50,
  postage: 15,
  skip_trace: 5,
};

export function estimateLeadProfit(lead, opts = {}) {
  const surplus = Number(lead.surplus_amount ?? lead.amount ?? 0) || 0;
  const feePct = opts.feePct ?? DEFAULT_FEE_PCT;
  const feeCap = opts.feeCap; // county-imposed cap (% as number)
  const effectivePct = feeCap != null ? Math.min(feePct, feeCap) : feePct;

  const grossFee = surplus * (effectivePct / 100);
  const expenses = Object.values(DEFAULT_EXPENSES).reduce((s, n) => s + n, 0);
  const netProfit = Math.max(0, grossFee - expenses);

  return {
    surplus,
    effective_fee_pct: effectivePct,
    capped: feeCap != null && feeCap < feePct,
    gross_fee: grossFee,
    expenses,
    net_profit: netProfit,
  };
}
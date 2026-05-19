import React, { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calculator } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';

export default function ProfitCalculator({ surplusAmount = 0, defaultFeePercent = 30 }) {
  const [feePercent, setFeePercent] = useState(defaultFeePercent);
  const [expenses, setExpenses] = useState('');

  const amount = Number(surplusAmount) || 0;
  const fee = Number(feePercent) || 0;
  const exp = Number(expenses) || 0;

  const { feeAmount, netToClaimant, profit } = useMemo(() => {
    const feeAmount = amount * (fee / 100);
    const netToClaimant = amount - feeAmount;
    const profit = feeAmount - exp;
    return { feeAmount, netToClaimant, profit };
  }, [amount, fee, exp]);

  return (
    <Card className="p-6">
      <h3 className="font-display text-xl mb-1 flex items-center gap-2">
        <Calculator className="w-5 h-5 text-muted-foreground" />
        Profit calculator
      </h3>
      <p className="text-sm text-muted-foreground mb-5">
        Estimate your take-home profit after fees and expenses.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <Label>Surplus amount</Label>
          <Input
            type="number"
            value={amount}
            readOnly
            disabled
            className="mt-1.5 bg-muted/50"
          />
        </div>
        <div>
          <Label>Fee %</Label>
          <Input
            type="number"
            step="0.01"
            value={feePercent}
            onChange={(e) => setFeePercent(e.target.value)}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label>Estimated expenses ($)</Label>
          <Input
            type="number"
            step="0.01"
            value={expenses}
            onChange={(e) => setExpenses(e.target.value)}
            placeholder="0.00"
            className="mt-1.5"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat label="Your fee" value={formatCurrency(feeAmount)} />
        <Stat label="Net to claimant" value={formatCurrency(netToClaimant)} />
        <Stat
          label="Estimated profit"
          value={formatCurrency(profit)}
          highlight
          negative={profit < 0}
        />
      </div>
    </Card>
  );
}

function Stat({ label, value, highlight, negative }) {
  return (
    <div
      className={`rounded-lg border p-4 ${
        highlight
          ? negative
            ? 'border-destructive/40 bg-destructive/5'
            : 'border-accent/40 bg-accent/10'
          : 'border-border bg-muted/20'
      }`}
    >
      <div className="text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
        {label}
      </div>
      <div
        className={`font-display text-2xl mt-1 ${
          negative ? 'text-destructive' : ''
        }`}
      >
        {value}
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CheckCircle, X, Tag, Loader2 } from 'lucide-react';

// Hardcoded discount codes for the July 4th early supporter campaign
// discount_type: 'fixed' = dollars off, 'percent' = percent off
const DISCOUNT_CODES = {
  'JULY4PRO': { discount_type: 'fixed', amount: 50, description: '$50 off Lifetime PRO ($99 → $49)', applies_to: 'lifetime_pro', stripe_coupon_id: null, valid_until: '2026-07-04' },
  'EARLYBIRD': { discount_type: 'fixed', amount: 30, description: '$30 off Lifetime PRO ($99 → $69)', applies_to: 'lifetime_pro', stripe_coupon_id: null, valid_until: '2026-07-04' },
  'FOUNDER99': { discount_type: 'fixed', amount: 0, description: 'Founders rate — $99 Lifetime PRO', applies_to: 'lifetime_pro', stripe_coupon_id: null, valid_until: '2026-07-04' },
};

export function validateDiscountCode(code) {
  if (!code) return null;
  const normalized = code.trim().toUpperCase();
  const disc = DISCOUNT_CODES[normalized];
  if (!disc) return null;
  // Check expiry
  if (disc.valid_until && new Date() > new Date(disc.valid_until + 'T23:59:59')) return null;
  return { code: normalized, ...disc };
}

export default function DiscountCodeInput({ onApply, appliedCode, planKey }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleApply = () => {
    setError('');
    setChecking(true);
    setTimeout(() => {
      const result = validateDiscountCode(value);
      if (!result) {
        setError('Invalid or expired discount code.');
      } else if (result.applies_to && planKey && !planKey.includes(result.applies_to.replace('lifetime_', ''))) {
        setError(`This code only applies to ${result.applies_to.replace(/_/g, ' ')} plans.`);
      } else {
        onApply(result);
        setValue('');
      }
      setChecking(false);
    }, 400);
  };

  const handleRemove = () => {
    onApply(null);
    setValue('');
    setError('');
  };

  if (appliedCode) {
    return (
      <div className="flex items-center gap-2 p-3 bg-success-soft border border-success-soft rounded-lg">
        <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-success">{appliedCode.code} applied</div>
          <div className="text-xs text-muted-foreground">{appliedCode.description}</div>
        </div>
        <button onClick={handleRemove} className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={value}
            onChange={e => { setValue(e.target.value.toUpperCase()); setError(''); }}
            placeholder="Discount code (optional)"
            className="pl-8 text-sm uppercase"
            onKeyDown={e => e.key === 'Enter' && value && handleApply()}
          />
        </div>
        <Button variant="outline" size="sm" onClick={handleApply} disabled={!value.trim() || checking} className="shrink-0">
          {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Apply'}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
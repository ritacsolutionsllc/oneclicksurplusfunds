import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck } from 'lucide-react';
import { validateRuleSet } from '@/lib/ruleEngine';
import { VALIDATION_STATUS_LABELS, VALIDATION_STATUS_COLORS } from '@/lib/ruleEngineEnums';

const STATUS_ICON = {
  pass: <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />,
  warning: <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0" />,
  fail: <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />,
};

const STATUS_ROW_COLOR = {
  pass: '',
  warning: 'bg-yellow-50/50',
  fail: 'bg-red-50/50',
};

export default function RuleSetValidationPanel({ ruleSet, rules, deadlineRules, instructionBlocks }) {
  if (!ruleSet) return null;

  const checks = validateRuleSet(ruleSet, rules, deadlineRules, instructionBlocks);
  const passCount = checks.filter(c => c.status === 'pass').length;
  const failCount = checks.filter(c => c.status === 'fail').length;
  const warnCount = checks.filter(c => c.status === 'warning').length;

  const overallStatus = failCount > 0 ? 'fail' : warnCount > 0 ? 'warning' : 'pass';

  return (
    <Card className="p-5">
      <div className="flex items-center gap-3 mb-4">
        <ShieldCheck className={`w-5 h-5 ${overallStatus === 'pass' ? 'text-green-600' : overallStatus === 'warning' ? 'text-yellow-600' : 'text-red-600'}`} />
        <div className="flex-1">
          <div className="font-semibold text-sm">Rule Set Validation</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {passCount} pass · {warnCount} warning · {failCount} fail
          </div>
        </div>
        <Badge className={`text-xs ${VALIDATION_STATUS_COLORS[ruleSet.validation_status]}`}>
          {VALIDATION_STATUS_LABELS[ruleSet.validation_status]}
        </Badge>
      </div>

      <div className="space-y-1">
        {checks.map((check, i) => (
          <div key={i} className={`flex items-center gap-3 rounded px-3 py-2 text-sm ${STATUS_ROW_COLOR[check.status]}`}>
            {STATUS_ICON[check.status]}
            <span className="flex-1 font-medium">{check.label}</span>
            {check.note && <span className="text-xs text-muted-foreground text-right max-w-xs">{check.note}</span>}
          </div>
        ))}
      </div>

      {failCount === 0 && warnCount === 0 && (
        <div className="mt-3 text-xs text-green-700 bg-green-50 rounded px-3 py-2">
          All checks passed. This rule set is ready to be marked as Production Ready.
        </div>
      )}
    </Card>
  );
}
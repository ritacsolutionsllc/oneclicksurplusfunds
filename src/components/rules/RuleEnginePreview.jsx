import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { evaluateCondition, buildEvalContext } from '@/lib/ruleEngine';
import { REQUIREMENT_STATUS_COLORS, REQUIREMENT_STATUS_LABELS, RULE_PRIORITY_LABELS, REQUIREMENT_KEY_LABELS } from '@/lib/ruleEngineEnums';
import { CheckCircle2, AlertTriangle, XCircle, Play, Clock } from 'lucide-react';

const SCENARIOS = {
  owner: { label: 'Owner Claim', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_deceased_owner: false, has_assignment: false, has_trust: false, has_poa: false, has_lien: false, is_joint_owner_case: false, is_foreign_entity: false, has_business_claimant: false }, claimant: { role: 'owner', entity_type: 'individual' } } },
  heir: { label: 'Heir Claim', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_deceased_owner: true }, claimant: { role: 'heir', entity_type: 'individual' } } },
  lienholder: { label: 'Lienholder Claim', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_lien: true }, claimant: { role: 'lienholder', entity_type: 'individual' } } },
  assignee: { label: 'Assignee Claim', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_assignment: true }, claimant: { role: 'assignee', entity_type: 'individual' } } },
  poa: { label: 'POA / Representative', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_poa: true }, claimant: { role: 'poa', entity_type: 'individual' } } },
  trust: { label: 'Trust Claimant', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_trust: true }, claimant: { role: 'trustee', entity_type: 'trust' } } },
  corporation: { label: 'Corporation Claimant', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_business_claimant: true }, claimant: { role: 'corporation', entity_type: 'business' } } },
  llc: { label: 'LLC Claimant', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', has_business_claimant: true }, claimant: { role: 'llc', entity_type: 'business' } } },
  partnership: { label: 'Partnership', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds' }, claimant: { role: 'partnership', entity_type: 'business' } } },
  joint_owners: { label: 'Joint Owners', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', is_joint_owner_case: true }, claimant: { role: 'owner', entity_type: 'individual' } } },
  foreign_llc: { label: 'Foreign LLC', ctx: { claim: { claim_type: 'tax_sale_excess_proceeds', is_foreign_entity: true, has_business_claimant: true }, claimant: { role: 'llc', entity_type: 'business' } } },
};

export default function RuleEnginePreview({ rules, deadlineRules, ruleSet }) {
  const [scenario, setScenario] = useState('owner');
  const [ran, setRan] = useState(false);
  const [results, setResults] = useState([]);

  const runPreview = () => {
    const sc = SCENARIOS[scenario];
    if (!sc || !rules.length) return;
    const ctx = sc.ctx;
    const out = rules
      .filter(r => r.active)
      .map(r => {
        const applies = evaluateCondition(r.condition_json, ctx);
        let parsedOutput = {};
        try { parsedOutput = JSON.parse(r.output_json || '{}'); } catch {}
        return { rule: r, applies, parsedOutput };
      })
      .filter(r => r.applies || r.rule.status === 'required')
      .sort((a, b) => (a.rule.sort_order || 0) - (b.rule.sort_order || 0));
    setResults(out);
    setRan(true);
  };

  const required = results.filter(r => r.applies && r.rule.status === 'required');
  const conditional = results.filter(r => r.applies && r.rule.status === 'conditional');
  const optional = results.filter(r => r.applies && r.rule.status === 'optional');
  const notApplies = results.filter(r => !r.applies && r.rule.status !== 'required');

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="font-semibold text-sm mb-3">Preview Scenario</div>
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={scenario} onValueChange={setScenario}>
            <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(SCENARIOS).map(([k, s]) => <SelectItem key={k} value={k}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={runPreview} disabled={!rules.length}>
            <Play className="w-3.5 h-3.5 mr-1.5" /> Run Preview
          </Button>
          <span className="text-xs text-muted-foreground">{rules.length} active rules to evaluate</span>
        </div>
      </Card>

      {ran && (
        <div className="space-y-3">
          <div className="flex gap-3 text-xs">
            <span className="text-green-700 font-medium">{required.length} required</span>
            <span className="text-yellow-700 font-medium">{conditional.length} conditional</span>
            <span className="text-blue-700 font-medium">{optional.length} optional</span>
            <span className="text-muted-foreground">{notApplies.length} not triggered</span>
          </div>

          {ruleSet && (
            <Card className="p-3 text-xs space-y-1">
              <div className="font-medium mb-1">Rule Set Flags</div>
              <div className="grid grid-cols-2 gap-1">
                {[
                  ['Notarized Claim Form', ruleSet.notarized_claim_form_required],
                  ['Separate Per Parcel', ruleSet.separate_claim_per_parcel],
                  ['Files Reviewed Only After Deadline', ruleSet.files_reviewed_only_after_deadline],
                  ['Originals Required', ruleSet.originals_required],
                  ['Allows Assignment', ruleSet.allows_assignment],
                  ['Must Be Postmarked', ruleSet.must_be_postmarked_by_deadline],
                ].map(([label, val]) => (
                  <div key={label} className={`flex items-center gap-1.5 px-2 py-1 rounded border ${val ? 'border-orange-200 bg-orange-50 text-orange-800' : 'border-border text-muted-foreground'}`}>
                    {val ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3 opacity-40" />}
                    {label}: {val ? 'YES' : 'No'}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {deadlineRules.length > 0 && (
            <Card className="p-3 text-xs">
              <div className="flex items-center gap-2 font-medium mb-2"><Clock className="w-3.5 h-3.5" /> Deadline Rules</div>
              {deadlineRules.map((dr, i) => (
                <div key={i} className="border-l-2 border-warning pl-3 space-y-0.5">
                  <div className="font-medium">{dr.deadline_name}</div>
                  <div className="text-muted-foreground">{dr.deadline_description}</div>
                  <div>Trigger: {dr.trigger_type} + {dr.trigger_offset_days} days ({dr.filing_window_type})</div>
                </div>
              ))}
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="px-4 py-2.5 bg-muted/30 border-b border-border text-xs font-semibold">Evaluation Results — {SCENARIOS[scenario].label}</div>
            <div className="divide-y divide-border">
              {results.map(({ rule, applies, parsedOutput }, i) => (
                <div key={i} className={`px-4 py-3 flex items-start gap-3 text-sm ${!applies ? 'opacity-40' : ''}`}>
                  {applies ? (
                    rule.status === 'required' ? <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" /> :
                    rule.status === 'conditional' ? <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" /> :
                    <CheckCircle2 className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  ) : <XCircle className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{parsedOutput.display_label || rule.rule_name}</span>
                      <Badge className={`text-[10px] px-1.5 py-0 ${REQUIREMENT_STATUS_COLORS[rule.status]}`}>{REQUIREMENT_STATUS_LABELS[rule.status]}</Badge>
                      {parsedOutput.blocking && <Badge className="text-[10px] px-1.5 py-0 bg-red-100 text-red-800">BLOCKING</Badge>}
                      {parsedOutput.notarization_required && <Badge className="text-[10px] px-1.5 py-0 bg-orange-100 text-orange-800">NOTARIZE</Badge>}
                    </div>
                    {parsedOutput.help_text && applies && <div className="text-xs text-muted-foreground mt-0.5">{parsedOutput.help_text}</div>}
                  </div>
                  {!applies && <span className="text-[10px] text-muted-foreground flex-shrink-0">condition not met</span>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
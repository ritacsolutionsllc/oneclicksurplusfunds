import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, Edit2, Trash2, GripVertical, Eye, EyeOff } from 'lucide-react';
import {
  REQUIREMENT_TYPE_LABELS, REQUIREMENT_STATUS_LABELS, REQUIREMENT_STATUS_COLORS,
  RULE_PRIORITY_LABELS, RULE_PRIORITY_COLORS, REQUIREMENT_KEY_LABELS
} from '@/lib/ruleEngineEnums';

export default function RequirementRuleRow({ rule, onEdit, onDelete, onToggle }) {
  const [expanded, setExpanded] = useState(false);

  let parsedOutput = {};
  let parsedCondition = null;
  try { parsedOutput = JSON.parse(rule.output_json || '{}'); } catch {}
  try { parsedCondition = JSON.parse(rule.condition_json || 'null'); } catch {}

  const statusColor = REQUIREMENT_STATUS_COLORS[rule.status] || '';
  const priorityColor = RULE_PRIORITY_COLORS[rule.priority] || '';

  return (
    <div className={`border-b border-border last:border-0 ${!rule.active ? 'opacity-50' : ''}`}>
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
        <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0 cursor-move" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium truncate">{rule.rule_name}</span>
            <Badge className={`text-[10px] px-1.5 py-0 ${statusColor}`}>{REQUIREMENT_STATUS_LABELS[rule.status]}</Badge>
            <Badge className={`text-[10px] px-1.5 py-0 ${priorityColor}`}>{RULE_PRIORITY_LABELS[rule.priority]}</Badge>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">{REQUIREMENT_TYPE_LABELS[rule.requirement_type]}</Badge>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Key: <span className="font-mono">{rule.requirement_key}</span>
            {parsedOutput.display_label && <> · {parsedOutput.display_label}</>}
            {parsedCondition && <span className="ml-1.5 text-primary">· Conditional</span>}
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onToggle(rule)} title={rule.active ? 'Deactivate' : 'Activate'}>
            {rule.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </Button>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onEdit(rule)}>
            <Edit2 className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => onDelete(rule)}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setExpanded(e => !e)}>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {parsedOutput.help_text && (
            <div className="text-xs text-muted-foreground bg-muted/40 rounded p-2.5">
              <span className="font-medium text-foreground">Help text:</span> {parsedOutput.help_text}
            </div>
          )}
          {parsedOutput.warning_text && (
            <div className="text-xs text-warning bg-warning-soft rounded p-2.5">
              <span className="font-medium">Warning:</span> {parsedOutput.warning_text}
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {['blocking', 'notarization_required', 'show_in_checklist', 'show_in_packet', 'show_in_intake', 'separate_per_parcel'].map(flag => (
              <div key={flag} className={`px-2 py-1 rounded border text-center ${parsedOutput[flag] ? 'border-green-200 bg-green-50 text-green-800' : 'border-border text-muted-foreground'}`}>
                {flag.replace(/_/g, ' ')}: {parsedOutput[flag] ? '✓' : '–'}
              </div>
            ))}
          </div>
          {parsedCondition && (
            <div className="text-xs bg-muted/40 rounded p-2.5">
              <div className="font-medium text-foreground mb-1">Condition logic:</div>
              <pre className="text-muted-foreground whitespace-pre-wrap font-mono text-[10px]">{JSON.stringify(parsedCondition, null, 2)}</pre>
            </div>
          )}
          {rule.source_reference && (
            <div className="text-xs text-muted-foreground">Source: {rule.source_reference}</div>
          )}
        </div>
      )}
    </div>
  );
}
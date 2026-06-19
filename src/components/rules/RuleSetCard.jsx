import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Calendar, CheckCircle2, AlertTriangle, Edit2, Copy, Power } from 'lucide-react';
import {
  RULE_SCOPE, CLAIM_TYPE_LABELS, VALIDATION_STATUS_LABELS, VALIDATION_STATUS_COLORS, RULE_PRIORITY_COLORS
} from '@/lib/ruleEngineEnums';

export default function RuleSetCard({ ruleSet, rulesCount, deadlineCount, onEdit, onClone, onToggle, selected, onClick }) {
  const statusColor = VALIDATION_STATUS_COLORS[ruleSet.validation_status] || 'bg-muted text-muted-foreground';
  const scopeColor = ruleSet.scope === 'county_override' ? 'bg-purple-100 text-purple-800' : ruleSet.scope === 'state_default' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-700';

  return (
    <Card
      className={`p-4 cursor-pointer transition-all border-2 ${selected ? 'border-primary' : 'border-border hover:border-primary/40'}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <Badge className={`text-[10px] px-2 py-0.5 ${scopeColor}`}>{RULE_SCOPE[ruleSet.scope]}</Badge>
            <Badge className={`text-[10px] px-2 py-0.5 ${statusColor}`}>{VALIDATION_STATUS_LABELS[ruleSet.validation_status]}</Badge>
            {!ruleSet.active && <Badge className="text-[10px] px-2 py-0.5 bg-muted text-muted-foreground">Inactive</Badge>}
          </div>
          <div className="font-semibold text-sm mt-1 truncate">
            {ruleSet.county_name || (ruleSet.scope === 'state_default' ? `${ruleSet.state} State Default` : 'Global Default')}
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
            <MapPin className="w-3 h-3" />
            {ruleSet.state} · {CLAIM_TYPE_LABELS[ruleSet.claim_type]}
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />{rulesCount || 0} rules</span>
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{deadlineCount || 0} deadlines</span>
            {ruleSet.version_label && <span className="font-mono">{ruleSet.version_label}</span>}
          </div>
        </div>
        <div className="flex flex-col gap-1.5" onClick={e => e.stopPropagation()}>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onEdit(ruleSet)}>
            <Edit2 className="w-3 h-3 mr-1" /> Edit
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onClone(ruleSet)}>
            <Copy className="w-3 h-3 mr-1" /> Clone
          </Button>
          <Button size="sm" variant="ghost" className={`h-7 px-2 text-xs ${ruleSet.active ? 'text-warning' : 'text-success'}`} onClick={() => onToggle(ruleSet)}>
            <Power className="w-3 h-3 mr-1" /> {ruleSet.active ? 'Disable' : 'Enable'}
          </Button>
        </div>
      </div>
      {ruleSet.last_reviewed_at && (
        <div className="text-[10px] text-muted-foreground mt-2">Last reviewed: {ruleSet.last_reviewed_at} {ruleSet.maintained_by ? `by ${ruleSet.maintained_by}` : ''}</div>
      )}
    </Card>
  );
}
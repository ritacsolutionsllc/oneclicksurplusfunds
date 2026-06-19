import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, FlaskConical, CheckCircle2, AlertTriangle, XCircle, FileText } from 'lucide-react';
import { QA_STATUSES, CAPABILITY_LABELS, TEMPLATE_TYPES } from '@/lib/pdfTemplateEngine';

function StatusBadge({ status, map }) {
  const cfg = map[status] || { label: status, color: 'muted' };
  const colorMap = {
    success: 'bg-success-soft text-success border-success-soft',
    warning: 'bg-warning-soft text-warning border-warning-soft',
    critical: 'bg-critical-soft text-critical border-critical-soft',
    info: 'bg-info-soft text-info border-info-soft',
    muted: 'bg-muted text-muted-foreground border-border',
  };
  return (
    <Badge className={`text-[10px] px-2 py-0.5 ${colorMap[cfg.color] || colorMap.muted}`}>
      {cfg.label}
    </Badge>
  );
}

export default function CountyTemplateCard({ county, template, capability, rules, onOpenMapper }) {
  const qaCfg = QA_STATUSES[template?.qa_status] || QA_STATUSES.draft;
  const capCfg = CAPABILITY_LABELS[capability] || CAPABILITY_LABELS.not_configured;
  const typeCfg = TEMPLATE_TYPES[template?.template_type];

  const capColorMap = {
    auto_fill: 'text-success',
    partial_fill: 'text-warning',
    download_only: 'text-muted-foreground',
    not_configured: 'text-muted-foreground',
    broken: 'text-critical',
  };

  return (
    <Card className="p-5 space-y-4 hover-lift">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-sm text-foreground truncate">{county?.name}, {county?.state}</div>
          {template?.template_name && (
            <div className="text-xs text-muted-foreground mt-0.5 truncate">{template.template_name}</div>
          )}
        </div>
        <StatusBadge status={template?.qa_status || 'draft'} map={QA_STATUSES} />
      </div>

      {/* Capability row */}
      <div className="flex items-center gap-2 text-xs">
        {capability === 'auto_fill' && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
        {(capability === 'partial_fill' || capability === 'download_only') && <AlertTriangle className="w-3.5 h-3.5 text-warning" />}
        {(capability === 'broken' || capability === 'not_configured') && <XCircle className="w-3.5 h-3.5 text-critical" />}
        <span className={`font-medium ${capColorMap[capability]}`}>{capCfg.label}</span>
        <span className="text-muted-foreground">· {capCfg.desc}</span>
      </div>

      {/* Meta grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {rules?.claim_type && (
          <span><span className="text-foreground">Type:</span> {rules.claim_type.replace(/_/g, ' ')}</span>
        )}
        {typeCfg && (
          <span><span className="text-foreground">Format:</span> {typeCfg.label}</span>
        )}
        {template?.last_tested_at && (
          <span><span className="text-foreground">Tested:</span> {template.last_tested_at}</span>
        )}
        {template?.template_version && (
          <span><span className="text-foreground">Version:</span> {template.template_version}</span>
        )}
      </div>

      {/* QA notes snippet */}
      {template?.qa_notes && (
        <div className="text-xs text-muted-foreground italic border-t border-border pt-3 line-clamp-2">
          {template.qa_notes}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={onOpenMapper}>
          <FlaskConical className="w-3.5 h-3.5 mr-1.5" /> Configure Template
        </Button>
        {template?.template_source_url && (
          <a href={template.template_source_url} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="ghost" className="text-xs">
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </a>
        )}
      </div>
    </Card>
  );
}
import React from 'react';
import { cn } from '@/lib/utils';
import { Globe, Database, FileText, Sparkles, DollarSign } from 'lucide-react';

const TYPE_CFG = {
  paid: { icon: DollarSign, cls: 'bg-pro-soft text-pro border-pro-soft', label: 'Paid' },
  freemium: { icon: Sparkles, cls: 'bg-info-soft text-info border-info-soft', label: 'Freemium' },
  free: { icon: Globe, cls: 'bg-secondary text-secondary-foreground border-border', label: 'Free' },
  public_record: { icon: FileText, cls: 'bg-new-soft text-status-new border-new-soft', label: 'Public Record' },
  open_web: { icon: Database, cls: 'bg-muted text-muted-foreground border-border', label: 'Open Web' },
};

export default function SourceBadge({ source }) {
  const cfg = TYPE_CFG[source.source_type] || TYPE_CFG.open_web;
  const Icon = cfg.icon;
  const content = (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border text-[11px] px-2 py-0.5', cfg.cls)}>
      <Icon className="w-3 h-3" />
      <span className="font-medium truncate max-w-[180px]">{source.source_name}</span>
      <span className="text-[9px] uppercase tracking-wider opacity-70">{cfg.label}</span>
    </span>
  );
  return source.url ? <a href={source.url} target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">{content}</a> : content;
}
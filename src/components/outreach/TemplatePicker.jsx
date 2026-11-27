import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency } from '@/lib/plan';

// Fills {{placeholders}} from the claim record.
function fillPlaceholders(text, claim) {
  if (!text) return '';
  return text
    .replaceAll('{{owner_name}}', claim?.owner_name || '')
    .replaceAll('{{county}}', [claim?.county_name, claim?.state].filter(Boolean).join(', '))
    .replaceAll('{{amount}}', claim?.amount ? formatCurrency(claim.amount) : '');
}

// Dropdown that inserts a saved outreach template into the communication log.
export default function TemplatePicker({ claim, onApply }) {
  const { data: templates = [] } = useQuery({
    queryKey: ['outreach_templates'],
    queryFn: () => base44.entities.OutreachTemplate.list('-updated_date', 100),
    // Mounted in every compose form; templates change only when the user edits them.
    staleTime: 60_000,
  });

  const bumpUseCount = useMutation({
    mutationFn: (t) => base44.entities.OutreachTemplate.update(t.id, { use_count: (t.use_count || 0) + 1 }),
  });

  const handleSelect = (id) => {
    const t = templates.find((tpl) => tpl.id === id);
    if (!t) return;
    const filled = fillPlaceholders(t.subject ? `Subject: ${fillPlaceholders(t.subject, claim)}\n\n${t.body}` : t.body, claim);
    onApply(filled, t);
    bumpUseCount.mutate(t);
  };

  if (templates.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">
        No saved templates yet — <Link to="/templates" className="text-primary hover:underline">create one</Link>
      </span>
    );
  }

  return (
    <Select value="" onValueChange={handleSelect}>
      <SelectTrigger className="w-56 h-8 text-xs">
        <SelectValue placeholder="Insert a saved template…" />
      </SelectTrigger>
      <SelectContent>
        {templates.map((t) => (
          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
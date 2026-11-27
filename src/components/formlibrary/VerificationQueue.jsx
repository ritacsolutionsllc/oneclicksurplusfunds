import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Clock, Link2Off } from 'lucide-react';
import { FormStatusBadge, VerificationBadge, ConfidenceBadge } from './FormStatusBadge';
import { FORM_CATEGORY_LABELS } from '@/lib/formLibraryEnums';

export default function VerificationQueue({ onSelectForm }) {
  const { data: forms = [], isLoading } = useQuery({
    queryKey: ['county_form_records'],
    queryFn: () => base44.entities.CountyFormRecord.list('-created_date', 200),
    // Same queue scan on every open; shares the key FormLibraryIndex uses.
    staleTime: 60_000,
  });

  const needsFirstReview = forms.filter(f => f.current_verification_status === 'unverified');
  const stale = forms.filter(f => f.stale_review_flag || f.current_form_status === 'stale_needs_review');
  const broken = forms.filter(f => f.current_form_status === 'broken_link' || f.current_verification_status === 'broken');
  const pendingReview = forms.filter(f => f.current_verification_status === 'pending_review');

  if (isLoading) return <div className="p-6 text-muted-foreground text-sm">Loading…</div>;

  const Section = ({ title, icon: Icon, items, color }) => (
    <div className="space-y-2">
      <div className={`flex items-center gap-2 text-sm font-semibold ${color}`}>
        <Icon className="w-4 h-4" />{title} ({items.length})
      </div>
      {items.length === 0 ? (
        <div className="text-xs text-muted-foreground pl-6">None — all clear.</div>
      ) : items.map(f => (
        <Card key={f.id} className="p-3 cursor-pointer hover:bg-muted/20 transition-colors" onClick={() => onSelectForm(f)}>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm truncate">{f.form_name}</div>
              <div className="text-xs text-muted-foreground">{f.county_name || f.state} · {FORM_CATEGORY_LABELS[f.form_category]}</div>
            </div>
            <div className="flex gap-1 flex-wrap">
              <FormStatusBadge status={f.current_form_status} />
              <VerificationBadge status={f.current_verification_status} />
              <ConfidenceBadge level={f.confidence_level} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <Section title="Broken Links" icon={Link2Off} items={broken} color="text-red-600 dark:text-red-400" />
      <Section title="Stale / Needs Review" icon={AlertTriangle} items={stale} color="text-orange-600 dark:text-orange-400" />
      <Section title="Pending First Review" icon={Clock} items={needsFirstReview} color="text-yellow-600 dark:text-yellow-400" />
      <Section title="Pending Re-review" icon={Clock} items={pendingReview} color="text-blue-600 dark:text-blue-400" />
    </div>
  );
}
import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Scale, CalendarClock, AlertTriangle, BookOpen, ArrowRight } from 'lucide-react';
import DifficultyBadge from '@/components/common/DifficultyBadge';

export default function ClaimCountyPlaybook({ claim }) {
  const countyName = claim?.county_name;
  const state = claim?.state;

  const { data: county, isLoading } = useQuery({
    queryKey: ['county-playbook', countyName, state],
    queryFn: async () => {
      if (!countyName) return null;
      const matches = await base44.entities.County.filter({
        name: countyName,
        ...(state ? { state: state.toUpperCase() } : {}),
      }, '-rank', 1);
      return matches?.[0] || null;
    },
    enabled: !!countyName,
  });

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="h-4 w-40 rounded animate-shimmer" />
      </Card>
    );
  }

  if (!county) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-muted-foreground">
          <MapPin className="w-3.5 h-3.5" /> County playbook
        </div>
        <h3 className="font-display text-xl mt-2">
          {countyName ? `${countyName}${state ? `, ${state}` : ''}` : 'No county set'}
        </h3>
        <p className="text-sm text-muted-foreground mt-2">
          This county hasn't been added yet. Check back soon or contact support to request it.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-muted-foreground">
            <MapPin className="w-3.5 h-3.5" /> What to know about
          </div>
          <h3 className="font-display text-2xl mt-1">{county.name}, {county.state}</h3>
        </div>
        <DifficultyBadge county={county} />
      </div>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {county.claim_deadline && (
          <Fact icon={CalendarClock} label="Deadline" value={county.claim_deadline} />
        )}
        {county.rules_text && (
          <Fact icon={Scale} label="Statute / rules" value={county.rules_text} clamp />
        )}
        {county.filing_office && (
          <Fact icon={MapPin} label="Filing office" value={county.filing_office} />
        )}
        {county.fee_cap != null && (
          <Fact icon={Scale} label="Fee cap" value={`${county.fee_cap}%`} />
        )}
      </div>

      {(county.common_pitfalls || county.pro_tip) && (
        <div className="mt-5 space-y-3">
          {county.common_pitfalls && (
            <div className="flex items-start gap-2 rounded-lg border border-warning-soft bg-warning-soft p-3">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
              <div className="text-sm text-foreground/90"><span className="font-medium">Watch out: </span>{county.common_pitfalls}</div>
            </div>
          )}
          {county.pro_tip && (
            <div className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Pro tip: </span>{county.pro_tip}</div>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center gap-2 flex-wrap">
        <Link to={`/playbooks/${county.slug}`}>
          <Button size="sm" variant="outline">
            <BookOpen className="w-3.5 h-3.5 mr-1.5" /> Open full playbook
          </Button>
        </Link>
        {county.list_url && (
          <a href={county.list_url} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="ghost">
              Official surplus list <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </a>
        )}
      </div>
    </Card>
  );
}

function Fact({ icon: Icon, label, value, clamp }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{label}</div>
        <div className={`text-sm text-foreground/90 mt-0.5 ${clamp ? 'line-clamp-3' : ''}`}>{value}</div>
      </div>
    </div>
  );
}
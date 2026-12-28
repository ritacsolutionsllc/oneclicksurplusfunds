import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import MobileSelect from '@/components/common/MobileSelect';
import { CalendarDays, AlertTriangle, ExternalLink, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buildCalendarEvents, groupByMonth } from '@/lib/calendarEvents';
import { US_STATES } from '@/lib/libraryCategories';
import { format } from 'date-fns';
import { formatCurrency } from '@/lib/plan';
import { cn } from '@/lib/utils';
import CalendarSyncPanel from '@/components/calendar/CalendarSyncPanel';

const STATE_OPTIONS = [{ value: 'all', label: 'All states' }, ...US_STATES.map((s) => ({ value: s, label: s }))];
const TYPE_OPTIONS = [
  { value: 'all', label: 'All event types' },
  { value: 'claim_deadline', label: 'My claim deadlines' },
  { value: 'county_deadline', label: 'County deadlines' },
];

export default function CalendarPage() {
  const [stateFilter, setStateFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const { data: counties = [] } = useQuery({
    queryKey: ['counties_for_calendar'],
    queryFn: () => base44.entities.County.list('-last_scraped', 500),
    // County deadlines move when the monitor re-crawls, not between page views.
    staleTime: 5 * 60 * 1000,
  });

  const { data: claims = [] } = useQuery({
    queryKey: ['claims_for_calendar'],
    queryFn: () => base44.entities.Claim.list('-created_date', 500),
  });

  const allEvents = useMemo(() => buildCalendarEvents({ counties, claims }), [counties, claims]);

  const filtered = useMemo(() => {
    return allEvents.filter((e) => {
      if (stateFilter !== 'all' && e.state !== stateFilter) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      return true;
    });
  }, [allEvents, stateFilter, typeFilter]);

  const months = useMemo(() => groupByMonth(filtered), [filtered]);
  const urgent = filtered.filter((e) => e.days_out <= 14);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="National Calendar"
        title="Upcoming deadlines & auctions"
        description="Every claim deadline and county window in one timeline. Confirm each date with the county."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8">
        {urgent.length > 0 && (
          <Card className="p-4 mb-6 border-critical-soft bg-critical-soft">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-critical flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-critical">
                  {urgent.length} deadline{urgent.length === 1 ? '' : 's'} within 14 days
                </h3>
                <p className="text-sm text-foreground/80 mt-0.5">
                  Prioritize these on your workspace before anything else.
                </p>
              </div>
            </div>
          </Card>
        )}

        <div className="mb-6">
          <CalendarSyncPanel />
        </div>

        <Card className="p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <MobileSelect value={stateFilter} onValueChange={setStateFilter} label="State" options={STATE_OPTIONS} />
            <MobileSelect value={typeFilter} onValueChange={setTypeFilter} label="Type" options={TYPE_OPTIONS} />
          </div>
          <div className="text-xs text-muted-foreground mt-3">
            {filtered.length} upcoming event{filtered.length === 1 ? '' : 's'}
          </div>
        </Card>

        {months.length === 0 ? (
          <Card className="p-16 text-center">
            <CalendarDays className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="font-display text-xl mt-4">No upcoming events</h3>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              Add deadline dates to your claims, or browse county playbooks to discover upcoming windows.
            </p>
            <Link to="/playbooks">
              <Button className="mt-6"><Plus className="w-4 h-4 mr-1.5" /> Browse playbooks</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-8">
            {months.map((m) => (
              <section key={m.key}>
                <h2 className="font-display text-2xl mb-3">{m.label}</h2>
                <div className="space-y-2">
                  {m.events.map((e) => <EventRow key={e.id} event={e} />)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EventRow({ event }) {
  const urgent = event.days_out <= 14;
  const soon = event.days_out <= 30;
  const tone = urgent ? 'border-critical-soft bg-critical-soft/30' : soon ? 'border-warning-soft bg-warning-soft/30' : '';

  return (
    <Card className={cn('p-3 flex items-center gap-3', tone)}>
      <div className="w-14 text-center flex-shrink-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{format(event.date, 'MMM')}</div>
        <div className="font-display text-2xl leading-none">{format(event.date, 'd')}</div>
        <div className="text-[10px] text-muted-foreground">{format(event.date, 'EEE')}</div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{event.title}</div>
        <div className="text-xs text-muted-foreground">
          {event.county}{event.state ? `, ${event.state}` : ''}
          {event.amount ? ` · ${formatCurrency(event.amount)}` : ''}
          {' · '}{event.days_out === 0 ? 'today' : `in ${event.days_out} day${event.days_out === 1 ? '' : 's'}`}
        </div>
      </div>
      {event.type === 'claim_deadline' ? (
        <Link to={`/workspace/${event.claim_id}`}>
          <Button size="sm" variant="outline">Open claim</Button>
        </Link>
      ) : event.slug ? (
        <Link to={`/playbooks/${event.slug}`}>
          <Button size="sm" variant="outline">
            Playbook <ExternalLink className="w-3 h-3 ml-1" />
          </Button>
        </Link>
      ) : null}
    </Card>
  );
}
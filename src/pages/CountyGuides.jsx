import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PublicNav from '@/components/public/PublicNav';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, MapPin, ChevronRight, Lock, Loader2, Scale, FileText } from 'lucide-react';
import { DIFFICULTY, AGENT_ACCESS, CLAIM_ROUTE, LIST_FORMAT } from '@/components/countyguides/meta';
import { cn } from '@/lib/utils';

const ORDER = { easy: 0, moderate: 1, hard: 2 };

export default function CountyGuides() {
  const [q, setQ] = useState('');
  const [state, setState] = useState('all');
  const [difficulty, setDifficulty] = useState('all');

  const { data: guides = [], isLoading, isError } = useQuery({
    queryKey: ['county-guides'],
    queryFn: () => base44.entities.CountyGuide.filter({ is_published: true }, 'state', 500),
    // Public directory, verified weekly — every anonymous visitor re-read the same 500 rows.
    staleTime: 5 * 60 * 1000,
  });

  const states = useMemo(() => [...new Set(guides.map((g) => g.state))].sort(), [guides]);
  const filtered = useMemo(() => guides
    .filter((g) => state === 'all' || g.state === state)
    .filter((g) => difficulty === 'all' || g.difficulty === difficulty)
    .filter((g) => !q || `${g.county_name} ${g.state} ${g.holding_office}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (ORDER[a.difficulty] - ORDER[b.difficulty]) || a.state.localeCompare(b.state) || a.county_name.localeCompare(b.county_name)),
  [guides, state, difficulty, q]);

  const counts = useMemo(() => Object.fromEntries(Object.keys(DIFFICULTY).map((d) => [d, guides.filter((g) => g.difficulty === d).length])), [guides]);

  return (
    <div className="min-h-screen bg-background">
      <PublicNav />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <p className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Knowledge base</p>
        <h1 className="font-display text-3xl sm:text-4xl text-foreground mt-1">County surplus funds guides</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Where the money is held, how hard it is to claim, and what each county requires — every fact linked to the
          official county or state source. Step-by-step walkthroughs are included with paid membership.
        </p>

        <div className="grid sm:grid-cols-3 gap-3 mt-6">
          {Object.entries(DIFFICULTY).map(([key, d]) => (
            <button key={key} type="button" onClick={() => setDifficulty(difficulty === key ? 'all' : key)}
              className={cn('text-left rounded-xl border p-4 transition-colors', difficulty === key ? 'border-primary bg-secondary' : 'border-border bg-card hover:bg-muted')}>
              <div className="flex items-center justify-between">
                <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full border', d.className)}>{d.label}</span>
                <span className="text-sm text-muted-foreground">{counts[key] || 0} counties</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">{d.blurb}</p>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search county or office…" className="pl-9" aria-label="Search counties" />
          </div>
          <select value={state} onChange={(e) => setState(e.target.value)} aria-label="Filter by state"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm">
            <option value="all">All states</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {isLoading && <div className="flex items-center gap-2 text-muted-foreground mt-10"><Loader2 className="w-4 h-4 animate-spin" /> Loading guides…</div>}
        {isError && <p className="text-rose-600 mt-10">Couldn't load county guides. Please refresh.</p>}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="mt-10 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No counties match these filters.
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4 mt-6">
          {filtered.map((g) => {
            const d = DIFFICULTY[g.difficulty];
            return (
              <Link key={g.id} to={`/county-guides/${g.slug}`} className="group rounded-xl border border-border bg-card p-5 hover:border-primary/50 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-foreground flex items-center gap-1.5"><MapPin className="w-4 h-4 text-muted-foreground" />{g.county_name} County, {g.state}</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">{g.holding_office}</p>
                  </div>
                  <span className={cn('shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full border', d?.className)}>{d?.label}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Badge variant="outline" className="gap-1"><Scale className="w-3 h-3" />{CLAIM_ROUTE[g.claim_route]}</Badge>
                  <Badge variant="outline" className="gap-1"><FileText className="w-3 h-3" />{LIST_FORMAT[g.list_format] || 'List: see guide'}</Badge>
                  <Badge variant="outline">{AGENT_ACCESS[g.agent_access]?.label}</Badge>
                </div>
                <div className="flex items-center justify-between mt-4 text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    {g.walkthrough_step_count > 0 && <><Lock className="w-3.5 h-3.5" />{g.walkthrough_step_count}-step walkthrough (members)</>}
                  </span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground mt-10 max-w-3xl">
          Informational only, not legal advice. County procedures change — always confirm with the holding office before filing.
          Each guide shows the date it was last verified against official sources.
        </p>
      </main>
    </div>
  );
}
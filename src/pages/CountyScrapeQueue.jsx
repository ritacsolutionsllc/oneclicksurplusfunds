import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Navigate, Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Radar, Download, Copy, RefreshCw, Loader2, AlertTriangle, CheckCircle2,
  ExternalLink, Search, Flame, MapPin, Globe, FileCheck2,
} from 'lucide-react';

const REASON_LABEL = {
  no_source: 'No source',
  unverified_only: 'Unverified',
  never_succeeded: 'Never scraped',
  stale: 'Stale',
};

const REASON_STYLE = {
  no_source: 'bg-critical-soft text-critical border-critical-soft',
  unverified_only: 'bg-warning-soft text-warning border-warning-soft',
  never_succeeded: 'bg-warning-soft text-warning border-warning-soft',
  stale: 'bg-info-soft text-info border-info-soft',
};

const PRIORITY_STYLE = {
  P1: 'bg-critical-soft text-critical border-critical-soft',
  P2: 'bg-warning-soft text-warning border-warning-soft',
  P3: 'bg-muted text-muted-foreground border-border',
};

const PAGE_SIZE = 200;

export default function CountyScrapeQueue() {
  const { data: user, isLoading: userLoading } = useCurrentUser();
  const [q, setQ] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [urlOnly, setUrlOnly] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [crawling, setCrawling] = useState(false);
  const [crawlResult, setCrawlResult] = useState(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['county_scrape_queue'],
    queryFn: async () => (await base44.functions.invoke('countyScrapeQueue', {})).data,
    staleTime: 5 * 60 * 1000,
    enabled: user?.role === 'admin',
  });

  const rows = data?.rows || [];
  const summary = data?.summary;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (stateFilter !== 'all' && r.state !== stateFilter) return false;
      if (reasonFilter !== 'all' && r.reason !== reasonFilter) return false;
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (urlOnly && !r.source_url) return false;
      if (needle && !`${r.name} ${r.state} ${r.slug}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [rows, q, stateFilter, reasonFilter, priorityFilter, urlOnly]);

  const states = useMemo(
    () => (summary?.by_state || []).map((s) => s.state).sort(),
    [summary]
  );

  if (userLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (user && user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const downloadCsv = () => {
    const header = ['county', 'state', 'slug', 'priority', 'issue', 'population', 'last_success', 'days_since', 'source_url', 'next_step'];
    const lines = [header.join(',')];
    for (const r of filtered) {
      const cells = [
        r.name, r.state, r.slug, r.priority, REASON_LABEL[r.reason] || r.reason,
        r.population || '', r.last_success_at ? r.last_success_at.slice(0, 10) : '',
        r.age_days ?? '', r.source_url || '', r.next_step,
      ];
      lines.push(cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `county-scrape-queue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} counties`);
  };

  // App-native crawl: fetches each county's own website, finds its surplus list page and
  // claim form, and writes both into the County record + a source monitor for the lead
  // scraper to pick up. Replaces the standalone county_scraper.py run.
  const crawlWebsites = async () => {
    const crawlable = filtered.filter((r) => r.website).slice(0, 6);
    if (!crawlable.length) {
      toast.error('No counties in this view have a website on file');
      return;
    }
    setCrawling(true);
    setCrawlResult(null);
    try {
      const res = await base44.functions.invoke('crawlCountyWebsites', {
        county_slugs: crawlable.map((r) => r.slug),
      });
      const d = res.data || {};
      const s = d.summary || {};
      setCrawlResult(d);
      toast.success(
        `Crawled ${s.counties_crawled ?? 0} · ${s.list_pages_found ?? 0} lists · ${s.forms_found ?? 0} forms · ${s.monitors_created ?? 0} monitors`
      );
      refetch();
    } catch (e) {
      toast.error(e?.response?.data?.error || 'Crawl failed');
    } finally {
      setCrawling(false);
    }
  };

  const copySlugs = async () => {
    try {
      await navigator.clipboard.writeText(filtered.map((r) => r.slug).join('\n'));
      toast.success(`Copied ${filtered.length} county slugs`);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  const reset = () => {
    setQ('');
    setStateFilter('all');
    setReasonFilter('all');
    setPriorityFilter('all');
    setUrlOnly(false);
    setVisible(PAGE_SIZE);
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        eyebrow="Admin · Lead sources"
        title="County Scrape Queue"
        description="Every county whose official surplus list is not currently being scraped successfully — ranked so the biggest, fastest wins come first."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={crawlWebsites}
              disabled={crawling || !filtered.some((r) => r.website)}
            >
              {crawling ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Globe className="w-4 h-4 mr-1.5" />}
              {crawling ? 'Crawling…' : 'Crawl websites'}
            </Button>
            <Button size="sm" onClick={downloadCsv} disabled={!filtered.length}>
              <Download className="w-4 h-4 mr-1.5" /> Export CSV
            </Button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
                  <Radar className="w-3.5 h-3.5" /> Needs scraping
                </div>
                <div className="font-display text-3xl mt-2">{summary?.needs_scraping ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  of {summary?.counties_total ?? 0} counties tracked
                </p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-critical">
                  <Flame className="w-3.5 h-3.5" /> Priority 1
                </div>
                <div className="font-display text-3xl mt-2">{summary?.by_priority?.P1 ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">big or broken — do these first</p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-success">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Quick wins
                </div>
                <div className="font-display text-3xl mt-2">{summary?.quick_wins ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  list URL known · {summary?.forms_found ?? 0} forms verified
                </p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
                  <AlertTriangle className="w-3.5 h-3.5" /> Healthy
                </div>
                <div className="font-display text-3xl mt-2">{summary?.healthy ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">scraped successfully this week</p>
              </Card>
            </div>

            {/* Last crawl results */}
            {crawlResult && (
              <Card className="p-5">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" /> Last website crawl
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{crawlResult.summary?.counties_crawled ?? 0} crawled</span>
                    <span>·</span>
                    <span>{crawlResult.summary?.list_pages_found ?? 0} lists</span>
                    <span>·</span>
                    <span>{crawlResult.summary?.forms_found ?? 0} forms</span>
                    <span>·</span>
                    <span>{crawlResult.summary?.monitors_created ?? 0} monitors</span>
                    <button onClick={() => setCrawlResult(null)} className="underline underline-offset-2 ml-1">
                      Dismiss
                    </button>
                  </div>
                </div>
                <div className="mt-3 divide-y divide-border">
                  {(crawlResult.processed || []).map((p) => (
                    <div key={p.slug} className="py-2.5 flex items-start justify-between gap-3 flex-wrap">
                      <div className="min-w-0">
                        <div className="text-sm font-medium">
                          {p.name} <span className="text-muted-foreground font-normal">· {p.state}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {p.status === 'crawled'
                            ? [
                                p.list_page && 'list page',
                                p.claim_form_verified && 'form verified',
                                p.mailing_address && 'mailing address',
                                p.notarization_required === true && 'notarization required',
                                p.supporting_docs && 'supporting docs',
                              ].filter(Boolean).join(' · ') || 'no surplus page found on the site'
                            : (p.reason || p.status)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-xs">
                        {p.list_page && (
                          <a href={p.list_page} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            List
                          </a>
                        )}
                        {p.claim_form_url && (
                          <a href={p.claim_form_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            Form
                          </a>
                        )}
                        {p.status === 'crawled'
                          ? <CheckCircle2 className="w-4 h-4 text-success" />
                          : <AlertTriangle className="w-4 h-4 text-warning" />}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Issue breakdown */}
            <Card className="p-5">
              <div className="text-sm font-semibold mb-3">Why they need scraping</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(summary?.by_reason || {}).map(([reason, count]) => (
                  <button
                    key={reason}
                    onClick={() => { setReasonFilter(reason); setVisible(PAGE_SIZE); }}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${REASON_STYLE[reason] || 'bg-muted'} ${reasonFilter === reason ? 'ring-2 ring-primary/40' : ''}`}
                  >
                    {REASON_LABEL[reason] || reason} · {count}
                  </button>
                ))}
                {reasonFilter !== 'all' && (
                  <button onClick={() => setReasonFilter('all')} className="text-xs px-3 py-1.5 rounded-full border border-border text-muted-foreground">
                    Clear filter
                  </button>
                )}
              </div>
            </Card>

            {/* Filters */}
            <Card className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={q}
                    onChange={(e) => { setQ(e.target.value); setVisible(PAGE_SIZE); }}
                    placeholder="Search county or slug…"
                    className="pl-9"
                  />
                </div>
                <Select value={stateFilter} onValueChange={(v) => { setStateFilter(v); setVisible(PAGE_SIZE); }}>
                  <SelectTrigger className="w-[130px]"><SelectValue placeholder="State" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All states</SelectItem>
                    {states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={priorityFilter} onValueChange={(v) => { setPriorityFilter(v); setVisible(PAGE_SIZE); }}>
                  <SelectTrigger className="w-[130px]"><SelectValue placeholder="Priority" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All priorities</SelectItem>
                    <SelectItem value="P1">P1 — urgent</SelectItem>
                    <SelectItem value="P2">P2 — high</SelectItem>
                    <SelectItem value="P3">P3 — backlog</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant={urlOnly ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => { setUrlOnly((v) => !v); setVisible(PAGE_SIZE); }}
                >
                  Has list URL
                </Button>
                <Button variant="ghost" size="sm" onClick={reset}>Reset</Button>
                <Button variant="outline" size="sm" onClick={copySlugs} disabled={!filtered.length}>
                  <Copy className="w-4 h-4 mr-1.5" /> Copy slugs
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                {filtered.length} counties match
                {summary?.generated_at ? ` · built ${new Date(summary.generated_at).toLocaleString()}` : ''}
              </p>
            </Card>

            {/* Queue */}
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-[11px] uppercase tracking-widest text-muted-foreground">
                    <tr>
                      <th className="text-left px-4 py-3">County</th>
                      <th className="text-left px-4 py-3">Priority</th>
                      <th className="text-left px-4 py-3">Issue</th>
                      <th className="text-right px-4 py-3">Population</th>
                      <th className="text-left px-4 py-3">Last success</th>
                      <th className="text-left px-4 py-3">Source</th>
                      <th className="text-left px-4 py-3">Form</th>
                      <th className="text-left px-4 py-3">Next step</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.slice(0, visible).map((r) => (
                      <tr key={r.slug} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <Link to={`/county/${r.slug}`} className="font-medium hover:text-primary hover:underline">
                            {r.name}
                          </Link>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" /> {r.state} · {r.slug}
                            {r.website && (
                              <a
                                href={r.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ml-1 text-primary hover:underline"
                              >
                                website
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${PRIORITY_STYLE[r.priority]}`}>
                            {r.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${REASON_STYLE[r.reason] || ''}`}>
                            {REASON_LABEL[r.reason] || r.reason}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground">
                          {r.population ? r.population.toLocaleString() : '—'}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {r.age_days === null || r.age_days === undefined ? 'Never' : `${r.age_days}d ago`}
                        </td>
                        <td className="px-4 py-3">
                          {r.source_url ? (
                            <a
                              href={r.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline inline-flex items-center gap-1 text-xs"
                            >
                              <ExternalLink className="w-3 h-3" /> Open
                            </a>
                          ) : (
                            <span className="text-xs text-muted-foreground">Not found</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {r.has_form && r.form_url ? (
                            <a
                              href={r.form_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-success hover:underline inline-flex items-center gap-1"
                            >
                              <FileCheck2 className="w-3 h-3" /> Verified
                            </a>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{r.next_step}</td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-14 text-center text-muted-foreground">
                          No counties match these filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {visible < filtered.length && (
                <div className="p-4 border-t border-border text-center">
                  <Button variant="outline" size="sm" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                    Show {Math.min(PAGE_SIZE, filtered.length - visible)} more
                  </Button>
                </div>
              )}
            </Card>

            {/* Coverage by state */}
            <Card className="p-5">
              <div className="text-sm font-semibold mb-3">Coverage gaps by state</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    <tr>
                      <th className="text-left py-2">State</th>
                      <th className="text-right py-2">Needs scraping</th>
                      <th className="text-right py-2">P1</th>
                      <th className="text-right py-2">No source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(summary?.by_state || []).slice(0, 20).map((s) => (
                      <tr key={s.state} className="hover:bg-muted/20 cursor-pointer" onClick={() => { setStateFilter(s.state); setVisible(PAGE_SIZE); }}>
                        <td className="py-2 font-medium">{s.state}</td>
                        <td className="py-2 text-right">{s.total}</td>
                        <td className="py-2 text-right text-critical">{s.p1}</td>
                        <td className="py-2 text-right text-muted-foreground">{s.no_source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
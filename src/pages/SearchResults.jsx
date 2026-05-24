import React from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { ExternalLink, Bookmark, ArrowLeft, ShieldCheck, FileText } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { STATE_SITES, getStateSite, buildMissingMoneyUrl } from '@/lib/stateUnclaimedSites';

export default function SearchResults() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const query = {
    first_name: params.get('first_name') || '',
    last_name: params.get('last_name') || '',
    business_name: params.get('business_name') || '',
    city: params.get('city') || '',
    state: params.get('state') || '',
    property_id: params.get('property_id') || '',
  };

  const displayName =
    query.business_name || [query.first_name, query.last_name].filter(Boolean).join(' ') || 'Your search';

  const missingMoneyUrl = buildMissingMoneyUrl(query);
  const focusedStateSite = getStateSite(query.state);

  // "Best match" callout = the focused state if selected, otherwise MissingMoney aggregator.
  const bestMatch = focusedStateSite
    ? {
        source: `${focusedStateSite.name} (official)`,
        url: focusedStateSite.url,
        confidence: 'High — official state portal',
      }
    : {
        source: 'MissingMoney (multi-state aggregator)',
        url: missingMoneyUrl,
        confidence: 'Broad — covers most states',
      };

  // Build "results" = curated list of authoritative sources to search.
  // If a state was chosen, that state's portal goes first; otherwise show MissingMoney + 5 most-populated states.
  const results = React.useMemo(() => {
    const out = [];
    if (focusedStateSite) {
      out.push({
        kind: 'state',
        name: displayName,
        state: focusedStateSite.code,
        property_type: 'Unclaimed property',
        source: `${focusedStateSite.name} Treasurer`,
        url: focusedStateSite.url,
      });
    }
    out.push({
      kind: 'aggregator',
      name: displayName,
      state: query.state || 'Multi-state',
      property_type: 'Unclaimed property',
      source: 'MissingMoney',
      url: missingMoneyUrl,
    });
    // Add a few additional state portals so users can easily try other states.
    const extras = STATE_SITES.filter((s) => s.code !== query.state).slice(0, 6);
    extras.forEach((s) => {
      out.push({
        kind: 'state',
        name: displayName,
        state: s.code,
        property_type: 'Unclaimed property',
        source: `${s.name} Treasurer`,
        url: s.url,
      });
    });
    return out;
  }, [focusedStateSite, displayName, query.state, missingMoneyUrl]);

  const handleSaveToWorkspace = (r) => {
    // Pre-fill the existing Workspace ClaimWizard via URL params.
    const params = new URLSearchParams();
    params.set('new', '1');
    if (query.business_name) {
      params.set('owner', query.business_name);
    } else {
      const owner = [query.first_name, query.last_name].filter(Boolean).join(' ');
      if (owner) params.set('owner', owner);
    }
    if (r.state && r.state.length === 2) params.set('state', r.state);
    const notes = [
      `Source: ${r.source}`,
      r.url ? `Official portal: ${r.url}` : null,
      query.city ? `City: ${query.city}` : null,
      query.property_id ? `Property ID: ${query.property_id}` : null,
    ].filter(Boolean).join('\n');
    if (notes) params.set('notes', notes);
    navigate(`/workspace?${params.toString()}`);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Search Results"
        title={`Possible matches for "${displayName}"`}
        description="We deep-link to official sources. Open a portal to verify a match, then save it to your claim workspace to start the claim."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/search')}>
            <ArrowLeft className="w-4 h-4 mr-1.5" /> New search
          </Button>
        }
      />

      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10 space-y-6">
        {/* Best match callout */}
        <Card className="p-5 bg-success-soft border-success-soft">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="text-[10px] tracking-widest uppercase text-success font-semibold">Best place to start</div>
              <div className="font-display text-xl mt-1">{bestMatch.source}</div>
              <div className="text-sm text-muted-foreground mt-1">{bestMatch.confidence}</div>
            </div>
            <a href={bestMatch.url} target="_blank" rel="noopener noreferrer">
              <Button>
                <ExternalLink className="w-4 h-4 mr-1.5" /> Open Official Claim Page
              </Button>
            </a>
          </div>
        </Card>

        {/* Results table */}
        <Card className="overflow-hidden">
          <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-3 bg-muted/30 text-[11px] tracking-widest uppercase text-muted-foreground">
            <div className="col-span-3">Name</div>
            <div className="col-span-2">State</div>
            <div className="col-span-2">Property type</div>
            <div className="col-span-2">Source</div>
            <div className="col-span-3 text-right">Actions</div>
          </div>
          <div className="divide-y divide-border">
            {results.map((r, i) => (
              <div key={i} className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:items-center">
                <div className="md:col-span-3">
                  <div className="font-medium">{r.name}</div>
                  <div className="text-xs text-muted-foreground md:hidden">{r.state} · {r.source}</div>
                </div>
                <div className="hidden md:block md:col-span-2 text-sm">{r.state}</div>
                <div className="hidden md:block md:col-span-2 text-sm text-muted-foreground">{r.property_type}</div>
                <div className="hidden md:block md:col-span-2 text-sm text-muted-foreground">{r.source}</div>
                <div className="md:col-span-3 flex flex-wrap gap-2 md:justify-end">
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline">
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Open
                    </Button>
                  </a>
                  <Button size="sm" onClick={() => handleSaveToWorkspace(r)}>
                    <Bookmark className="w-3.5 h-3.5 mr-1.5" /> Save to Workspace
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 flex items-start gap-3">
          <FileText className="w-5 h-5 text-muted-foreground mt-0.5" />
          <div className="flex-1 text-sm">
            <div className="font-medium">Didn't find your match?</div>
            <div className="text-muted-foreground mt-0.5">
              Try a different state, business name, or alternate spelling. You can also browse the full state directory.
            </div>
          </div>
          <Link to="/states"><Button variant="outline" size="sm">Search Another State</Button></Link>
        </Card>
      </div>
    </div>
  );
}
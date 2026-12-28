import React, { useState, useMemo } from 'react';
import { ExternalLink, Search as SearchIcon } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { STATE_SITES, MISSING_MONEY_URL } from '@/lib/stateUnclaimedSites';
import StateDirectoryCTA from '@/components/states/StateDirectoryCTA';

export default function StateDirectory() {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return STATE_SITES;
    return STATE_SITES.filter((s) =>
      s.name.toLowerCase().includes(needle) || s.code.toLowerCase().includes(needle)
    );
  }, [q]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="State Directory"
        title="Official unclaimed-property portals."
        description="Each state runs its own free unclaimed-property database. Use the links below to jump directly to the official site."
      />

      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10 space-y-6">
        <StateDirectoryCTA />

        <Card className="p-4 flex items-start gap-3 bg-info-soft border-info-soft">
          <div className="flex-1">
            <div className="font-medium">Multi-state search</div>
            <div className="text-sm text-muted-foreground mt-0.5">
              MissingMoney searches most states at once and is endorsed by NAUPA.
            </div>
          </div>
          <a href={MISSING_MONEY_URL} target="_blank" rel="noopener noreferrer">
            <Button><ExternalLink className="w-4 h-4 mr-1.5" /> Open MissingMoney</Button>
          </a>
        </Card>

        <div className="relative">
          <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search states"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search states by name or code (e.g. CA, Texas)…"
            className="pl-9"
          />
        </div>

        <Card className="overflow-hidden">
          <div className="divide-y divide-border">
            {filtered.map((s) => (
              <a
                key={s.code}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center font-display text-sm font-medium flex-shrink-0">
                    {s.code}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{s.url}</div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
              </a>
            ))}
            {filtered.length === 0 && (
              <div className="p-6 text-center text-muted-foreground text-sm">No states match "{q}"</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
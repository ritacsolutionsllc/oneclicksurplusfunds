import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Search, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function LinkToClaimDialog({ open, onOpenChange, enrichment, onLinked }) {
  const [search, setSearch] = useState('');
  const [linking, setLinking] = useState(null);

  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['claims-for-link', open],
    queryFn: () => base44.entities.Claim.list('-updated_date', 100),
    enabled: open,
  });

  const filtered = claims.filter(c => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (c.owner_name || '').toLowerCase().includes(s) || (c.county_name || '').toLowerCase().includes(s) || (c.property_addr || '').toLowerCase().includes(s);
  });

  const handleLink = async (claim) => {
    setLinking(claim.id);
    try {
      await base44.entities.OsintEnrichment.update(enrichment.id, { linked_claim_id: claim.id });
      onLinked?.(claim);
    } finally {
      setLinking(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Link enrichment to a claim</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search claims by owner, county, address…" className="pl-9" />
          </div>
          <div className="max-h-80 overflow-y-auto border border-border rounded-md divide-y divide-border">
            {isLoading && <div className="p-6 text-center text-sm text-muted-foreground"><Loader2 className="w-4 h-4 inline animate-spin mr-1" /> Loading claims…</div>}
            {!isLoading && filtered.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">No claims found.</div>}
            {filtered.map((c) => (
              <div key={c.id} className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{c.owner_name}</div>
                  <div className="text-xs text-muted-foreground truncate">{c.county_name}{c.state ? `, ${c.state}` : ''} · {c.property_addr || '—'}</div>
                </div>
                <Button size="sm" onClick={() => handleLink(c)} disabled={linking === c.id}>
                  {linking === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Link'}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
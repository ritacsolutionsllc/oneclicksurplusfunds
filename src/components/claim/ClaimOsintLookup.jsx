import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Microscope, Loader2, Lock, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import OsintResultCard from '@/components/research/OsintResultCard';

export default function ClaimOsintLookup({ claim, userIsPro }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [quota, setQuota] = useState(null);
  const [fromCache, setFromCache] = useState(false);

  const searchMutation = useMutation({
    mutationFn: async () => {
      const [first, ...rest] = (claim.owner_name || '').trim().split(/\s+/);
      const payload = {
        search_type: 'person',
        input: {
          first_name: first,
          last_name: rest.join(' '),
          state: claim.state,
          city: claim.property_addr ? undefined : undefined,
        },
        linked_claim_id: claim.id,
      };
      const res = await base44.functions.invoke('osintSearch', payload);
      return res.data;
    },
    onSuccess: (data) => {
      setResults(data.results || []);
      setQuota(data.quota);
      setFromCache(!!data.from_cache);
      qc.invalidateQueries({ queryKey: ['osint-searches-today'] });
      if ((data.results || []).length === 0) toast.info('No matches found. Try Research Lab for a broader search.');
      else if (data.from_cache) toast.success('Loaded from cache (free)');
      else toast.success(`${data.results.length} match${data.results.length === 1 ? '' : 'es'} found`);
    },
    onError: (err) => {
      const apiErr = err?.response?.data;
      if (apiErr?.error === 'quota_exceeded') {
        toast.error(apiErr.message, {
          action: !userIsPro ? { label: 'Upgrade', onClick: () => navigate('/upgrade') } : undefined,
        });
      } else {
        toast.error(apiErr?.message || apiErr?.error || 'Search failed');
      }
    },
  });

  const attachMutation = useMutation({
    mutationFn: async (result) => {
      const current = result.addresses.find((a) => a.type === 'current') || result.addresses[0] || {};
      const claimant = await base44.entities.Claimant.create({
        full_name: result.name,
        phone: result.phones[0]?.value,
        alt_phone: result.phones[1]?.value,
        email: result.emails[0]?.value,
        address: current.line1,
        city: current.city,
        state: current.state,
        zip: current.postalCode,
        skip_traced: true,
        verified: result.confidence === 'high',
        skip_trace_source: 'Enformion',
        notes: result.relatives.length ? `Known relatives: ${result.relatives.join(', ')}` : undefined,
      });
      await base44.entities.Claim.update(claim.id, { claimant_id: claimant.id });
      return claimant;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim', claim.id] });
      toast.success('Attached as claimant');
    },
    onError: (err) => toast.error(err.message || 'Could not attach'),
  });

  const handleAttach = (result) => {
    if (!userIsPro) {
      toast('Attach is a Pro feature', {
        action: { label: 'Upgrade', onClick: () => navigate('/upgrade') },
      });
      return;
    }
    attachMutation.mutate(result);
  };

  const ownerMissing = !claim.owner_name?.trim();

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Microscope className="w-4 h-4 text-accent" />
            <h3 className="font-display text-xl">Find owner contact info</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Run an Enformion lookup using <span className="font-medium text-foreground">{claim.owner_name || '(no owner name)'}</span>
            {claim.state && <> in <span className="font-medium text-foreground">{claim.state}</span></>}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/research?claimId=${claim.id}`} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            Open in lab <ExternalLink className="w-3 h-3" />
          </Link>
          <Button onClick={() => searchMutation.mutate()} disabled={searchMutation.isPending || ownerMissing}>
            {searchMutation.isPending ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Microscope className="w-4 h-4 mr-1.5" />}
            {searchMutation.isPending ? 'Searching…' : 'Run lookup'}
          </Button>
        </div>
      </div>

      {ownerMissing && (
        <div className="text-xs text-muted-foreground mt-3">Add an owner name to enable owner search.</div>
      )}

      {quota && (
        <div className="text-xs text-muted-foreground mt-3">
          {quota.used} of {quota.limit} searches used today
          {!userIsPro && <> · <Link to="/upgrade" className="underline">upgrade for more</Link></>}
        </div>
      )}

      {results && results.length > 0 && (
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
            <span>{results.length} {results.length === 1 ? 'match' : 'matches'}</span>
            {fromCache && (
              <span className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground normal-case tracking-normal">
                cached
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {results.slice(0, 4).map((r, i) => (
              <OsintResultCard
                key={r.provider_id || i}
                result={r}
                canAttach={userIsPro}
                onAttach={handleAttach}
                linkedClaimId={claim.id}
              />
            ))}
          </div>
          {!userIsPro && (
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> Attaching results requires Pro.
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess } from '@/lib/plan';
import { toast } from 'sonner';

import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Microscope, Info, Paperclip, Lock } from 'lucide-react';

import OsintPersonForm from '@/components/osint/OsintPersonForm';
import OsintResultCard from '@/components/research/OsintResultCard';
import OsintRightRail from '@/components/osint/OsintRightRail';
import OsintAttachDialog from '@/components/osint/OsintAttachDialog';
import OsintWhyAndChecklist from '@/components/osint/OsintWhyAndChecklist';
import {
  attachResultToLead, attachResultToClaim, saveResultAsClaimant, selectionSummary,
} from '@/lib/osintAttach';

function todayUTC() { return new Date().toISOString().slice(0, 10); }

const EMPTY = { first_name: '', last_name: '', city: '', state: '' };

/**
 * OSINT Lab — person search only (V1).
 * Slice 6A: search + cache + quota + right rail.
 * Slice 6B: per-field attach to lead/claim/claimant + Activity logging + completeness.
 */
export default function OsintLab() {
  const { data: user } = useCurrentUser();
  const userIsPro = hasProAccess(user?.plan);
  const qc = useQueryClient();

  const [form, setForm] = useState(EMPTY);
  const [results, setResults] = useState([]);
  const [fromCache, setFromCache] = useState(null);
  const [cachedAt, setCachedAt] = useState(null);
  const [quotaInfo, setQuotaInfo] = useState(null);

  // Attach dialog state
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachResult, setAttachResult] = useState(null);
  const [hasAttached, setHasAttached] = useState(false);

  const { data: todaySearches = [] } = useQuery({
    queryKey: ['osint-searches-today', user?.email],
    queryFn: () => base44.entities.OsintSearch.filter({ user_email: user.email, search_date: todayUTC() }),
    enabled: !!user?.email,
  });

  const searchMutation = useMutation({
    mutationFn: async () => {
      const res = await base44.functions.invoke('osintSearch', {
        search_type: 'person',
        input: form,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setResults(data.results || []);
      setQuotaInfo(data.quota);
      setFromCache(!!data.from_cache);
      setCachedAt(data.cached_at || null);
      qc.invalidateQueries({ queryKey: ['osint-searches-today'] });
      if ((data.results || []).length === 0) {
        toast.info('No results found. Try adding city or state.');
      } else if (data.from_cache) {
        toast.success('Loaded from cache (free)');
      }
    },
    onError: (err) => {
      const apiErr = err?.response?.data;
      if (apiErr?.error === 'quota_exceeded') {
        toast.error(apiErr.message);
      } else {
        toast.error(apiErr?.message || apiErr?.error || err.message || 'Search failed');
      }
    },
  });

  const attachMutation = useMutation({
    mutationFn: async ({ targetType, targetId, selection }) => {
      if (targetType === 'lead') {
        const lead = await base44.entities.SurplusLead.get(targetId);
        return attachResultToLead({ lead, result: attachResult, selection, user });
      }
      if (targetType === 'claim') {
        const claim = await base44.entities.Claim.get(targetId);
        const out = await attachResultToClaim({ claim, result: attachResult, selection, user });
        qc.invalidateQueries({ queryKey: ['claim_activities', claim.id] });
        return out;
      }
      // claimant
      return saveResultAsClaimant({ result: attachResult, selection });
    },
    onSuccess: (_data, vars) => {
      const where = vars.targetType === 'claimant' ? 'new claimant' : vars.targetType;
      toast.success(`Saved ${selectionSummary(vars.selection)} → ${where}`);
      setAttachOpen(false);
      setAttachResult(null);
      setHasAttached(true);
    },
    onError: (err) => toast.error(err?.response?.data?.message || err.message || 'Could not attach'),
  });

  const openAttach = (result) => {
    if (!userIsPro) {
      toast.error('Attach is a Pro feature');
      return;
    }
    setAttachResult(result);
    setAttachOpen(true);
  };

  // Cache hits are logged too, but only provider lookups count against the quota.
  const used = quotaInfo?.used ?? todaySearches.filter((s) => s.from_cache !== true).length;
  const limit = quotaInfo?.limit ?? (userIsPro ? 50 : user?.plan?.startsWith('starter_') ? 10 : 2);

  return (
    <>
      <PageHeader
        eyebrow="OSINT Lab"
        title="Find the right person, faster."
        description="Person search across public-record sources. Attach verified contact details to your leads and claims in one click."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6 animate-fade-in">
        {/* School layer — why this matters + mini checklist + lesson links */}
        <OsintWhyAndChecklist hasResults={results.length > 0} hasAttached={hasAttached} />

        <Card className="p-4 bg-secondary/40 border-secondary">
          <div className="flex items-start gap-3 text-sm">
            <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div className="text-muted-foreground">
              Public-record research only. Use for legitimate claim work — never to harass or pressure. You're responsible for following all applicable laws and the provider's terms.
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left: form + results */}
          <div className="lg:col-span-3 space-y-6">
            <OsintPersonForm
              value={form}
              onChange={setForm}
              onSubmit={() => searchMutation.mutate()}
              onClear={() => { setForm(EMPTY); setResults([]); setFromCache(null); setCachedAt(null); }}
              isLoading={searchMutation.isPending}
            />

            {searchMutation.isPending && (
              <Card className="p-10 text-center text-muted-foreground text-sm">Searching public records…</Card>
            )}

            {!searchMutation.isPending && results.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl">{results.length} {results.length === 1 ? 'match' : 'matches'}</h2>
                  {fromCache && (
                    <span className="text-[10px] tracking-widest uppercase px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                      From cache
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.map((r, i) => (
                    <div key={r.provider_id || i} className="flex flex-col">
                      <OsintResultCard
                        result={r}
                        canAttach={false /* using a smarter dialog below */}
                        onAttach={() => {}}
                      />
                      <div className="-mt-2 px-1 pb-1 flex justify-end">
                        <Button
                          size="sm"
                          variant={userIsPro ? 'default' : 'outline'}
                          onClick={() => openAttach(r)}
                          className="gap-2"
                          disabled={!userIsPro}
                        >
                          {userIsPro ? <Paperclip className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          {userIsPro ? 'Attach fields…' : 'Pro to attach'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!searchMutation.isPending && results.length === 0 && !searchMutation.isError && (
              <Card className="p-10 text-center">
                <Microscope className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-display text-xl">Start a person search</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  Enter first + last name plus state. Cached results return instantly and don't count against your daily quota.
                </p>
              </Card>
            )}
          </div>

          {/* Right rail */}
          <OsintRightRail
            used={used}
            limit={limit}
            plan={user?.plan || 'free'}
            fromCache={fromCache}
            cachedAt={cachedAt}
            userIsPro={userIsPro}
          />
        </div>
      </div>

      {/* Per-field attach dialog */}
      <OsintAttachDialog
        open={attachOpen}
        onOpenChange={setAttachOpen}
        result={attachResult}
        isSaving={attachMutation.isPending}
        onSubmit={(payload) => attachMutation.mutate(payload)}
      />
    </>
  );
}
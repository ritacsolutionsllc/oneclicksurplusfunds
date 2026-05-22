import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro } from '@/lib/plan';
import { toast } from 'sonner';

import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Microscope, Info } from 'lucide-react';

import OsintPersonForm from '@/components/osint/OsintPersonForm';
import OsintResultCard from '@/components/research/OsintResultCard';
import OsintRightRail from '@/components/osint/OsintRightRail';
import OsintAttachMenu from '@/components/osint/OsintAttachMenu';
import {
  attachResultToLead, attachResultToClaim, saveResultAsClaimant,
} from '@/lib/osintAttach';

function todayUTC() { return new Date().toISOString().slice(0, 10); }

const EMPTY = { first_name: '', last_name: '', city: '', state: '' };

/**
 * OSINT Lab V1 — person-only. Reuses the existing `osintSearch` backend function
 * (which already does cache + quota + Enformion). This page adds:
 *   - focused single-purpose UI
 *   - attach-to-lead / attach-to-claim / save-as-claimant
 *   - Activity logging on attach (via lib/osintAttach.js)
 *   - right rail with quota + cache status + tips
 */
export default function OsintLab() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);
  const qc = useQueryClient();

  const [form, setForm] = useState(EMPTY);
  const [results, setResults] = useState([]);
  const [fromCache, setFromCache] = useState(null);
  const [cachedAt, setCachedAt] = useState(null);
  const [quotaInfo, setQuotaInfo] = useState(null);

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

  // --- attach handlers -------------------------------------------------------
  const handleAttachLead = async (result, lead) => {
    if (!userIsPro) return toast.error('Attach is a Pro feature');
    try {
      await attachResultToLead({ lead, result, user });
      toast.success(`Attached to lead: ${lead.owner_name || lead.id}`);
    } catch (e) {
      toast.error(e.message || 'Could not attach to lead');
    }
  };

  const handleAttachClaim = async (result, claim) => {
    if (!userIsPro) return toast.error('Attach is a Pro feature');
    try {
      await attachResultToClaim({ claim, result, user });
      qc.invalidateQueries({ queryKey: ['claim_activities', claim.id] });
      toast.success(`Attached to claim · logged to Timeline`);
    } catch (e) {
      toast.error(e.message || 'Could not attach to claim');
    }
  };

  const handleSaveClaimant = async (result) => {
    if (!userIsPro) return toast.error('Saving claimants is a Pro feature');
    try {
      await saveResultAsClaimant({ result });
      toast.success('Saved as claimant');
    } catch (e) {
      toast.error(e.message || 'Could not save claimant');
    }
  };

  const used = quotaInfo?.used ?? todaySearches.length;
  const limit = quotaInfo?.limit ?? (userIsPro ? 50 : user?.plan?.startsWith('starter_') ? 10 : 2);

  return (
    <>
      <PageHeader
        eyebrow="OSINT Lab"
        title="Find the right person, faster."
        description="Person search across public-record sources. Attach verified contact details to your leads and claims in one click."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6 animate-fade-in">
        <Card className="p-4 bg-secondary/40 border-secondary">
          <div className="flex items-start gap-3 text-sm">
            <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div className="text-muted-foreground">
              Public-record research only. Use for legitimate claim work — never to harass or pressure. You're responsible for following all applicable laws and the provider's terms.
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left + Center: form + results */}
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
                    <div key={r.provider_id || i} className="relative">
                      <OsintResultCard
                        result={r}
                        canAttach={false /* hide built-in attach; we provide a smarter menu below */}
                        onAttach={() => {}}
                      />
                      <div className="px-5 -mt-3 pb-4 flex justify-end">
                        <OsintAttachMenu
                          disabled={!userIsPro}
                          onAttachLead={(lead) => handleAttachLead(r, lead)}
                          onAttachClaim={(claim) => handleAttachClaim(r, claim)}
                          onAttachClaimant={() => handleSaveClaimant(r)}
                        />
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
    </>
  );
}
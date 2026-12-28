import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess } from '@/lib/plan';
import { toast } from 'sonner';

import PageHeader from '@/components/common/PageHeader';
import OsintSearchForm from '@/components/research/OsintSearchForm';
import OsintResultCard from '@/components/research/OsintResultCard';
import QuotaIndicator from '@/components/research/QuotaIndicator';
import { Card } from '@/components/ui/card';
import { Microscope, AlertTriangle, Sparkles, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

export default function ResearchLab() {
  const { data: user } = useCurrentUser();
  const userIsPro = hasProAccess(user?.plan);
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [results, setResults] = useState([]);
  const [lastSearch, setLastSearch] = useState(null);
  const [quotaInfo, setQuotaInfo] = useState(null);
  const [fromCache, setFromCache] = useState(false);

  // Optional prefill from query string (e.g., ?leadId=… or ?claimId=…)
  const params = new URLSearchParams(location.search);
  const leadId = params.get('leadId');
  const claimId = params.get('claimId');
  const [defaultLink, setDefaultLink] = useState(null);

  // Today's usage for the quota indicator
  const { data: todaySearches = [] } = useQuery({
    queryKey: ['osint-searches-today', user?.email],
    queryFn: () => base44.entities.OsintSearch.filter({ user_email: user.email, search_date: todayUTC() }),
    enabled: !!user?.email,
  });

  useEffect(() => {
    async function loadPrefill() {
      if (leadId) {
        const lead = await base44.entities.SurplusLead.get(leadId).catch(() => null);
        if (lead) {
          const [first, ...rest] = (lead.owner_name || '').split(' ');
          setDefaultLink({
            linkType: 'lead',
            linkId: leadId,
            prefill: { first_name: first, last_name: rest.join(' '), address: lead.property_addr },
          });
        }
      } else if (claimId) {
        const claim = await base44.entities.Claim.get(claimId).catch(() => null);
        if (claim) {
          const [first, ...rest] = (claim.owner_name || '').split(' ');
          setDefaultLink({
            linkType: 'claim',
            linkId: claimId,
            prefill: { first_name: first, last_name: rest.join(' '), address: claim.property_addr, state: claim.state },
          });
        }
      }
    }
    loadPrefill();
  }, [leadId, claimId]);

  const searchMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await base44.functions.invoke('osintSearch', payload);
      return res.data;
    },
    onSuccess: (data, variables) => {
      setResults(data.results || []);
      setQuotaInfo(data.quota);
      setFromCache(!!data.from_cache);
      setLastSearch(variables);
      qc.invalidateQueries({ queryKey: ['osint-searches-today'] });
      if ((data.results || []).length === 0) {
        toast.info('No results found. Try a broader search.');
      } else if (data.from_cache) {
        toast.success('Loaded from cache (free)');
      }
    },
    onError: (err) => {
      const apiErr = err?.response?.data;
      if (apiErr?.error === 'quota_exceeded') {
        toast.error(apiErr.message, {
          action: !userIsPro ? { label: 'Upgrade', onClick: () => navigate('/upgrade') } : undefined,
        });
      } else {
        toast.error(apiErr?.message || apiErr?.error || err.message || 'Search failed');
      }
    },
  });

  const attachMutation = useMutation({
    mutationFn: async ({ result, link }) => {
      const current = result.addresses.find((a) => a.type === 'current') || result.addresses[0] || {};
      const payload = {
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
        lead_id: link?.lead_id,
        notes: result.relatives.length ? `Known relatives: ${result.relatives.join(', ')}` : undefined,
      };
      const claimant = await base44.entities.Claimant.create(payload);
      if (link?.claim_id) {
        await base44.entities.Claim.update(link.claim_id, { claimant_id: claimant.id });
      }
      return claimant;
    },
    onSuccess: () => toast.success('Saved as claimant'),
    onError: (err) => toast.error(err.message || 'Could not save claimant'),
  });

  const handleAttach = (result) => {
    if (!userIsPro) {
      toast('Attach is a Pro feature', {
        description: 'Upgrade to save OSINT results directly to claimants.',
        action: { label: 'Upgrade', onClick: () => navigate('/upgrade') },
      });
      return;
    }
    attachMutation.mutate({
      result,
      link: { lead_id: lastSearch?.linked_lead_id, claim_id: lastSearch?.linked_claim_id },
    });
  };

  // Cache hits are logged too, but only provider lookups count against the quota.
  const used = quotaInfo?.used ?? todaySearches.filter((s) => s.from_cache !== true).length;
  const limit = quotaInfo?.limit ?? (userIsPro ? 50 : user?.plan?.startsWith('starter_') ? 10 : 2);

  return (
    <>
      <PageHeader
        eyebrow="Research Lab"
        title="OSINT for surplus claims"
        description="Verify owners, find current addresses, and connect contact info to your leads and claims — straight from public-record sources."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8 animate-fade-in">
        {/* Disclaimer */}
        <Card className="p-4 bg-secondary/40 border-secondary">
          <div className="flex items-start gap-3 text-sm">
            <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div className="text-muted-foreground">
              Public-record research only. Use for legitimate claim work — never to harass, stalk, or pressure. You're responsible for following all applicable laws and the provider's terms of service.
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left: Search form */}
          <div className="lg:col-span-3 space-y-6">
            <OsintSearchForm
              onSearch={(payload) => searchMutation.mutate(payload)}
              isLoading={searchMutation.isPending}
              defaultLink={defaultLink}
            />

            {/* Results */}
            {searchMutation.isPending && (
              <Card className="p-10 text-center text-muted-foreground text-sm">Searching public records…</Card>
            )}

            {!searchMutation.isPending && results.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl">{results.length} {results.length === 1 ? 'result' : 'results'}</h2>
                  {fromCache && (
                    <span className="text-[10px] tracking-widest uppercase px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                      Cached
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.map((r, i) => (
                    <OsintResultCard
                      key={r.provider_id || i}
                      result={r}
                      canAttach={userIsPro}
                      onAttach={handleAttach}
                      linkedClaimId={lastSearch?.linked_claim_id}
                      linkedLeadId={lastSearch?.linked_lead_id}
                    />
                  ))}
                </div>
              </div>
            )}

            {!searchMutation.isPending && results.length === 0 && !searchMutation.isError && (
              <Card className="p-10 text-center">
                <Microscope className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-display text-xl">Start a search</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  Enter a name, address, phone, or email. Optionally link the search to a specific lead or claim to save findings in one click.
                </p>
              </Card>
            )}
          </div>

          {/* Right: Quota + upgrade nudge */}
          <div className="space-y-4">
            <QuotaIndicator used={used} limit={limit} plan={user?.plan || 'free'} />

            {!userIsPro && (
              <Card className="p-5 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-0">
                <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary-foreground/80">
                  <Sparkles className="w-3.5 h-3.5" /> Unlock the lab
                </div>
                <div className="font-display text-xl mt-2 leading-tight">Attach results, run 50+/day</div>
                <p className="text-sm text-primary-foreground/80 mt-2">
                  Pro lets you save OSINT findings as claimants and dramatically raises your daily search quota.
                </p>
                <Link to="/upgrade">
                  <Button size="sm" variant="outline" className="mt-3 bg-accent text-accent-foreground border-accent hover:bg-accent/90">
                    See plans
                  </Button>
                </Link>
              </Card>
            )}

            <Card className="p-4 text-xs text-muted-foreground space-y-2">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <AlertTriangle className="w-3.5 h-3.5" /> Tips
              </div>
              <p>• Start with name + state, then narrow by city.</p>
              <p>• Reverse-address search is best when you only know where the property is.</p>
              <p>• Confidence is highest when multiple data points align.</p>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
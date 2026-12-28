import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import EnrichmentSearchForm from '@/components/enrichment/EnrichmentSearchForm';
import EnrichmentResultCard from '@/components/enrichment/EnrichmentResultCard';
import LinkToClaimDialog from '@/components/enrichment/LinkToClaimDialog';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Inbox, Clock, ShieldQuestion, Sparkles } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess } from '@/lib/plan';

export default function Enrichment() {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const userIsPro = hasProAccess(user?.plan);
  const [result, setResult] = useState(null);
  const [linkOpen, setLinkOpen] = useState(false);

  const { data: queueCount = 0 } = useQuery({
    queryKey: ['enrichment-queue-count'],
    queryFn: async () => {
      const items = await base44.entities.OsintEnrichment.filter({ review_status: 'needs_review' });
      return items.length;
    },
    // Both enrichment mutations invalidate this key, so the badge stays truthful.
    staleTime: 60_000,
  });

  const enrichMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await base44.functions.invoke('osintEnrich', payload);
      if (res?.data?.error) throw new Error(res.data.message || res.data.error);
      return res.data;
    },
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ['enrichment-queue-count'] });
      queryClient.invalidateQueries({ queryKey: ['enrichment-history'] });
    },
    onError: (e) => {
      toast.error(e.message || 'Enrichment failed.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.OsintEnrichment.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichment-queue-count'] });
      queryClient.invalidateQueries({ queryKey: ['enrichment-history'] });
    },
  });

  const handleApprove = async (e) => {
    await updateMutation.mutateAsync({ id: e.enrichment_id || e.id, data: { review_status: 'approved', reviewed_at: new Date().toISOString(), reviewed_by: user?.email } });
    toast.success('Match approved.');
    setResult({ ...result, review_status: 'approved' });
  };
  const handleReject = async (e) => {
    await updateMutation.mutateAsync({ id: e.enrichment_id || e.id, data: { review_status: 'rejected', reviewed_at: new Date().toISOString(), reviewed_by: user?.email } });
    toast.success('Match rejected.');
    setResult({ ...result, review_status: 'rejected' });
  };

  const enrichmentForCard = result && {
    id: result.enrichment_id,
    matched_person: result.matched_person,
    matched_address: result.matched_address,
    possible_phone: result.possible_phone,
    possible_email: result.possible_email,
    source_list: result.source_list,
    confidence_score: result.confidence_score,
    match_reasoning: result.match_reasoning,
    suggested_next_action: result.suggested_next_action,
    review_status: result.review_status,
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="OSINT · Enrichment"
        title="Enrich a claim with public records."
        description="Run a parallel search across paid people-records and the open web. Every result includes confidence, source attribution, and a review trail — so you can act with evidence, not guesses."
        actions={
          <div className="flex gap-2">
            <Link to="/enrichment/queue">
              <Button variant="outline" size="sm">
                <Inbox className="w-4 h-4 mr-1.5" /> Review queue
                {queueCount > 0 && <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-warning-soft text-warning text-[10px] font-semibold">{queueCount}</span>}
              </Button>
            </Link>
            <Link to="/enrichment/history">
              <Button variant="outline" size="sm">
                <Clock className="w-4 h-4 mr-1.5" /> History
              </Button>
            </Link>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        {!userIsPro && (
          <Card className="p-5 border-accent/30 bg-accent/5 flex items-start gap-4 flex-wrap">
            <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="font-display text-lg">Free & Starter members get 2–10 enrichments/day</div>
              <p className="text-sm text-muted-foreground mt-0.5">Pro unlocks 50 daily enrichments plus the AI review queue and full audit trail.</p>
            </div>
            <Link to="/upgrade"><Button size="sm">Upgrade</Button></Link>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <EnrichmentSearchForm
              onSubmit={(payload) => enrichMutation.mutate(payload)}
              loading={enrichMutation.isPending}
            />

            {enrichmentForCard && (
              <EnrichmentResultCard
                enrichment={enrichmentForCard}
                onApprove={handleApprove}
                onReject={handleReject}
                onAttach={() => setLinkOpen(true)}
                busy={updateMutation.isPending}
              />
            )}

            {!result && !enrichMutation.isPending && (
              <Card className="p-8 text-center">
                <ShieldQuestion className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                <h3 className="font-display text-xl mt-4">No enrichment yet</h3>
                <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto">
                  Run an enrichment to see structured results with confidence scoring and source provenance.
                </p>
              </Card>
            )}
          </div>

          <div className="space-y-4">
            <Card className="p-5">
              <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">How it works</div>
              <ol className="mt-3 space-y-2.5 text-sm">
                <li className="flex gap-2"><span className="text-accent font-semibold">1.</span> We query a paid people-records aggregator AND open-web sources in parallel.</li>
                <li className="flex gap-2"><span className="text-accent font-semibold">2.</span> Signals are merged and scored 0–100 for confidence.</li>
                <li className="flex gap-2"><span className="text-accent font-semibold">3.</span> High-confidence matches are flagged for quick approval. Uncertain matches go to the review queue.</li>
                <li className="flex gap-2"><span className="text-accent font-semibold">4.</span> Every source is logged — full audit trail per enrichment.</li>
              </ol>
            </Card>
            <Card className="p-5 bg-secondary/40">
              <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Lawful use</div>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                This module surfaces lawful, publicly available information for legitimate surplus-funds claim research only. Do not use it for harassment, stalking, credit/employment decisions, or any FCRA-regulated purpose.
              </p>
            </Card>
            {result?.quota && (
              <Card className="p-5">
                <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Today's usage</div>
                <div className="font-display text-3xl mt-2">{result.quota.used}<span className="text-base text-muted-foreground"> / {result.quota.limit}</span></div>
                <div className="text-xs text-muted-foreground mt-1">{result.quota.plan} plan</div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {enrichmentForCard && (
        <LinkToClaimDialog
          open={linkOpen}
          onOpenChange={setLinkOpen}
          enrichment={enrichmentForCard}
          onLinked={(claim) => {
            setLinkOpen(false);
            toast.success(`Linked to ${claim.owner_name}'s claim.`);
            setResult({ ...result, linked_claim_id: claim.id });
          }}
        />
      )}
    </div>
  );
}
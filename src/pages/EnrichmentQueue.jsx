import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import EnrichmentResultCard from '@/components/enrichment/EnrichmentResultCard';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Inbox, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

export default function EnrichmentQueue() {
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['enrichment-queue'],
    queryFn: () => base44.entities.OsintEnrichment.filter({ review_status: 'needs_review' }, '-created_date', 100),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.OsintEnrichment.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichment-queue'] });
      queryClient.invalidateQueries({ queryKey: ['enrichment-queue-count'] });
    },
  });

  const approve = async (e) => {
    await updateMutation.mutateAsync({ id: e.id, data: { review_status: 'approved', reviewed_at: new Date().toISOString(), reviewed_by: user?.email } });
    toast.success('Approved.');
  };
  const reject = async (e) => {
    await updateMutation.mutateAsync({ id: e.id, data: { review_status: 'rejected', reviewed_at: new Date().toISOString(), reviewed_by: user?.email } });
    toast.success('Rejected.');
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="OSINT · Manual review"
        title="Review queue"
        description="Enrichment matches that scored as 'needs review'. Approve to mark verified, or reject to dismiss."
      />
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-4">
        <Link to="/enrichment" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to enrichment
        </Link>

        {isLoading && <Card className="p-10 text-center text-muted-foreground"><Loader2 className="w-5 h-5 inline animate-spin mr-1.5" /> Loading queue…</Card>}

        {!isLoading && items.length === 0 && (
          <Card className="p-10 text-center">
            <Inbox className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <h3 className="font-display text-xl mt-4">Queue is empty</h3>
            <p className="text-sm text-muted-foreground mt-2">No enrichments are waiting for review.</p>
          </Card>
        )}

        <div className="space-y-4">
          {items.map((e) => (
            <EnrichmentResultCard key={e.id} enrichment={e} onApprove={approve} onReject={reject} busy={updateMutation.isPending} />
          ))}
        </div>
      </div>
    </div>
  );
}
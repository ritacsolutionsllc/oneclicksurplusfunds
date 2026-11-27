import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/common/PageHeader';
import MobileSelect from '@/components/common/MobileSelect';
import { Handshake, Plus, Search } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { US_STATES } from '@/lib/libraryCategories';
import DealShareCard from '@/components/marketplace/DealShareCard';
import PostDealShareDialog from '@/components/marketplace/PostDealShareDialog';
import { toast } from 'sonner';

const STATE_OPTIONS = [{ value: 'all', label: 'All states' }, ...US_STATES.map((s) => ({ value: s, label: s }))];
const STATUS_OPTIONS = [
  { value: 'open', label: 'Open deals' },
  { value: 'all', label: 'All deals' },
];

export default function Marketplace() {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === 'admin';
  const [postOpen, setPostOpen] = useState(false);
  const [q, setQ] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('open');

  const { data: shares = [], isLoading } = useQuery({
    queryKey: ['deal_shares'],
    queryFn: () => base44.entities.DealShare.list('-created_date', 200),
    // Every post/interest/close/delete invalidates this key, so the board stays current.
    staleTime: 60_000,
  });

  const interestMutation = useMutation({
    mutationFn: async (share) => {
      const interested = Array.from(new Set([...(share.interested_emails || []), user.email]));
      return base44.entities.DealShare.update(share.id, { interested_emails: interested });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deal_shares'] });
      toast.success('Interest sent — the poster will be notified by email');
    },
    onError: () => toast.error('Could not send interest'),
  });

  const closeMutation = useMutation({
    mutationFn: (share) => base44.entities.DealShare.update(share.id, { status: 'closed' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deal_shares'] });
      toast.success('Marked as closed');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (share) => base44.entities.DealShare.delete(share.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deal_shares'] });
      toast.success('Deal removed');
    },
  });

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    return shares.filter((s) => {
      if (statusFilter === 'open' && s.status !== 'open') return false;
      if (stateFilter !== 'all' && s.state !== stateFilter) return false;
      if (qLower) {
        const hay = [s.title, s.description, s.county_name, s.state].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [shares, q, stateFilter, statusFilter]);

  const handleExpressInterest = (share) => interestMutation.mutate(share);
  const handleClose = (share) => closeMutation.mutate(share);
  const handleDelete = (share) => {
    if (!confirm(`Remove "${share.title}"?`)) return;
    deleteMutation.mutate(share);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Deal Marketplace"
        title="JV board & deal-splitting"
        description="Post claims that need a partner, or browse open deals where members are offering fee splits."
        actions={
          <Button onClick={() => setPostOpen(true)} disabled={!user}>
            <Plus className="w-4 h-4 mr-1.5" /> Post a deal
          </Button>
        }
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8">
        <Card className="p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search deal title, county…" className="pl-9" />
            </div>
            <MobileSelect value={stateFilter} onValueChange={setStateFilter} label="State" options={STATE_OPTIONS} />
            <MobileSelect value={statusFilter} onValueChange={setStatusFilter} label="Status" options={STATUS_OPTIONS} />
          </div>
          <div className="text-xs text-muted-foreground mt-3">
            {filtered.length} of {shares.length} deal{shares.length === 1 ? '' : 's'}
          </div>
        </Card>

        {isLoading ? (
          <div className="text-center py-16 text-muted-foreground">Loading marketplace…</div>
        ) : filtered.length === 0 ? (
          <Card className="p-16 text-center">
            <Handshake className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="font-display text-2xl mt-4">
              {shares.length === 0 ? 'Be the first to post' : 'No deals match those filters'}
            </h3>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              Need a notary, attorney, or boots on the ground for a claim? Post the opportunity and split the fee with another operator.
            </p>
            <Button className="mt-6" onClick={() => setPostOpen(true)} disabled={!user}>
              <Plus className="w-4 h-4 mr-1.5" /> Post a deal
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((share) => (
              <DealShareCard
                key={share.id}
                share={share}
                currentEmail={user?.email}
                isAdmin={isAdmin}
                onExpressInterest={handleExpressInterest}
                onMarkClosed={handleClose}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <PostDealShareDialog
        open={postOpen}
        onOpenChange={setPostOpen}
        user={user}
        onPosted={() => qc.invalidateQueries({ queryKey: ['deal_shares'] })}
      />
    </div>
  );
}
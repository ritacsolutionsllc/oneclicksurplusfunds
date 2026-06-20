import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PenLine, CheckCheck, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const PENDING_STAGES = ['sent_for_signature', 'docs_ready', 'packet_generated', 'ready_to_submit'];

export default function BulkSignDocs({ claims }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(new Set());

  // Only show claims that are in a stage where docs could be marked signed
  const eligibleClaims = claims.filter(c => PENDING_STAGES.includes(c.claim_stage) || c.claim_stage === 'sent_for_signature');

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['all_claim_docs_for_bulk_sign'],
    queryFn: () => base44.entities.ClaimDocument.filter({ status: 'pending_signature' }, '-created_date', 500),
    enabled: open,
  });

  // Group docs by claim id for display
  const docsByClaim = React.useMemo(() => {
    const map = {};
    docs.forEach(d => {
      if (!map[d.claim_id]) map[d.claim_id] = [];
      map[d.claim_id].push(d);
    });
    return map;
  }, [docs]);

  // Claims that have at least one pending-signature doc
  const claimsWithDocs = eligibleClaims.filter(c => (docsByClaim[c.id] || []).length > 0);

  const toggleAll = () => {
    if (selected.size === claimsWithDocs.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(claimsWithDocs.map(c => c.id)));
    }
  };

  const toggle = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const signMutation = useMutation({
    mutationFn: async () => {
      const claimIds = [...selected];
      // Collect all doc IDs for selected claims
      const docIds = claimIds.flatMap(cid => (docsByClaim[cid] || []).map(d => d.id));
      // Mark all docs as signed
      await Promise.all(docIds.map(id =>
        base44.entities.ClaimDocument.update(id, { status: 'signed', signed_at: new Date().toISOString() })
      ));
      // Advance claim stage to ready_to_submit
      await Promise.all(claimIds.map(cid =>
        base44.entities.Claim.update(cid, { claim_stage: 'ready_to_submit' })
      ));
      return { claimCount: claimIds.length, docCount: docIds.length };
    },
    onSuccess: ({ claimCount, docCount }) => {
      qc.invalidateQueries({ queryKey: ['all_claim_docs_for_bulk_sign'] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      setSelected(new Set());
      toast.success(`${docCount} document${docCount !== 1 ? 's' : ''} marked signed across ${claimCount} claim${claimCount !== 1 ? 's' : ''}`);
    },
    onError: () => toast.error('Bulk sign failed — please try again'),
  });

  const handleSign = () => {
    if (selected.size === 0) return;
    signMutation.mutate();
  };

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <PenLine className="w-4 h-4 text-primary" />
          <div className="text-left">
            <div className="font-semibold text-sm">Bulk Mark Documents Signed</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Select multiple claims and mark all their pending-signature docs as signed in one action
            </div>
          </div>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border px-5 pb-5 pt-4">
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading pending-signature documents…
            </div>
          ) : claimsWithDocs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No claims have documents pending signature right now.</p>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <button type="button" onClick={toggleAll} className="text-xs text-primary underline-offset-2 hover:underline">
                  {selected.size === claimsWithDocs.length ? 'Deselect all' : 'Select all'}
                </button>
                <Button
                  size="sm"
                  disabled={selected.size === 0 || signMutation.isPending}
                  onClick={handleSign}
                >
                  {signMutation.isPending
                    ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Signing…</>
                    : <><CheckCheck className="w-3.5 h-3.5 mr-1.5" /> Mark {selected.size > 0 ? `${selected.size} ` : ''}Signed</>
                  }
                </Button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {claimsWithDocs.map(c => {
                  const claimDocs = docsByClaim[c.id] || [];
                  return (
                    <label
                      key={c.id}
                      className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-muted/30 cursor-pointer transition-colors"
                    >
                      <Checkbox
                        checked={selected.has(c.id)}
                        onCheckedChange={() => toggle(c.id)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">{c.owner_name || '—'}</div>
                        <div className="text-xs text-muted-foreground">{c.county_name}, {c.state}</div>
                        <div className="text-xs text-warning mt-1">
                          {claimDocs.length} doc{claimDocs.length !== 1 ? 's' : ''} pending signature
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              <p className="text-[11px] text-muted-foreground mt-3">
                Signing will mark all pending-signature documents on selected claims as signed and advance their stage to "Ready to Submit".
              </p>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
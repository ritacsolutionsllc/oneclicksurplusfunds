import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { AlertTriangle, CheckCircle2, Plus, FileWarning, ChevronDown, ChevronUp, X } from 'lucide-react';

const DEFICIENCY_TYPES = [
  { value: 'info_requested',   label: 'County Info Request' },
  { value: 'corrected_form',   label: 'Corrected Form' },
  { value: 'supporting_docs',  label: 'Missing Document' },
  { value: 'identity_issue',   label: 'Identity Issue' },
  { value: 'notary_issue',     label: 'Notarization Required' },
  { value: 'probate_issue',    label: 'Probate Issue' },
  { value: 'lien_issue',       label: 'Lien Issue' },
  { value: 'assignment_issue', label: 'Assignment Issue' },
  { value: 'mailing_issue',    label: 'Mailing Issue' },
  { value: 'other',            label: 'Other' },
];

const TYPE_LABEL = Object.fromEntries(DEFICIENCY_TYPES.map(t => [t.value, t.label]));

const STATUS_STYLES = {
  open:        'bg-critical-soft text-critical border-critical-soft',
  in_progress: 'bg-warning-soft text-warning border-warning-soft',
  resolved:    'bg-success-soft text-success border-success-soft',
  escalated:   'bg-new-soft text-status-new border-new-soft',
};

export default function DeficiencyTracker({ claims }) {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [addingForClaim, setAddingForClaim] = useState(null);
  const [expandedClaims, setExpandedClaims] = useState({});
  const [form, setForm] = useState({ deficiency_type: 'supporting_docs', description: '', county_message: '', cure_deadline: '' });

  const { data: deficiencies = [], isLoading } = useQuery({
    queryKey: ['claim_deficiencies'],
    queryFn: () => base44.entities.ClaimDeficiency.list('-created_date', 500),
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.ClaimDeficiency.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_deficiencies'] });
      setAddingForClaim(null);
      setForm({ deficiency_type: 'supporting_docs', description: '', county_message: '', cure_deadline: '' });
      toast.success('Deficiency logged');
    },
    onError: () => toast.error('Could not log deficiency'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }) => base44.entities.ClaimDeficiency.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_deficiencies'] });
      toast.success('Updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.ClaimDeficiency.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_deficiencies'] });
      toast.success('Removed');
    },
  });

  const byClaimId = useMemo(() => {
    const map = {};
    deficiencies.forEach(d => {
      if (!map[d.claim_id]) map[d.claim_id] = [];
      map[d.claim_id].push(d);
    });
    return map;
  }, [deficiencies]);

  const claimsWithIssues = useMemo(() => claims.filter(c =>
    byClaimId[c.id]?.length > 0 ||
    c.claim_stage === 'county_info_requested' ||
    (c.deficiency_status && c.deficiency_status !== 'none')
  ), [claims, byClaimId]);

  const totalOpen = deficiencies.filter(d => d.status !== 'resolved' && !d.resolved).length;
  const totalResolved = deficiencies.filter(d => d.status === 'resolved' || d.resolved).length;
  const total = deficiencies.length;
  const progressPct = total > 0 ? Math.round((totalResolved / total) * 100) : 0;

  const toggleExpand = (claimId) =>
    setExpandedClaims(prev => ({ ...prev, [claimId]: prev[claimId] === false ? true : false }));

  const handleAdd = (claimId) => {
    if (!form.description.trim()) {
      toast.error('Please describe the deficiency');
      return;
    }
    createMutation.mutate({
      claim_id: claimId,
      deficiency_type: form.deficiency_type,
      description: form.description,
      county_message: form.county_message || undefined,
      cure_deadline: form.cure_deadline || undefined,
      status: 'open',
      resolved: false,
    });
  };

  const handleResolve = (d) => {
    const nowResolved = d.status !== 'resolved';
    updateMutation.mutate({
      id: d.id,
      resolved: nowResolved,
      resolved_date: nowResolved ? new Date().toISOString().slice(0, 10) : null,
      status: nowResolved ? 'resolved' : 'open',
    });
  };

  const activeClaims = claims.filter(c => !['paid', 'closed', 'expired', 'denied'].includes(c.claim_stage || c.status));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Progress summary */}
      <Card className="p-5">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <div>
            <h3 className="font-display text-xl flex items-center gap-2">
              <FileWarning className="w-5 h-5 text-critical" />
              Deficiency Tracker
            </h3>
            <p className="text-sm text-muted-foreground mt-1">Log missing documents, county requests, and issues blocking submission.</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5 text-critical font-medium">
              <AlertTriangle className="w-4 h-4" /> {totalOpen} open
            </span>
            <span className="flex items-center gap-1.5 text-success font-medium">
              <CheckCircle2 className="w-4 h-4" /> {totalResolved} resolved
            </span>
          </div>
        </div>
        {total > 0 && (
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Resolution progress</span>
              <span className="font-medium">{progressPct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${progressPct}%`,
                  background: progressPct === 100
                    ? 'hsl(var(--status-success))'
                    : 'linear-gradient(90deg, hsl(var(--status-warning)), hsl(var(--status-success)))',
                }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>{totalResolved} of {total} items resolved</span>
              {progressPct === 100 && <span className="text-success font-medium">✓ All clear!</span>}
            </div>
          </div>
        )}
      </Card>

      {/* Log new deficiency */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium flex items-center gap-2">
            <Plus className="w-4 h-4" /> Log a deficiency
          </span>
          {addingForClaim && (
            <Button size="sm" variant="ghost" onClick={() => setAddingForClaim(null)}>Cancel</Button>
          )}
        </div>

        {!addingForClaim ? (
          <div className="mt-3">
            <label className="text-xs text-muted-foreground mb-2 block">Choose a claim to log against:</label>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
              {activeClaims.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setAddingForClaim(c.id)}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-border bg-card hover:bg-muted transition-colors truncate max-w-[220px]"
                >
                  {c.owner_name || 'Untitled'} · {c.county_name}, {c.state}
                </button>
              ))}
              {activeClaims.length === 0 && (
                <span className="text-xs text-muted-foreground italic">No active claims.</span>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3 border-t border-border pt-3">
            <div className="text-sm font-medium text-primary">
              {claims.find(c => c.id === addingForClaim)?.owner_name} — {claims.find(c => c.id === addingForClaim)?.county_name}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Deficiency Type</label>
                <select
                  className="mt-1 w-full text-sm rounded-md border border-input bg-background px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ring"
                  value={form.deficiency_type}
                  onChange={e => setForm(f => ({ ...f, deficiency_type: e.target.value }))}
                >
                  {DEFICIENCY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Cure Deadline (optional)</label>
                <Input
                  type="date"
                  className="mt-1"
                  value={form.cure_deadline}
                  onChange={e => setForm(f => ({ ...f, cure_deadline: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Description *</label>
              <Input
                className="mt-1"
                placeholder="e.g. Death certificate missing, W-9 not signed, county requesting notarized ID…"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">County message / letter excerpt (optional)</label>
              <Textarea
                className="mt-1"
                rows={2}
                placeholder="Paste the county's exact message or note what they requested…"
                value={form.county_message}
                onChange={e => setForm(f => ({ ...f, county_message: e.target.value }))}
              />
            </div>
            <Button size="sm" onClick={() => handleAdd(addingForClaim)} disabled={createMutation.isPending}>
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Log Deficiency
            </Button>
          </div>
        )}
      </Card>

      {/* Claim list */}
      {isLoading ? (
        <div className="text-muted-foreground text-sm">Loading…</div>
      ) : claimsWithIssues.length === 0 ? (
        <Card className="p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-success mx-auto mb-3 opacity-70" />
          <div className="font-display text-xl">No deficiencies tracked</div>
          <p className="text-muted-foreground text-sm mt-2 max-w-sm mx-auto">
            Log missing documents or county requests above to track them here.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {claimsWithIssues.map(claim => {
            const items = byClaimId[claim.id] || [];
            const openItems = items.filter(d => d.status !== 'resolved' && !d.resolved);
            const resolvedItems = items.filter(d => d.status === 'resolved' || d.resolved);
            const isExpanded = expandedClaims[claim.id] !== false;
            const claimPct = items.length > 0 ? Math.round((resolvedItems.length / items.length) * 100) : 0;

            return (
              <Card key={claim.id} className="overflow-hidden">
                <button
                  type="button"
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors text-left"
                  onClick={() => toggleExpand(claim.id)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${openItems.length > 0 ? 'bg-[hsl(var(--status-critical))]' : 'bg-[hsl(var(--status-success))]'}`} />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{claim.owner_name || 'Untitled'}</div>
                      <div className="text-xs text-muted-foreground">{claim.county_name}, {claim.state}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-3">
                    {openItems.length > 0 && (
                      <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-critical-soft text-critical border border-critical-soft font-medium hidden sm:block">
                        {openItems.length} open
                      </span>
                    )}
                    {items.length > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden hidden sm:block">
                          <div className="h-full bg-success rounded-full" style={{ width: `${claimPct}%` }} />
                        </div>
                        <span>{claimPct}%</span>
                      </div>
                    )}
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-border divide-y divide-border">
                    {items.length === 0 ? (
                      <div className="px-5 py-4 text-sm text-muted-foreground italic">
                        No deficiencies logged yet.
                      </div>
                    ) : (
                      items.map(d => {
                        const isResolved = d.status === 'resolved' || d.resolved;
                        return (
                          <div key={d.id} className={`px-5 py-3.5 flex items-start gap-3 ${isResolved ? 'opacity-60' : ''}`}>
                            <button
                              type="button"
                              onClick={() => handleResolve(d)}
                              className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                isResolved ? 'border-success bg-success text-white' : 'border-border hover:border-success'
                              }`}
                              title={isResolved ? 'Reopen' : 'Mark resolved'}
                            >
                              {isResolved && <CheckCircle2 className="w-3 h-3 text-white" />}
                            </button>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`font-medium text-sm ${isResolved ? 'line-through' : ''}`}>
                                  {d.description || TYPE_LABEL[d.deficiency_type] || d.deficiency_type}
                                </span>
                                <span className={`text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full border font-medium ${STATUS_STYLES[d.status] || STATUS_STYLES.open}`}>
                                  {d.status}
                                </span>
                                <Badge variant="outline" className="text-[10px] py-0">{TYPE_LABEL[d.deficiency_type] || d.deficiency_type}</Badge>
                              </div>
                              {d.county_message && (
                                <p className="text-xs text-muted-foreground mt-1 italic">"{d.county_message.substring(0, 200)}{d.county_message.length > 200 ? '…' : ''}"</p>
                              )}
                              <div className="flex flex-wrap items-center gap-3 mt-1">
                                {d.cure_deadline && (
                                  <span className="text-[10px] text-warning font-medium">
                                    Cure by: {format(new Date(d.cure_deadline), 'MMM d, yyyy')}
                                  </span>
                                )}
                                <span className="text-[10px] text-muted-foreground">
                                  {isResolved && d.resolved_date
                                    ? `Resolved ${format(new Date(d.resolved_date), 'MMM d, yyyy')}`
                                    : `Logged ${format(new Date(d.created_date), 'MMM d, yyyy')}`}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteMutation.mutate(d.id)}
                              className="shrink-0 text-muted-foreground hover:text-critical transition-colors mt-0.5"
                              title="Remove"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
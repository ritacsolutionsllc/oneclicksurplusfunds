import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckSquare, Send, RefreshCw, X, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';

const STATUS_COLORS = {
  draft:    'bg-muted text-muted-foreground',
  sent:     'bg-info-soft text-info',
  signed:   'bg-success-soft text-success',
  rejected: 'bg-critical-soft text-critical',
  archived: 'bg-muted text-muted-foreground',
};

export default function BulkDocActions({ claims = [] }) {
  const qc = useQueryClient();
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterClaim, setFilterClaim] = useState('all');
  const [collapsed, setCollapsed] = useState(false);

  // Load all generated documents across all claims
  const { data: allDocs = [], isLoading } = useQuery({
    queryKey: ['claim_documents_bulk'],
    queryFn: () => base44.entities.ClaimDocument.filter({ source: 'generated' }, '-created_date', 500),
    // Bulk actions invalidate this key, so the list still reflects every write.
    staleTime: 60_000,
  });

  const claimById = useMemo(() => {
    const m = {};
    claims.forEach(c => { m[c.id] = c; });
    return m;
  }, [claims]);

  const filtered = useMemo(() => {
    let docs = allDocs;
    if (filterStatus !== 'all') docs = docs.filter(d => d.status === filterStatus);
    if (filterClaim !== 'all') docs = docs.filter(d => d.claim_id === filterClaim);
    return docs;
  }, [allDocs, filterStatus, filterClaim]);

  const allSelected = filtered.length > 0 && filtered.every(d => selectedIds.has(d.id));
  const toggleAll = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allSelected) filtered.forEach(d => next.delete(d.id));
      else filtered.forEach(d => next.add(d.id));
      return next;
    });
  };

  const toggle = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const bulkUpdate = useMutation({
    mutationFn: async ({ ids, update }) => {
      for (const id of ids) {
        await base44.entities.ClaimDocument.update(id, update);
      }
    },
    onSuccess: (_, { ids, update }) => {
      const action = update.status === 'signed' ? 'marked as signed'
        : update.status === 'sent' ? 'marked as sent'
        : 'updated';
      toast.success(`${ids.length} document${ids.length === 1 ? '' : 's'} ${action}`);
      setSelectedIds(new Set());
      qc.invalidateQueries({ queryKey: ['claim_documents_bulk'] });
      qc.invalidateQueries({ queryKey: ['claim_documents'] });
    },
    onError: () => toast.error('Could not update documents. Please try again.'),
  });

  const handleBulkAction = (action) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (action === 'mark_signed') bulkUpdate.mutate({ ids, update: { status: 'signed', signed_at: new Date().toISOString() } });
    if (action === 'mark_sent')   bulkUpdate.mutate({ ids, update: { status: 'sent', sent_at: new Date().toISOString() } });
    if (action === 'mark_draft')  bulkUpdate.mutate({ ids, update: { status: 'draft' } });
  };

  const selectedCount = selectedIds.size;

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4 border-b border-border cursor-pointer select-none"
        onClick={() => setCollapsed(v => !v)}
      >
        <div className="flex items-center gap-3">
          <FileText className="w-4 h-4 text-primary" />
          <div>
            <h3 className="font-semibold text-sm">Bulk Document Actions</h3>
            <p className="text-xs text-muted-foreground">Track, resend, or mark off generated claim documents in batches.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!collapsed && allDocs.length > 0 && (
            <span className="text-xs text-muted-foreground">{allDocs.length} docs</span>
          )}
          {collapsed ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronUp className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Filters + bulk action bar */}
          <div className="px-5 py-3 bg-muted/30 border-b border-border flex flex-wrap items-center gap-3">
            <Select value={filterStatus} onValueChange={v => { setFilterStatus(v); setSelectedIds(new Set()); }}>
              <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="signed">Signed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterClaim} onValueChange={v => { setFilterClaim(v); setSelectedIds(new Set()); }}>
              <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All claims</SelectItem>
                {claims.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.owner_name || c.county_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex-1" />

            {selectedCount > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground">{selectedCount} selected</span>
                <Button
                  size="sm" variant="outline" className="h-7 text-xs gap-1.5"
                  onClick={() => handleBulkAction('mark_sent')}
                  disabled={bulkUpdate.isPending}
                >
                  <Send className="w-3.5 h-3.5" /> Mark sent
                </Button>
                <Button
                  size="sm" variant="outline" className="h-7 text-xs gap-1.5 text-success border-success-soft hover:bg-success-soft"
                  onClick={() => handleBulkAction('mark_signed')}
                  disabled={bulkUpdate.isPending}
                >
                  <CheckSquare className="w-3.5 h-3.5" /> Mark signed
                </Button>
                <Button
                  size="sm" variant="outline" className="h-7 text-xs gap-1.5"
                  onClick={() => handleBulkAction('mark_draft')}
                  disabled={bulkUpdate.isPending}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset to draft
                </Button>
                <Button
                  size="sm" variant="ghost" className="h-7 text-xs"
                  onClick={() => setSelectedIds(new Set())}
                >
                  <X className="w-3.5 h-3.5" /> Clear
                </Button>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="text-[11px] tracking-widest uppercase text-muted-foreground bg-muted/20">
                <tr>
                  <th className="px-4 py-2.5 w-10">
                    <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
                  </th>
                  <th className="text-left px-4 py-2.5 font-medium">Document</th>
                  <th className="text-left px-4 py-2.5 font-medium">Claim</th>
                  <th className="text-left px-4 py-2.5 font-medium">Status</th>
                  <th className="text-left px-4 py-2.5 font-medium">Created</th>
                  <th className="text-right px-4 py-2.5 font-medium">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground text-sm">Loading documents…</td></tr>
                )}
                {!isLoading && filtered.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-10 text-center">
                    <FileText className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                    <p className="text-sm text-muted-foreground">No generated documents found.</p>
                    <p className="text-xs text-muted-foreground mt-1">Generate documents from the Doc Generator inside a claim.</p>
                  </td></tr>
                )}
                {filtered.map(doc => {
                  const claim = claimById[doc.claim_id];
                  const statusClass = STATUS_COLORS[doc.status] || STATUS_COLORS.draft;
                  return (
                    <tr key={doc.id} className={`transition-colors ${selectedIds.has(doc.id) ? 'bg-primary/5' : 'hover:bg-muted/20'}`}>
                      <td className="px-4 py-3">
                        <Checkbox checked={selectedIds.has(doc.id)} onCheckedChange={() => toggle(doc.id)} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium truncate max-w-[200px]">{doc.name || doc.doc_type || 'Untitled'}</div>
                        {doc.doc_type && doc.name !== doc.doc_type && (
                          <div className="text-xs text-muted-foreground">{doc.doc_type}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {claim ? (
                          <div>
                            <div className="text-sm font-medium">{claim.owner_name || '—'}</div>
                            <div className="text-xs text-muted-foreground">{claim.county_name}, {claim.state}</div>
                          </div>
                        ) : <span className="text-muted-foreground text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full font-medium ${statusClass}`}>
                          {doc.status || 'draft'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {doc.created_date ? format(parseISO(doc.created_date), 'MMM d, yyyy') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {claim && (
                          <Link to={`/workspace/${claim.id}`} className="text-xs text-primary hover:underline">
                            View claim →
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import MobileSelect from '@/components/common/MobileSelect';
import {
  FileText, Plus, Trash2, CheckCircle2, AlertCircle, Clock, Upload, Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { buildSeedDocs, inferDocKind } from '@/lib/documentSeeds';

const STATUS_META = {
  missing:     { label: 'Missing',     icon: AlertCircle,  color: 'text-critical',         pill: 'bg-critical-soft text-critical border border-critical-soft' },
  in_progress: { label: 'In progress', icon: Clock,        color: 'text-warning',          pill: 'bg-warning-soft text-warning border border-warning-soft' },
  ready:       { label: 'Ready',       icon: CheckCircle2, color: 'text-success',          pill: 'bg-success-soft text-success border border-success-soft' },
  submitted:   { label: 'Submitted',   icon: CheckCircle2, color: 'text-info',             pill: 'bg-info-soft text-info border border-info-soft' },
};

const KIND_OPTIONS = [
  { value: 'claim_form', label: 'Claim form' },
  { value: 'id_proof', label: 'ID proof' },
  { value: 'fee_agreement', label: 'Fee agreement' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'poa', label: 'Power of attorney' },
  { value: 'deed', label: 'Deed / title' },
  { value: 'heirship', label: 'Heirship / probate' },
  { value: 'tax_record', label: 'Tax record' },
  { value: 'cover_letter', label: 'Cover letter' },
  { value: 'filing_receipt', label: 'Filing receipt' },
  { value: 'other', label: 'Other' },
];

export default function ClaimDocumentsPanel({ claim }) {
  const claimId = claim?.id;
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [newName, setNewName] = useState('');

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['claim_docs', claimId],
    queryFn: () => base44.entities.ClaimDocument.filter({ claim_id: claimId }, 'order'),
    enabled: !!claimId,
  });

  // Look up the county so we can seed from recommended_docs if present.
  const { data: county } = useQuery({
    queryKey: ['county_for_claim', claim?.county_name, claim?.state],
    queryFn: async () => {
      if (!claim?.county_name) return null;
      const list = await base44.entities.County.filter({
        name: claim.county_name,
        ...(claim.state ? { state: claim.state } : {}),
      });
      return list[0] || null;
    },
    enabled: !!claim?.county_name,
  });

  // --- Readiness math ---
  const required = docs.filter((d) => d.required !== false);
  const ready = required.filter((d) => d.status === 'ready' || d.status === 'submitted');
  const missing = required.filter((d) => d.status === 'missing' || !d.status);
  const total = required.length;
  const pct = total > 0 ? Math.round((ready.length / total) * 100) : 0;

  // --- Keep missing_docs_count synced on the Claim ---
  useEffect(() => {
    if (!claimId || isLoading) return;
    const current = claim?.missing_docs_count ?? 0;
    if (current !== missing.length) {
      base44.entities.Claim.update(claimId, { missing_docs_count: missing.length }).then(() => {
        qc.invalidateQueries({ queryKey: ['claim', claimId] });
        qc.invalidateQueries({ queryKey: ['claims'] });
      }).catch(() => {});
    }
  }, [missing.length, claimId, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['claim_docs', claimId] });
    qc.invalidateQueries({ queryKey: ['activities', claimId] });
  };

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.ClaimDocument.create({ ...data, claim_id: claimId }),
    onSuccess: (created, vars) => {
      invalidate();
      logActivity({
        claim_id: claimId,
        activity_type: 'document_upload',
        summary: `Document added: ${vars.name}`,
        meta: { doc_id: created?.id, kind: vars.kind, status: vars.status || 'missing', source: vars.source },
        actor_email: user?.email,
        actor_name: user?.full_name,
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ doc, patch }) => base44.entities.ClaimDocument.update(doc.id, patch),
    onMutate: async ({ doc, patch }) => {
      await qc.cancelQueries({ queryKey: ['claim_docs', claimId] });
      const previous = qc.getQueryData(['claim_docs', claimId]);
      qc.setQueryData(['claim_docs', claimId], (old = []) =>
        old.map((d) => (d.id === doc.id ? { ...d, ...patch } : d))
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(['claim_docs', claimId], ctx.previous);
      toast.error('Could not update document');
    },
    onSuccess: (_res, { doc, patch }) => {
      if (patch.status && patch.status !== doc.status) {
        logActivity({
          claim_id: claimId,
          activity_type: patch.status === 'submitted' ? 'document_generated' : 'document_upload',
          summary: `${doc.name}: ${STATUS_META[doc.status]?.label || doc.status} → ${STATUS_META[patch.status]?.label || patch.status}`,
          meta: { doc_id: doc.id, from: doc.status, to: patch.status },
          actor_email: user?.email,
          actor_name: user?.full_name,
        });
      }
    },
    onSettled: () => invalidate(),
  });

  const deleteMutation = useMutation({
    mutationFn: (docId) => base44.entities.ClaimDocument.delete(docId),
    onSuccess: () => {
      invalidate();
      toast.success('Document removed');
    },
  });

  const seedMutation = useMutation({
    mutationFn: async () => {
      const seeds = buildSeedDocs(county);
      const created = [];
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const doc = await base44.entities.ClaimDocument.create({
          claim_id: claimId,
          name: s.name,
          kind: s.kind || 'other',
          status: 'missing',
          required: true,
          source: s.source || 'manual',
          order: i,
        });
        created.push(doc);
      }
      return created;
    },
    onSuccess: (created) => {
      invalidate();
      logActivity({
        claim_id: claimId,
        activity_type: 'system',
        summary: `Seeded ${created.length} required document${created.length === 1 ? '' : 's'}${county?.recommended_docs ? ' from county rules' : ' from template'}`,
        meta: { count: created.length, source: county?.recommended_docs ? 'county_rule' : 'template' },
        actor_email: user?.email,
        actor_name: user?.full_name,
      });
      toast.success(`Added ${created.length} required documents`);
    },
  });

  const addManual = () => {
    const name = newName.trim();
    if (!name) return;
    createMutation.mutate({
      name,
      kind: inferDocKind(name),
      status: 'missing',
      required: true,
      source: 'manual',
      order: docs.length,
    });
    setNewName('');
  };

  const sourceLabel = useMemo(() => {
    if (!docs.length) return null;
    const fromCounty = docs.some((d) => d.source === 'county_rule');
    if (fromCounty) return 'County-required packet';
    if (docs.some((d) => d.source === 'template')) return 'Template packet';
    return null;
  }, [docs]);

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h3 className="font-display text-xl flex items-center gap-2">
            <FileText className="w-5 h-5 text-muted-foreground" />
            Packet documents
          </h3>
          {sourceLabel && (
            <div className="text-xs text-muted-foreground mt-1">{sourceLabel}</div>
          )}
        </div>

        <div className="min-w-[220px] flex-1 max-w-sm">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground">Packet readiness</span>
            <span className="font-medium">{ready.length} of {total} ready</span>
          </div>
          <Progress value={pct} className="h-2" />
          {total > 0 && (
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              {missing.length > 0 && <span className="text-critical">{missing.length} missing</span>}
              {required.filter((d) => d.status === 'in_progress').length > 0 && (
                <span className="text-warning">
                  {required.filter((d) => d.status === 'in_progress').length} in progress
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Empty state — seed CTA */}
      {!isLoading && docs.length === 0 && (
        <div className="mt-6 rounded-lg border border-dashed border-border p-6 text-center">
          <Sparkles className="w-5 h-5 mx-auto text-muted-foreground" />
          <p className="text-sm text-foreground/90 mt-2">
            No documents yet for this claim.
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
            {county?.recommended_docs
              ? `${claim.county_name} has a recommended packet — seed it to get started.`
              : 'Start from a standard packet, or add documents one by one below.'}
          </p>
          <Button
            className="mt-4"
            size="sm"
            onClick={() => seedMutation.mutate()}
            disabled={seedMutation.isPending}
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Seed {county?.recommended_docs ? 'county packet' : 'standard packet'}
          </Button>
        </div>
      )}

      {/* Doc list */}
      {docs.length > 0 && (
        <div className="mt-5 divide-y divide-border border border-border rounded-lg overflow-hidden">
          {docs.map((d) => (
            <DocRow
              key={d.id}
              doc={d}
              onStatusChange={(status) => updateMutation.mutate({ doc: d, patch: { status } })}
              onKindChange={(kind) => updateMutation.mutate({ doc: d, patch: { kind } })}
              onDelete={() => deleteMutation.mutate(d.id)}
            />
          ))}
        </div>
      )}

      {/* Add new manual doc */}
      <div className="mt-4 flex items-center gap-2">
        <Input
          placeholder="Add a document… (e.g. Heirship affidavit)"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') addManual(); }}
          className="max-w-sm"
        />
        <Button onClick={addManual} disabled={createMutation.isPending || !newName.trim()}>
          <Plus className="w-4 h-4 mr-1.5" /> Add
        </Button>
      </div>
    </Card>
  );
}

function DocRow({ doc, onStatusChange, onKindChange, onDelete }) {
  const meta = STATUS_META[doc.status] || STATUS_META.missing;
  const Icon = meta.icon;
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await base44.entities.ClaimDocument.update(doc.id, {
        file_url,
        status: doc.status === 'missing' ? 'ready' : doc.status,
      });
      toast.success('File uploaded');
      onStatusChange(doc.status === 'missing' ? 'ready' : doc.status);
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="px-4 py-3 flex items-center gap-3 group">
      <Icon className={`w-4 h-4 flex-shrink-0 ${meta.color}`} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{doc.name}</div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {doc.source === 'county_rule' && (
            <span className="text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded bg-info-soft text-info">
              County required
            </span>
          )}
          {doc.file_url && (
            <a
              href={doc.file_url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary hover:underline"
            >
              View file
            </a>
          )}
        </div>
      </div>

      <div className="hidden sm:block w-36">
        <MobileSelect
          value={doc.kind || 'other'}
          onValueChange={onKindChange}
          label="Kind"
          options={KIND_OPTIONS}
        />
      </div>

      <div className="w-36">
        <MobileSelect
          value={doc.status || 'missing'}
          onValueChange={onStatusChange}
          label="Status"
          options={[
            { value: 'missing', label: 'Missing' },
            { value: 'in_progress', label: 'In progress' },
            { value: 'ready', label: 'Ready' },
            { value: 'submitted', label: 'Submitted' },
          ]}
        />
      </div>

      <label className={`text-xs cursor-pointer p-2 rounded hover:bg-muted text-muted-foreground ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
        <Upload className="w-3.5 h-3.5" />
        <input type="file" className="hidden" onChange={handleUpload} />
      </label>

      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-critical p-1"
        aria-label="Remove document"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
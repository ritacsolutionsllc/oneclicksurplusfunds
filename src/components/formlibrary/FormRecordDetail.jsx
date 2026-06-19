import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ChevronLeft, ExternalLink, Plus, AlertTriangle, CheckCircle, Clock, Link } from 'lucide-react';
import { toast } from 'sonner';
import {
  FORM_CATEGORY_LABELS, SOURCE_TYPE_LABELS, SOURCE_TYPE_COLORS,
  EVIDENCE_TYPE_LABELS, MAPPER_STATUS_LABELS, MAPPER_STATUS_COLORS,
  VERIFICATION_METHOD_LABELS, REVISION_DATE_TYPE_LABELS, ACCESS_STATUS_LABELS, ACCESS_STATUS_COLORS,
} from '@/lib/formLibraryEnums';
import { FormStatusBadge, VerificationBadge, ConfidenceBadge, SyncStatusBadge } from './FormStatusBadge';
import FormSourceForm from './FormSourceForm';
import FormVerificationForm from './FormVerificationForm';
import RuleEvidenceForm from './RuleEvidenceForm';
import FormRevisionList from './FormRevisionList';

export default function FormRecordDetail({ form, onBack, onEdit }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState('sources');
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [showVerifyForm, setShowVerifyForm] = useState(false);
  const [showEvidenceForm, setShowEvidenceForm] = useState(false);
  const [editingSource, setEditingSource] = useState(null);

  const { data: sources = [] } = useQuery({
    queryKey: ['form_sources', form.id],
    queryFn: () => base44.entities.FormSourceRecord.filter({ county_form_id: form.id }),
  });

  const { data: verifications = [] } = useQuery({
    queryKey: ['form_verifications', form.id],
    queryFn: () => base44.entities.FormVerificationRecord.filter({ county_form_id: form.id }),
  });

  const { data: evidence = [] } = useQuery({
    queryKey: ['rule_source_evidence', form.id],
    queryFn: () => base44.entities.RuleSourceEvidence.filter({ county_form_id: form.id }),
  });

  const { data: templateLinks = [] } = useQuery({
    queryKey: ['form_template_links', form.id],
    queryFn: () => base44.entities.FormTemplateLink.filter({ county_form_id: form.id }),
  });

  const { data: syncChecks = [] } = useQuery({
    queryKey: ['form_sync_checks', form.id],
    queryFn: () => base44.entities.FormSyncCheck.filter({ county_form_id: form.id }),
  });

  const saveSource = useMutation({
    mutationFn: (data) => data.id ? base44.entities.FormSourceRecord.update(data.id, data) : base44.entities.FormSourceRecord.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['form_sources', form.id] }); setShowSourceForm(false); setEditingSource(null); toast.success('Source saved'); },
  });

  const deleteSource = useMutation({
    mutationFn: (id) => base44.entities.FormSourceRecord.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['form_sources', form.id] }); toast.success('Source removed'); },
  });

  const setPreferred = useMutation({
    mutationFn: async (sourceId) => {
      await Promise.all(sources.map(s => base44.entities.FormSourceRecord.update(s.id, { is_preferred: s.id === sourceId })));
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['form_sources', form.id] }); qc.invalidateQueries({ queryKey: ['form_source_records'] }); toast.success('Preferred source updated'); },
  });

  const saveVerification = useMutation({
    mutationFn: (data) => data.id ? base44.entities.FormVerificationRecord.update(data.id, data) : base44.entities.FormVerificationRecord.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['form_verifications', form.id] }); setShowVerifyForm(false); toast.success('Verification recorded'); },
  });

  const saveEvidence = useMutation({
    mutationFn: (data) => data.id ? base44.entities.RuleSourceEvidence.update(data.id, data) : base44.entities.RuleSourceEvidence.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rule_source_evidence', form.id] }); setShowEvidenceForm(false); toast.success('Evidence saved'); },
  });

  const latestSync = syncChecks[0];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3 flex-wrap">
        <Button variant="ghost" size="sm" onClick={onBack} className="mt-0.5">
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <FormStatusBadge status={form.current_form_status} />
            <VerificationBadge status={form.current_verification_status} />
            <ConfidenceBadge level={form.confidence_level} />
            {form.stale_review_flag && (
              <Badge className="text-[10px] bg-orange-100 text-orange-800"><AlertTriangle className="w-3 h-3 mr-1" />Stale</Badge>
            )}
          </div>
          <h2 className="font-display text-xl">{form.form_name}</h2>
          <div className="text-sm text-muted-foreground">
            {form.county_name || form.state} · {FORM_CATEGORY_LABELS[form.form_category]} · {form.claim_type?.replace(/_/g, ' ')}
          </div>
          {form.current_revision_label && (
            <div className="text-xs text-muted-foreground mt-1">Revision: {form.current_revision_label} ({REVISION_DATE_TYPE_LABELS[form.revision_date_type]})</div>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={() => onEdit(form)}>Edit Record</Button>
      </div>

      {/* Sync status */}
      {latestSync && (
        <Card className="p-3 flex items-center gap-3">
          <SyncStatusBadge status={latestSync.sync_status} />
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span className={latestSync.rule_engine_linked ? 'text-green-600' : 'text-red-500'}>Rule Engine {latestSync.rule_engine_linked ? '✓' : '✗'}</span>
            <span className={latestSync.pdf_mapper_linked ? 'text-green-600' : 'text-red-500'}>PDF Mapper {latestSync.pdf_mapper_linked ? '✓' : '✗'}</span>
            <span className={latestSync.packet_generator_linked ? 'text-green-600' : 'text-red-500'}>Packet Gen {latestSync.packet_generator_linked ? '✓' : '✗'}</span>
          </div>
          {latestSync.check_summary && <div className="text-xs text-muted-foreground ml-auto truncate max-w-xs">{latestSync.check_summary}</div>}
        </Card>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap h-auto gap-0.5">
          <TabsTrigger value="sources">Sources ({sources.length})</TabsTrigger>
          <TabsTrigger value="verification">Verification ({verifications.length})</TabsTrigger>
          <TabsTrigger value="evidence">Rule Evidence ({evidence.length})</TabsTrigger>
          <TabsTrigger value="mapper">PDF Mapper ({templateLinks.length})</TabsTrigger>
          <TabsTrigger value="revisions">Revisions</TabsTrigger>
        </TabsList>

        {/* Sources */}
        <TabsContent value="sources" className="mt-4 space-y-3">
          <div className="flex justify-between items-center">
            <div className="text-sm font-medium">{sources.length} source record{sources.length !== 1 ? 's' : ''}</div>
            <Button size="sm" onClick={() => { setEditingSource(null); setShowSourceForm(true); }}>
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Source
            </Button>
          </div>
          {showSourceForm && (
            <Card className="p-4">
              <FormSourceForm
                source={editingSource}
                countyFormId={form.id}
                onSave={(data) => saveSource.mutate(data)}
                onCancel={() => { setShowSourceForm(false); setEditingSource(null); }}
                isSaving={saveSource.isPending}
              />
            </Card>
          )}
          {sources.map(src => (
            <Card key={src.id} className="p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap gap-1.5 mb-1">
                    <Badge className={`text-[10px] ${SOURCE_TYPE_COLORS[src.source_type] || 'bg-muted text-muted-foreground'}`}>
                      {SOURCE_TYPE_LABELS[src.source_type]}
                    </Badge>
                    <Badge className={`text-[10px] ${ACCESS_STATUS_COLORS[src.access_status] || 'bg-muted text-muted-foreground'}`}>
                      {ACCESS_STATUS_LABELS[src.access_status]}
                    </Badge>
                    {src.is_preferred && <Badge className="text-[10px] bg-blue-100 text-blue-800">Preferred Source</Badge>}
                  </div>
                  <div className="font-medium text-sm truncate">{src.source_title || 'Untitled Source'}</div>
                  {src.source_url && (
                    <a href={src.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 mt-0.5 hover:underline truncate">
                      <ExternalLink className="w-3 h-3 shrink-0" />{src.source_domain || src.source_url}
                    </a>
                  )}
                  {src.source_file_revision_text && <div className="text-xs text-muted-foreground mt-1">Revision text: {src.source_file_revision_text}</div>}
                  {src.notes && <div className="text-xs text-muted-foreground mt-1">{src.notes}</div>}
                </div>
                <div className="flex gap-1">
                  {!src.is_preferred && <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setPreferred.mutate(src.id)}>Set Preferred</Button>}
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditingSource(src); setShowSourceForm(true); }}>Edit</Button>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => { if (confirm('Remove source?')) deleteSource.mutate(src.id); }}>Del</Button>
                </div>
              </div>
            </Card>
          ))}
          {sources.length === 0 && !showSourceForm && <div className="text-center py-8 text-muted-foreground text-sm">No sources added yet.</div>}
        </TabsContent>

        {/* Verification */}
        <TabsContent value="verification" className="mt-4 space-y-3">
          <div className="flex justify-between items-center">
            <div className="text-sm font-medium">Verification history</div>
            <Button size="sm" onClick={() => setShowVerifyForm(true)}>
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Log Verification
            </Button>
          </div>
          {showVerifyForm && (
            <Card className="p-4">
              <FormVerificationForm
                countyFormId={form.id}
                onSave={(data) => saveVerification.mutate(data)}
                onCancel={() => setShowVerifyForm(false)}
                isSaving={saveVerification.isPending}
              />
            </Card>
          )}
          {verifications.map(v => (
            <Card key={v.id} className="p-4">
              <div className="flex flex-wrap gap-2 mb-2">
                <VerificationBadge status={v.verification_status} />
                <ConfidenceBadge level={v.confidence_level} />
                <Badge variant="outline" className="text-[10px]">{VERIFICATION_METHOD_LABELS[v.verification_method] || v.verification_method}</Badge>
              </div>
              {v.findings_summary && <div className="text-sm">{v.findings_summary}</div>}
              {v.broken_reason && <div className="text-xs text-red-600 mt-1">Broken: {v.broken_reason}</div>}
              <div className="text-xs text-muted-foreground mt-2 flex gap-3">
                {v.verified_by && <span>By: {v.verified_by}</span>}
                {v.verified_at && <span>{new Date(v.verified_at).toLocaleDateString()}</span>}
                {v.review_due_at && <span className="text-orange-600">Review due: {v.review_due_at}</span>}
              </div>
            </Card>
          ))}
          {verifications.length === 0 && !showVerifyForm && <div className="text-center py-8 text-muted-foreground text-sm">No verification records yet.</div>}
        </TabsContent>

        {/* Rule Evidence */}
        <TabsContent value="evidence" className="mt-4 space-y-3">
          <div className="flex justify-between items-center">
            <div className="text-sm font-medium">{evidence.length} evidence record{evidence.length !== 1 ? 's' : ''}</div>
            <Button size="sm" onClick={() => setShowEvidenceForm(true)}>
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Evidence
            </Button>
          </div>
          {showEvidenceForm && (
            <Card className="p-4">
              <RuleEvidenceForm
                countyFormId={form.id}
                onSave={(data) => saveEvidence.mutate(data)}
                onCancel={() => setShowEvidenceForm(false)}
                isSaving={saveEvidence.isPending}
              />
            </Card>
          )}
          {evidence.map(ev => (
            <Card key={ev.id} className="p-4">
              <div className="flex flex-wrap gap-1.5 mb-2">
                <Badge variant="outline" className="text-[10px]">{EVIDENCE_TYPE_LABELS[ev.evidence_type]}</Badge>
                <ConfidenceBadge level={ev.confidence_level} />
              </div>
              {ev.evidence_summary && <div className="text-sm font-medium">{ev.evidence_summary}</div>}
              {ev.quoted_excerpt && (
                <blockquote className="mt-2 pl-3 border-l-2 border-muted text-xs text-muted-foreground italic">"{ev.quoted_excerpt}"</blockquote>
              )}
              {ev.page_reference && <div className="text-xs text-muted-foreground mt-1">Ref: {ev.page_reference}</div>}
              <div className="text-xs text-muted-foreground mt-2 flex gap-3">
                {ev.verified_by && <span>By: {ev.verified_by}</span>}
                {ev.verified_at && <span>{new Date(ev.verified_at).toLocaleDateString()}</span>}
              </div>
            </Card>
          ))}
          {evidence.length === 0 && !showEvidenceForm && <div className="text-center py-8 text-muted-foreground text-sm">No rule evidence linked yet.</div>}
        </TabsContent>

        {/* PDF Mapper */}
        <TabsContent value="mapper" className="mt-4 space-y-3">
          {templateLinks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No PDF mapper config linked yet.</div>
          ) : templateLinks.map(t => (
            <Card key={t.id} className="p-4">
              <div className="flex flex-wrap gap-1.5 mb-2">
                <Badge className={`text-[10px] ${MAPPER_STATUS_COLORS[t.mapper_status] || 'bg-muted text-muted-foreground'}`}>
                  {MAPPER_STATUS_LABELS[t.mapper_status]}
                </Badge>
                <ConfidenceBadge level={t.mapper_confidence} />
                {t.packet_export_enabled && <Badge className="text-[10px] bg-green-100 text-green-800">Export Enabled</Badge>}
                {t.drift_detected && <Badge className="text-[10px] bg-orange-100 text-orange-800"><AlertTriangle className="w-3 h-3 mr-1" />Drift Detected</Badge>}
              </div>
              <div className="text-sm font-medium">{t.template_type || t.pdf_template_config_id || 'Template Config'}</div>
              <div className="text-xs text-muted-foreground mt-1">Fields mapped: {t.fields_mapped_count || 0}</div>
              {t.drift_notes && <div className="text-xs text-orange-600 mt-1">{t.drift_notes}</div>}
              {t.last_mapper_test_at && <div className="text-xs text-muted-foreground mt-1">Last tested: {new Date(t.last_mapper_test_at).toLocaleDateString()}</div>}
              {t.notes && <div className="text-xs text-muted-foreground mt-1">{t.notes}</div>}
            </Card>
          ))}
        </TabsContent>

        {/* Revisions */}
        <TabsContent value="revisions" className="mt-4">
          <FormRevisionList countyFormId={form.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
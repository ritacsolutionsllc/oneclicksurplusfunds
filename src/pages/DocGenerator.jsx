import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro } from '@/lib/plan';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, Download, Save, FileText, Eye, Loader2, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { DOC_TEMPLATES, getTemplatesForClaim, fillTemplate, escapeHtml } from '@/lib/docTemplates';
import { sanitizeHtml } from '@/lib/sanitizeHtml';

export default function DocGenerator() {
  const { id } = useParams(); // claim id
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);
  const qc = useQueryClient();

  const { data: claim, isLoading: claimLoading } = useQuery({
    queryKey: ['claim', id],
    queryFn: async () => {
      const list = await base44.entities.Claim.filter({ id });
      return list[0] || null;
    },
    enabled: !!id,
  });

  const { data: claimant } = useQuery({
    queryKey: ['claimant_for_claim', claim?.claimant_id],
    queryFn: () => base44.entities.Claimant.filter({ id: claim.claimant_id }),
    enabled: !!claim?.claimant_id,
    select: d => d[0] || null,
  });

  const { data: county } = useQuery({
    queryKey: ['county', claim?.county_slug],
    queryFn: () => base44.entities.County.filter({ slug: claim.county_slug }),
    enabled: !!claim?.county_slug,
    select: d => d[0] || null,
  });

  const { data: savedDocs = [], refetch: refetchDocs } = useQuery({
    queryKey: ['claim_docs', id],
    queryFn: () => base44.entities.ClaimDocument.filter({ claim_id: id }, '-created_date'),
    enabled: !!id,
  });

  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [fieldValues, setFieldValues] = useState({});
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewHtml, setPreviewHtml] = useState(null);

  const templates = claim ? getTemplatesForClaim(claim, county) : [];

  // Auto-fill fields from claim/claimant data when template selected
  useEffect(() => {
    if (!selectedTemplate || !claim) return;
    const auto = buildAutoFill(claim, claimant, county, user);
    const filled = {};
    selectedTemplate.fields.forEach(f => {
      filled[f.key] = auto[f.key] ?? f.default ?? '';
    });
    setFieldValues(filled);
    setPreviewHtml(null);
  }, [selectedTemplate?.id, claim?.id, claimant?.id]);

  const handlePreview = () => {
    if (!selectedTemplate) return;
    const html = fillTemplate(selectedTemplate, fieldValues);
    setPreviewHtml(html);
  };

  const handleSaveDoc = async () => {
    if (!selectedTemplate) return;
    setSaving(true);
    try {
      const content = fillTemplate(selectedTemplate, fieldValues);
      // Save as ClaimDocument record with content stored as text
      await base44.entities.ClaimDocument.create({
        claim_id: id,
        doc_type: selectedTemplate.id,
        name: `${selectedTemplate.label} — ${format(new Date(), 'MMM d, yyyy')}`,
        status: 'draft',
        source: 'generated',
        notes: JSON.stringify(fieldValues),
        // Store as a text blob — we embed it in a downloadable HTML
        generated_content: content,
      });
      refetchDocs();
      toast.success('Document saved to claim file');
    } catch (e) {
      toast.error('Could not save document');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = (content, name) => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(name)}</title>
<style>
  body { font-family: 'Times New Roman', serif; margin: 1in; font-size: 12pt; line-height: 1.6; color: #000; }
  h1 { font-size: 16pt; text-align: center; margin-bottom: 24pt; }
  h2 { font-size: 13pt; margin-top: 18pt; }
  .field { border-bottom: 1px solid #000; min-height: 1.2em; display: inline-block; min-width: 200px; padding: 0 4px; }
  .section { margin-bottom: 16pt; }
  .sig-line { border-top: 1px solid #000; width: 300px; margin-top: 48pt; }
  .sig-label { font-size: 10pt; margin-top: 4pt; }
  @media print { body { margin: 0.75in; } }
</style></head><body>${sanitizeHtml(content)}</body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success('Document downloaded — open in browser and print to PDF');
  };

  const handleGenerateAndDownload = () => {
    if (!selectedTemplate) return;
    setGenerating(true);
    setTimeout(() => {
      const content = fillTemplate(selectedTemplate, fieldValues);
      const name = `${selectedTemplate.label} — ${claim?.owner_name || 'Claimant'} — ${claim?.county_name}`;
      handleDownload(content, name);
      setGenerating(false);
    }, 300);
  };

  if (claimLoading) return <div className="max-w-5xl mx-auto px-6 py-16 text-muted-foreground">Loading…</div>;
  if (!claim) return <div className="max-w-5xl mx-auto px-6 py-16">Claim not found.</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 animate-fade-in">
      <Link to={`/workspace/${id}`} className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6">
        <ChevronLeft className="w-4 h-4" /> Back to claim
      </Link>

      <div className="mb-6">
        <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Document Generator</div>
        <h1 className="font-display text-3xl mt-1">{claim.owner_name} — {claim.county_name}, {claim.state}</h1>
        <p className="text-muted-foreground mt-1 text-sm">Generate county-specific forms pre-filled from this claim's data. Save to the claim file or download as a print-ready document.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Template picker */}
        <div className="space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-widest text-muted-foreground">Available Templates</h2>
          {templates.length === 0 ? (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              <FileText className="w-7 h-7 mx-auto mb-2 text-muted-foreground" />
              No templates available for this county/claim type yet.
            </Card>
          ) : (
            templates.map(t => (
              <button
                key={t.id}
                onClick={() => setSelectedTemplate(t)}
                className={`w-full text-left rounded-lg border p-4 transition-all hover-lift ${selectedTemplate?.id === t.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/40'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-sm">{t.label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{t.description}</div>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">{t.category}</Badge>
                </div>
                {t.required_fields?.length > 0 && (
                  <div className="text-[10px] text-muted-foreground mt-2">{t.required_fields.length} required fields</div>
                )}
              </button>
            ))
          )}

          {/* Saved documents */}
          {savedDocs.length > 0 && (
            <div className="mt-6">
              <h2 className="font-semibold text-sm uppercase tracking-widest text-muted-foreground mb-3">Saved Documents</h2>
              <div className="space-y-2">
                {savedDocs.filter(d => d.source === 'generated' && d.generated_content).map(doc => (
                  <div key={doc.id} className="flex items-center justify-between gap-2 p-3 rounded-lg bg-muted/40 border border-border">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{doc.name}</div>
                      <div className="text-xs text-muted-foreground">{doc.created_date ? format(new Date(doc.created_date), 'MMM d, yyyy') : ''}</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => handleDownload(doc.generated_content, doc.name)}>
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Form editor + preview */}
        <div className="lg:col-span-2 space-y-4">
          {!selectedTemplate ? (
            <Card className="p-12 text-center text-muted-foreground">
              <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">Select a document template on the left to get started.</p>
              <p className="text-xs mt-1">Fields will be auto-filled from this claim's data.</p>
            </Card>
          ) : (
            <>
              <Card className="p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-display text-xl">{selectedTemplate.label}</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">{selectedTemplate.description}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => {
                    const auto = buildAutoFill(claim, claimant, county, user);
                    const filled = {};
                    selectedTemplate.fields.forEach(f => { filled[f.key] = auto[f.key] ?? f.default ?? ''; });
                    setFieldValues(filled);
                    setPreviewHtml(null);
                    toast.success('Fields re-filled from claim data');
                  }}>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Re-fill from claim
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedTemplate.fields.map(field => (
                    <div key={field.key} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                      <Label className="text-xs">
                        {field.label}
                        {field.required && <span className="text-destructive ml-1">*</span>}
                      </Label>
                      {field.type === 'textarea' ? (
                        <Textarea
                          className="mt-1.5 text-sm"
                          rows={3}
                          value={fieldValues[field.key] ?? ''}
                          onChange={e => setFieldValues(v => ({ ...v, [field.key]: e.target.value }))}
                          placeholder={field.placeholder || ''}
                        />
                      ) : (
                        <Input
                          className="mt-1.5 text-sm"
                          type={field.type || 'text'}
                          value={fieldValues[field.key] ?? ''}
                          onChange={e => setFieldValues(v => ({ ...v, [field.key]: e.target.value }))}
                          placeholder={field.placeholder || ''}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 mt-6 flex-wrap">
                  <Button variant="outline" onClick={handlePreview}>
                    <Eye className="w-4 h-4 mr-1.5" /> Preview
                  </Button>
                  <Button variant="outline" onClick={handleSaveDoc} disabled={saving}>
                    {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Save className="w-4 h-4 mr-1.5" />}
                    {saving ? 'Saving…' : 'Save to Claim'}
                  </Button>
                  <Button onClick={handleGenerateAndDownload} disabled={generating}>
                    {generating ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Download className="w-4 h-4 mr-1.5" />}
                    {generating ? 'Generating…' : 'Download'}
                  </Button>
                </div>
              </Card>

              {/* Preview panel */}
              {previewHtml && (
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">Document Preview</h3>
                    <Badge variant="outline" className="text-[10px]">Print-ready</Badge>
                  </div>
                  <div
                    className="prose prose-sm dark:prose-invert max-w-none p-6 bg-white text-black rounded border border-border text-sm leading-relaxed font-serif"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(previewHtml) }}
                  />
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Auto-fill field values from claim/claimant/county data
function buildAutoFill(claim, claimant, county, user) {
  const today = format(new Date(), 'MMMM d, yyyy');
  return {
    owner_name: claim?.owner_name || '',
    claimant_name: claimant?.full_name || claim?.owner_name || '',
    claimant_address: claimant?.mailing_address ? `${claimant.mailing_address}, ${claimant.city || ''}, ${claimant.state || ''} ${claimant.zip || ''}`.trim() : '',
    claimant_phone: claimant?.phone || '',
    claimant_email: claimant?.email || '',
    property_address: claim?.property_addr || '',
    parcel_number: claim?.parcel_id || claim?.apn || '',
    county_name: claim?.county_name || '',
    state: claim?.state || '',
    surplus_amount: claim?.amount ? `$${Number(claim.amount).toLocaleString()}` : '',
    sale_date: claim?.sale_date ? format(new Date(claim.sale_date), 'MMMM d, yyyy') : '',
    deed_recording_date: claim?.deed_recording_date ? format(new Date(claim.deed_recording_date), 'MMMM d, yyyy') : '',
    deadline_date: claim?.deadline_date ? format(new Date(claim.deadline_date), 'MMMM d, yyyy') : '',
    filing_office: county?.filing_office || '',
    filing_address: county?.office_addr || county?.mailing_address || '',
    claim_ref: claim?.claim_ref || '',
    today,
    agent_name: user?.full_name || '',
    agent_email: user?.email || '',
    claimant_role: (claim?.claimant_role || 'owner').replace(/_/g, ' '),
    deceased_name: claimant?.deceased_owner_name || '',
    notarization_required: county?.notarization_required ? 'Yes — notarization required' : 'No',
  };
}
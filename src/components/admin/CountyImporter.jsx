import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Upload, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

// Map CSV columns to County entity fields
function parseRow(row) {
  const cols = splitCsvRow(row);
  if (cols.length < 4) return null;

  const [
    county, state, website, claimType, formName, formUrl, instructionsUrl,
    deadlineRule, notarization, supportingDocs, hasAssignment, hasHeirEstate,
    hasLienholder, mailingAddress, packetStatus, linksVerified, formNotes
  ] = cols.map(c => c.replace(/^"|"$/g, '').trim());

  if (!county || !state) return null;

  const slug = `${county.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')}-${state.toLowerCase()}`;

  const packetMap = {
    'complete': 'complete',
    'partial': 'partial',
    'missing': 'missing',
    'template': 'missing',
    'needs_review': 'needs_review',
  };

  return {
    slug,
    name: county,
    state: state.trim(),
    county_website: website || null,
    claim_type: mapClaimType(claimType),
    claim_form_name: formName || null,
    claim_form_url: (formUrl && !formUrl.includes('N/A') && !formUrl.includes('…')) ? formUrl : null,
    instructions_url: (instructionsUrl && !instructionsUrl.includes('N/A') && !instructionsUrl.includes('…')) ? instructionsUrl : null,
    deadline_rule: deadlineRule || null,
    notarization_required: /yes/i.test(notarization),
    supporting_docs: supportingDocs || null,
    has_assignment_form: /yes/i.test(hasAssignment),
    has_heir_estate_form: /yes/i.test(hasHeirEstate),
    has_lienholder_form: /yes/i.test(hasLienholder),
    mailing_address: (mailingAddress && !/N\/A/i.test(mailingAddress)) ? mailingAddress : null,
    packet_status: packetMap[packetStatus?.toLowerCase()] || 'needs_review',
    form_verified: /verified$/i.test(linksVerified),
    form_notes: cleanNotes(formNotes),
    is_template: /template/i.test(packetStatus),
  };
}

function mapClaimType(raw) {
  if (!raw) return 'tax_sale_excess_proceeds';
  const r = raw.toLowerCase();
  if (r.includes('mortgage') || r.includes('foreclosure')) return 'mortgage_foreclosure_surplus';
  if (r.includes('deed')) return 'tax_deed_surplus';
  if (r.includes('overage') || r.includes('overbid')) return 'mortgage_foreclosure_surplus';
  if (r.includes('sheriff')) return 'mortgage_foreclosure_surplus';
  if (r.includes('unclaimed')) return 'general_unclaimed';
  return 'tax_sale_excess_proceeds';
}

function cleanNotes(raw) {
  if (!raw) return null;
  // Strip markdown footnotes like [1](url)
  return raw.replace(/\[\d+\]\([^)]+\)/g, '').replace(/\s{2,}/g, ' ').trim() || null;
}

function splitCsvRow(row) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function parseCsv(text) {
  const lines = text.split('\n').map(l => l.trimEnd()).filter(Boolean);
  // Skip header row if first cell looks like "County" or "county"
  const start = /^county/i.test(lines[0]) ? 1 : 0;
  const rows = lines.slice(start);
  const parsed = [];
  const errors = [];
  rows.forEach((row, idx) => {
    try {
      const record = parseRow(row);
      if (record) parsed.push(record);
      else errors.push(`Row ${idx + start + 1}: skipped (too few columns or no county/state)`);
    } catch (e) {
      errors.push(`Row ${idx + start + 1}: ${e.message}`);
    }
  });
  return { parsed, errors };
}

export default function CountyImporter() {
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState(null);

  const handlePreview = () => {
    const { parsed, errors } = parseCsv(csvText);
    setPreview({ parsed, errors });
    setResults(null);
  };

  const handleImport = async () => {
    if (!preview?.parsed?.length) return;
    setImporting(true);
    setResults(null);
    const imported = [];
    const failed = [];

    for (const record of preview.parsed) {
      try {
        // Check if slug already exists
        const existing = await base44.entities.County.filter({ slug: record.slug });
        if (existing?.length > 0) {
          // Update existing
          await base44.entities.County.update(existing[0].id, record);
          imported.push({ slug: record.slug, action: 'updated' });
        } else {
          await base44.entities.County.create(record);
          imported.push({ slug: record.slug, action: 'created' });
        }
      } catch (e) {
        failed.push({ slug: record.slug, error: e.message });
      }
    }

    setResults({ imported, failed });
    setImporting(false);
    if (failed.length === 0) toast.success(`Imported ${imported.length} counties successfully`);
    else toast.warning(`${imported.length} succeeded, ${failed.length} failed`);
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="font-display text-xl mb-1">County Surplus Funds Importer</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Paste CSV data (with or without header row). Maps to County entity — creates new records or updates existing ones by slug.
          Expected columns: County, State, Website, Claim Type, Form Name, Form URL, Instructions URL, Deadline Rule,
          Notarization, Supporting Docs, Assignment Form, Heir/Estate Form, Lienholder Form, Mailing Address, Packet Status, Links Verified, Form Notes.
        </p>
        <Textarea
          value={csvText}
          onChange={e => setCsvText(e.target.value)}
          placeholder="Paste CSV rows here…"
          className="font-mono text-xs min-h-[200px] bg-muted/30"
        />
        <div className="flex gap-3 mt-4">
          <Button variant="outline" onClick={handlePreview} disabled={!csvText.trim()}>
            Preview ({preview ? `${preview.parsed.length} rows` : '?'})
          </Button>
          {preview?.parsed?.length > 0 && (
            <Button onClick={handleImport} disabled={importing}>
              {importing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Importing…</> : <><Upload className="w-4 h-4 mr-2" />Import {preview.parsed.length} rows</>}
            </Button>
          )}
        </div>
      </Card>

      {preview && (
        <Card className="p-6">
          <h4 className="font-semibold mb-3">Preview — {preview.parsed.length} rows parsed</h4>
          {preview.errors.length > 0 && (
            <div className="mb-4 space-y-1">
              {preview.errors.map((e, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-destructive"><AlertCircle className="w-3 h-3" />{e}</div>
              ))}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border">
                  <th className="pb-2 pr-3">Slug</th>
                  <th className="pb-2 pr-3">Name</th>
                  <th className="pb-2 pr-3">State</th>
                  <th className="pb-2 pr-3">Type</th>
                  <th className="pb-2 pr-3">Deadline</th>
                  <th className="pb-2 pr-3">Packet</th>
                  <th className="pb-2">Verified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {preview.parsed.map((r, i) => (
                  <tr key={i}>
                    <td className="py-1.5 pr-3 font-mono text-[10px] text-muted-foreground">{r.slug}</td>
                    <td className="py-1.5 pr-3 font-medium">{r.name}</td>
                    <td className="py-1.5 pr-3">{r.state}</td>
                    <td className="py-1.5 pr-3 text-muted-foreground">{r.claim_type?.replace(/_/g, ' ')}</td>
                    <td className="py-1.5 pr-3 text-muted-foreground max-w-[120px] truncate">{r.deadline_rule}</td>
                    <td className="py-1.5 pr-3">
                      <Badge variant="outline" className="text-[10px]">{r.packet_status}</Badge>
                    </td>
                    <td className="py-1.5">
                      {r.form_verified
                        ? <CheckCircle className="w-3 h-3 text-success" />
                        : <AlertCircle className="w-3 h-3 text-muted-foreground" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {results && (
        <Card className="p-6">
          <h4 className="font-semibold mb-3">Import Results</h4>
          <div className="flex gap-6 mb-4 text-sm">
            <span className="text-success font-medium">{results.imported.filter(r => r.action === 'created').length} created</span>
            <span className="text-primary font-medium">{results.imported.filter(r => r.action === 'updated').length} updated</span>
            {results.failed.length > 0 && <span className="text-destructive font-medium">{results.failed.length} failed</span>}
          </div>
          {results.failed.length > 0 && (
            <div className="space-y-1">
              {results.failed.map((f, i) => (
                <div key={i} className="text-xs text-destructive flex gap-2"><AlertCircle className="w-3 h-3 mt-0.5" /><span><b>{f.slug}:</b> {f.error}</span></div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
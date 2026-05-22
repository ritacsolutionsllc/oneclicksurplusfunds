import React, { useState, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const EXPECTED_COLUMNS = [
  { key: 'owner_name', label: 'Owner Name', required: true },
  { key: 'surplus_amount', label: 'Surplus Amount', required: true },
  { key: 'parcel_id', label: 'Parcel ID' },
  { key: 'property_addr', label: 'Property Address' },
  { key: 'sale_date', label: 'Sale Date' },
  { key: 'deadline_date', label: 'Deadline Date' },
  { key: 'surplus_type', label: 'Surplus Type' },
  { key: 'notes', label: 'Notes' },
];

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map((line) => {
    const vals = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; continue; }
      if (ch === ',' && !inQ) { vals.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    vals.push(cur.trim());
    return vals;
  });
  return { headers, rows };
}

export default function CsvImportDialog({ open, onOpenChange, counties }) {
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null);
  const [mapping, setMapping] = useState({});
  const [countyId, setCountyId] = useState('');
  const [countySlug, setCountySlug] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);

  const reset = () => {
    setFile(null);
    setParsed(null);
    setMapping({});
    setCountyId('');
    setCountySlug('');
    setResult(null);
  };

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const { headers, rows } = parseCsv(ev.target.result);
      setParsed({ headers, rows });
      // Auto-map by fuzzy match
      const auto = {};
      EXPECTED_COLUMNS.forEach((col) => {
        const match = headers.find((h) =>
          h.toLowerCase().replace(/[^a-z0-9]/g, '').includes(col.key.replace(/_/g, ''))
        );
        if (match) auto[col.key] = match;
      });
      setMapping(auto);
    };
    reader.readAsText(f);
  };

  const selectedCounty = counties.find((c) => c.id === countyId);

  const handleImport = async () => {
    if (!parsed || !countyId) return;
    const missing = EXPECTED_COLUMNS.filter((c) => c.required && !mapping[c.key]);
    if (missing.length) {
      toast.error(`Please map required columns: ${missing.map((c) => c.label).join(', ')}`);
      return;
    }

    setImporting(true);
    let success = 0;
    let failed = 0;
    const batch = [];

    for (const row of parsed.rows) {
      const headerIdx = (colKey) => {
        const csvHeader = mapping[colKey];
        if (!csvHeader) return -1;
        return parsed.headers.indexOf(csvHeader);
      };

      const ownerIdx = headerIdx('owner_name');
      const amountIdx = headerIdx('surplus_amount');
      const ownerName = ownerIdx >= 0 ? row[ownerIdx] : '';
      const rawAmount = amountIdx >= 0 ? row[amountIdx] : '';
      const amount = parseFloat(String(rawAmount).replace(/[$,]/g, ''));

      if (!ownerName) { failed++; continue; }

      const record = {
        county_id: countyId,
        county_slug: selectedCounty?.slug || '',
        owner_name: ownerName,
        surplus_amount: isNaN(amount) ? 0 : amount,
        status: 'new',
        source: `csv_import:${file.name}`,
      };

      // Optional fields
      const optionalMap = {
        parcel_id: 'parcel_id',
        property_addr: 'property_addr',
        sale_date: 'sale_date',
        deadline_date: 'deadline_date',
        surplus_type: 'surplus_type',
        notes: 'notes',
      };
      Object.entries(optionalMap).forEach(([key, field]) => {
        const idx = headerIdx(key);
        if (idx >= 0 && row[idx]) record[field] = row[idx];
      });

      batch.push(record);
    }

    // Bulk create in chunks of 50
    const CHUNK = 50;
    for (let i = 0; i < batch.length; i += CHUNK) {
      const chunk = batch.slice(i, i + CHUNK);
      await base44.entities.SurplusLead.bulkCreate(chunk);
      success += chunk.length;
    }

    setResult({ success, failed });
    setImporting(false);
    queryClient.invalidateQueries({ queryKey: ['surplus_leads'] });
    toast.success(`Imported ${success} leads successfully!`);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            Import Leads from CSV
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file with your county surplus data. Map the columns and we'll add them to your leads.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Step 1: County */}
          <div>
            <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1.5">Target County</label>
            <Select value={countyId} onValueChange={(v) => {
              setCountyId(v);
              const c = counties.find((x) => x.id === v);
              if (c) setCountySlug(c.slug);
            }}>
              <SelectTrigger><SelectValue placeholder="Select county…" /></SelectTrigger>
              <SelectContent>
                {counties.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}, {c.state}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Step 2: File */}
          <div>
            <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1.5">CSV File</label>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
            <Button variant="outline" className="w-full justify-start" onClick={() => fileRef.current?.click()}>
              <Upload className="w-4 h-4 mr-2" />
              {file ? file.name : 'Choose CSV file…'}
            </Button>
            {parsed && (
              <p className="text-xs text-muted-foreground mt-1.5">
                {parsed.headers.length} columns · {parsed.rows.length} rows detected
              </p>
            )}
          </div>

          {/* Step 3: Column mapping */}
          {parsed && (
            <div>
              <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-2">Column Mapping</label>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {EXPECTED_COLUMNS.map((col) => (
                  <div key={col.key} className="flex items-center gap-3">
                    <span className="text-sm w-36 shrink-0">
                      {col.label} {col.required && <span className="text-destructive">*</span>}
                    </span>
                    <Select value={mapping[col.key] || '_none'} onValueChange={(v) => setMapping((prev) => ({ ...prev, [col.key]: v === '_none' ? undefined : v }))}>
                      <SelectTrigger className="flex-1 h-8 text-xs">
                        <SelectValue placeholder="Skip" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_none">— Skip —</SelectItem>
                        {parsed.headers.map((h) => (
                          <SelectItem key={h} value={h}>{h}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="flex items-center gap-3 rounded-lg bg-success-soft border border-success-soft p-3">
              <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
              <div className="text-sm">
                <span className="font-medium">{result.success} leads imported.</span>
                {result.failed > 0 && <span className="text-muted-foreground ml-1">({result.failed} rows skipped)</span>}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => { reset(); onOpenChange(false); }}>Cancel</Button>
            <Button onClick={handleImport} disabled={!parsed || !countyId || importing}>
              {importing ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Upload className="w-4 h-4 mr-1.5" />}
              {importing ? 'Importing…' : `Import ${parsed?.rows?.length || 0} leads`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
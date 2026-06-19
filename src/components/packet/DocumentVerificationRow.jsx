import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { DOC_TYPE_LIST, DOCUMENT_TYPES } from '@/lib/documentTypes';
import {
  CheckCircle2, XCircle, AlertTriangle, HelpCircle, Upload,
  Eye, ChevronDown, ChevronRight, Loader2
} from 'lucide-react';

const STATUS_CONFIG = {
  missing: { label: 'Missing', icon: XCircle, color: 'text-critical', bg: 'bg-critical-soft border-critical-soft' },
  uploaded_unverified: { label: 'Uploaded — needs review', icon: AlertTriangle, color: 'text-warning', bg: 'bg-warning-soft border-warning-soft' },
  verified: { label: 'Verified', icon: CheckCircle2, color: 'text-success', bg: 'bg-success-soft border-success-soft' },
  flagged: { label: 'Flagged', icon: AlertTriangle, color: 'text-critical', bg: 'bg-critical-soft border-critical-soft' },
  not_applicable: { label: 'N/A', icon: HelpCircle, color: 'text-muted-foreground', bg: 'bg-muted border-border' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'text-critical', bg: 'bg-critical-soft border-critical-soft' },
};

const CONFIDENCE_COLORS = {
  high: 'text-success bg-success-soft',
  medium: 'text-warning bg-warning-soft',
  low: 'text-critical bg-critical-soft',
  unknown: 'text-muted-foreground bg-muted',
};

export default function DocumentVerificationRow({ row, isAdmin, onDocumentUpdated, onUploadClick }) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);

  const cfg = STATUS_CONFIG[row.status] || STATUS_CONFIG.missing;
  const Icon = cfg.icon;
  const docTypeCfg = row.docType ? DOCUMENT_TYPES[row.docType] : null;

  const handleVerify = async (docId, newStatus) => {
    setSaving(true);
    await base44.entities.ClaimDocument.update(docId, { verification_status: newStatus });
    setSaving(false);
    if (onDocumentUpdated) onDocumentUpdated();
  };

  const handleReclassify = async (docId, newType) => {
    await base44.entities.ClaimDocument.update(docId, { document_type: newType });
    if (onDocumentUpdated) onDocumentUpdated();
  };

  const bestUpload = row.bestUpload;
  const ef = bestUpload?.extracted_fields || {};

  return (
    <div className={`rounded-lg border ${cfg.bg} transition-all`}>
      {/* Row header */}
      <div className="flex items-center gap-3 p-3 flex-wrap">
        <Icon className={`w-4 h-4 flex-shrink-0 ${cfg.color}`} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-foreground">{row.doc}</span>
            {row.conditional && (
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 text-warning border-warning">conditional</Badge>
            )}
            {docTypeCfg?.critical && (
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 text-critical border-critical">review required</Badge>
            )}
          </div>
          {row.why && (
            <div className="text-xs text-muted-foreground mt-0.5 flex items-start gap-1">
              <HelpCircle className="w-3 h-3 flex-shrink-0 mt-0.5" />
              {row.why}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          {/* Confidence badge */}
          {bestUpload?.ocr_confidence && bestUpload.ocr_confidence !== 'unknown' && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${CONFIDENCE_COLORS[bestUpload.ocr_confidence]}`}>
              {bestUpload.ocr_confidence} confidence
            </span>
          )}

          {/* Status badge */}
          <Badge className={`${cfg.bg} ${cfg.color} border text-[10px] px-2 py-0.5`}>
            {cfg.label}
          </Badge>

          {/* Upload count */}
          {row.uploads?.length > 0 && (
            <span className="text-xs text-muted-foreground">{row.uploads.length} file{row.uploads.length > 1 ? 's' : ''}</span>
          )}

          {/* Actions */}
          {row.status === 'missing' && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onUploadClick && onUploadClick(row.docType)}>
              <Upload className="w-3 h-3 mr-1" /> Upload
            </Button>
          )}

          {row.uploads?.length > 0 && (
            <button
              onClick={() => setExpanded(e => !e)}
              className="p-1 rounded hover:bg-black/5 text-muted-foreground"
            >
              {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Expanded — OCR extraction summary + review actions */}
      {expanded && bestUpload && (
        <div className="border-t border-border/50 px-4 pb-4 pt-3 space-y-4">
          {/* OCR summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
            <ExtractedField label="Suggested type" value={bestUpload.document_type_suggested ? DOC_TYPE_LIST.find(d => d.value === bestUpload.document_type_suggested)?.label : '—'} />
            <ExtractedField label="Name found" value={ef.full_name} />
            <ExtractedField label="Parcel number" value={ef.parcel_number} />
            <ExtractedField label="Document date" value={ef.document_date} />
            <ExtractedField label="Notary detected" value={ef.notary_detected === true ? 'Yes' : ef.notary_detected === false ? 'No' : null} highlight={ef.notary_detected} />
            <ExtractedField label="Signature detected" value={ef.signatures_detected === true ? 'Yes' : ef.signatures_detected === false ? 'No' : null} />
            {ef.lien_amount && <ExtractedField label="Amount found" value={ef.lien_amount} />}
            {ef.entity_name && <ExtractedField label="Entity name" value={ef.entity_name} />}
          </div>

          {/* OCR flags */}
          {bestUpload.ocr_flags?.length > 0 && (
            <div className="space-y-1">
              {bestUpload.ocr_flags.map((flag, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs text-warning">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  {flag}
                </div>
              ))}
            </div>
          )}

          {/* Reclassify */}
          {isAdmin && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground shrink-0">Reclassify:</span>
              <Select
                value={bestUpload.document_type || ''}
                onValueChange={v => handleReclassify(bestUpload.id, v)}
              >
                <SelectTrigger className="h-7 text-xs flex-1">
                  <SelectValue placeholder="Override type…" />
                </SelectTrigger>
                <SelectContent>
                  {DOC_TYPE_LIST.map(dt => (
                    <SelectItem key={dt.value} value={dt.value} className="text-xs">{dt.icon} {dt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Review actions */}
          {isAdmin && row.status !== 'verified' && row.status !== 'rejected' && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs border-success text-success hover:bg-success-soft"
                disabled={saving}
                onClick={() => handleVerify(bestUpload.id, 'verified')}
              >
                {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3 mr-1" />}
                Mark verified
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs border-critical text-critical hover:bg-critical-soft"
                disabled={saving}
                onClick={() => handleVerify(bestUpload.id, 'rejected')}
              >
                <XCircle className="w-3 h-3 mr-1" /> Reject
              </Button>
              {bestUpload?.file_url && (
                <a href={bestUpload.file_url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="ghost" className="h-7 text-xs">
                    <Eye className="w-3 h-3 mr-1" /> View file
                  </Button>
                </a>
              )}
            </div>
          )}

          {row.status === 'verified' && (
            <div className="flex items-center gap-1.5 text-xs text-success">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Document verified
              {bestUpload?.reviewed_by && <span className="text-muted-foreground">by {bestUpload.reviewed_by}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ExtractedField({ label, value, highlight }) {
  if (!value && value !== false) return null;
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className={`font-medium text-right ${highlight ? 'text-success' : 'text-foreground'}`}>{value}</span>
    </div>
  );
}
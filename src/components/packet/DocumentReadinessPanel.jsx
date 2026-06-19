import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { computeDocumentReadiness, computeReadinessSummary } from '@/lib/documentTypes';
import DocumentUploadCenter from '@/components/packet/DocumentUploadCenter';
import DocumentVerificationRow from '@/components/packet/DocumentVerificationRow';
import {
  CheckCircle2, AlertTriangle, XCircle, Upload, RefreshCw,
  ShieldCheck, FileSearch, ChevronDown, ChevronRight
} from 'lucide-react';

const READINESS_CONFIG = {
  ready: { label: 'Ready for packet generation', color: 'bg-success-soft text-success border-success-soft', icon: ShieldCheck },
  mostly_ready: { label: 'Mostly ready — some items need review', color: 'bg-warning-soft text-warning border-warning-soft', icon: AlertTriangle },
  not_ready: { label: 'Not ready — required documents missing', color: 'bg-critical-soft text-critical border-critical-soft', icon: XCircle },
};

export default function DocumentReadinessPanel({
  county, checklist, claimantRole, claimId, sessionId,
  userIsAdmin, onReadinessChange,
}) {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploader, setShowUploader] = useState(false);
  const [uploadTargetType, setUploadTargetType] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchUploads = useCallback(async () => {
    setLoading(true);
    try {
      const filters = {};
      if (claimId) filters.claim_id = claimId;
      else if (sessionId) filters.packet_session_id = sessionId;
      else if (county?.slug) filters.county_slug = county.slug;

      const docs = Object.keys(filters).length
        ? await base44.entities.ClaimDocument.filter(filters, '-created_date', 100)
        : [];
      setUploads(docs);
    } catch (e) {
      setUploads([]);
    }
    setLoading(false);
  }, [claimId, sessionId, county?.slug]);

  useEffect(() => { fetchUploads(); }, [fetchUploads, refreshKey]);

  const readinessRows = computeDocumentReadiness(checklist, uploads);
  const summary = computeReadinessSummary(readinessRows);
  const readinessCfg = READINESS_CONFIG[summary.badge] || READINESS_CONFIG.not_ready;
  const ReadinessIcon = readinessCfg.icon;

  useEffect(() => {
    if (onReadinessChange) onReadinessChange(summary);
  }, [summary.badge, summary.missing, summary.flagged]);

  const handleUploadClick = (docType) => {
    setUploadTargetType(docType);
    setShowUploader(true);
  };

  const handleDocumentUploaded = () => {
    setTimeout(() => setRefreshKey(k => k + 1), 2000); // wait for OCR to complete
  };

  return (
    <div className="space-y-4">
      {/* Readiness summary banner */}
      <div className={`rounded-lg border px-4 py-3 ${readinessCfg.color}`}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <ReadinessIcon className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm font-semibold">{readinessCfg.label}</span>
          </div>
          <div className="flex items-center gap-3 text-xs flex-wrap">
            <SummaryChip icon={<CheckCircle2 className="w-3.5 h-3.5 text-success" />} count={summary.verified} label="Verified" />
            <SummaryChip icon={<AlertTriangle className="w-3.5 h-3.5 text-warning" />} count={summary.uploaded} label="Needs review" />
            <SummaryChip icon={<XCircle className="w-3.5 h-3.5 text-critical" />} count={summary.missing} label="Missing" />
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1 bg-black/10 rounded-full h-1.5">
            <div
              className="h-full rounded-full bg-current transition-all"
              style={{ width: `${summary.total > 0 ? Math.round(((summary.verified + summary.uploaded) / summary.total) * 100) : 0}%` }}
            />
          </div>
          <span className="text-xs font-medium">
            {summary.verified + summary.uploaded} of {summary.total} uploaded
          </span>
        </div>
      </div>

      {/* Upload section toggle */}
      <button
        onClick={() => setShowUploader(v => !v)}
        className="w-full flex items-center justify-between rounded-lg border border-border bg-muted/20 px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4" />
          Upload Documents
          {uploads.length > 0 && (
            <Badge variant="secondary" className="text-[10px]">{uploads.length} uploaded</Badge>
          )}
        </div>
        {showUploader ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>

      {showUploader && (
        <Card className="p-4">
          <DocumentUploadCenter
            county={county}
            claimantRole={claimantRole}
            claimId={claimId}
            sessionId={sessionId}
            initialDocType={uploadTargetType}
            onDocumentUploaded={handleDocumentUploaded}
          />
        </Card>
      )}

      {/* Per-requirement rows */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileSearch className="w-4 h-4 text-primary" />
            Document Checklist
            <Badge variant="secondary" className="text-[10px]">{readinessRows.length} required</Badge>
          </div>
          <button
            onClick={() => setRefreshKey(k => k + 1)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {readinessRows.map((row, i) => (
          <DocumentVerificationRow
            key={i}
            row={row}
            isAdmin={userIsAdmin}
            onDocumentUpdated={() => setRefreshKey(k => k + 1)}
            onUploadClick={handleUploadClick}
          />
        ))}

        {readinessRows.length === 0 && (
          <div className="text-center py-8 text-sm text-muted-foreground">
            No document requirements found. Generate a packet to see your checklist.
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryChip({ icon, count, label }) {
  return (
    <div className="flex items-center gap-1">
      {icon}
      <span className="font-semibold">{count}</span>
      <span className="opacity-75">{label}</span>
    </div>
  );
}
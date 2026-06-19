import React, { useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { DOC_TYPE_LIST } from '@/lib/documentTypes';
import {
  Upload, X, FileText, Image, CheckCircle2, Loader2, AlertTriangle,
  Eye, RotateCcw, Lightbulb, Camera
} from 'lucide-react';

const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/tiff', 'image/heic', 'image/webp'];
const ACCEPTED_EXT = '.pdf,.jpg,.jpeg,.png,.tiff,.tif,.heic,.webp';
const MAX_SIZE_MB = 25;

function FileIcon({ fileType }) {
  if (fileType?.startsWith('image/')) return <Image className="w-5 h-5 text-primary" />;
  return <FileText className="w-5 h-5 text-primary" />;
}

function UploadStatusBadge({ status }) {
  const cfg = {
    pending: { label: 'Pending upload', color: 'bg-muted text-muted-foreground' },
    uploading: { label: 'Uploading…', color: 'bg-info-soft text-info' },
    queued_for_ocr: { label: 'Processing…', color: 'bg-info-soft text-info' },
    ocr_complete: { label: 'Analyzed', color: 'bg-success-soft text-success' },
    ocr_failed: { label: 'Analysis failed', color: 'bg-warning-soft text-warning' },
    error: { label: 'Upload failed', color: 'bg-critical-soft text-critical' },
  };
  const c = cfg[status] || cfg.pending;
  return <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${c.color}`}>{c.label}</span>;
}

export default function DocumentUploadCenter({
  county, claimantRole, claimId, sessionId,
  onDocumentUploaded,
}) {
  const [files, setFiles] = useState([]); // { file, preview, docType, status, error, recordId }
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef();

  const addFiles = useCallback((newFiles) => {
    const valid = Array.from(newFiles).filter(f => {
      if (f.size > MAX_SIZE_MB * 1024 * 1024) return false;
      return ACCEPTED_TYPES.includes(f.type) || f.name.match(/\.(pdf|jpg|jpeg|png|tiff?|heic|webp)$/i);
    });
    const entries = valid.map(f => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file: f,
      preview: f.type.startsWith('image/') ? URL.createObjectURL(f) : null,
      docType: '',
      status: 'pending',
      error: null,
      recordId: null,
    }));
    setFiles(prev => [...prev, ...entries]);
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  const handleFileInput = (e) => addFiles(e.target.files);

  const removeFile = (id) => setFiles(prev => prev.filter(f => f.id !== id));

  const setDocType = (id, type) => setFiles(prev => prev.map(f => f.id === id ? { ...f, docType: type } : f));

  const uploadFile = async (entry) => {
    setFiles(prev => prev.map(f => f.id === entry.id ? { ...f, status: 'uploading' } : f));
    try {
      // Upload file
      const { file_url } = await base44.integrations.Core.UploadFile({ file: entry.file });

      // Create ClaimDocument record
      const record = await base44.entities.ClaimDocument.create({
        file_url,
        file_name: entry.file.name,
        file_type: entry.file.type,
        file_size: entry.file.size,
        document_type: entry.docType || null,
        ocr_status: 'uploaded',
        verification_status: 'uploaded_unverified',
        county_slug: county?.slug,
        county_name: county?.name,
        state: county?.state,
        claimant_role: claimantRole,
        claim_id: claimId || null,
        packet_session_id: sessionId || null,
        uploader_email: '',
      });

      setFiles(prev => prev.map(f => f.id === entry.id ? { ...f, status: 'queued_for_ocr', recordId: record.id } : f));

      // Trigger OCR async
      base44.functions.invoke('ocrDocument', {
        document_id: record.id,
        file_url,
        file_name: entry.file.name,
        document_type_hint: entry.docType || null,
      }).then(() => {
        setFiles(prev => prev.map(f => f.id === entry.id ? { ...f, status: 'ocr_complete' } : f));
        if (onDocumentUploaded) onDocumentUploaded(record.id);
      }).catch(() => {
        setFiles(prev => prev.map(f => f.id === entry.id ? { ...f, status: 'ocr_failed' } : f));
        if (onDocumentUploaded) onDocumentUploaded(record.id);
      });

    } catch (err) {
      setFiles(prev => prev.map(f => f.id === entry.id ? { ...f, status: 'error', error: err.message } : f));
    }
  };

  const uploadAll = () => {
    files.filter(f => f.status === 'pending').forEach(uploadFile);
  };

  const pendingCount = files.filter(f => f.status === 'pending').length;
  const processingCount = files.filter(f => ['uploading', 'queued_for_ocr'].includes(f.status)).length;

  return (
    <div className="space-y-4">
      {/* Upload tips */}
      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
        <Lightbulb className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-accent" />
        <span>
          <strong className="text-foreground">Upload tips:</strong> Use clear, well-lit images with straight text. Avoid glare and shadows. Upload one document type per file. Readable PDFs give the best results.
          <span className="ml-2 text-muted-foreground/60">Supports PDF, JPG, PNG, TIFF, HEIC · Max {MAX_SIZE_MB}MB each.</span>
        </span>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative rounded-xl border-2 border-dashed transition-colors cursor-pointer p-8 text-center ${
          dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-muted/20'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_EXT}
          onChange={handleFileInput}
          className="hidden"
        />
        <Upload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
        <div className="text-sm font-medium text-foreground">Drop files here or click to browse</div>
        <div className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG, TIFF, HEIC · Up to {MAX_SIZE_MB}MB each</div>
        <div className="flex items-center justify-center gap-1.5 mt-3 text-xs text-muted-foreground">
          <Camera className="w-3.5 h-3.5" />
          Mobile: use your camera to capture documents
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-3">
          {files.map(entry => (
            <Card key={entry.id} className="p-4">
              <div className="flex items-start gap-3">
                {/* Preview thumbnail */}
                <div className="w-12 h-12 rounded-md border border-border overflow-hidden flex-shrink-0 bg-muted/30 flex items-center justify-center">
                  {entry.preview
                    ? <img src={entry.preview} alt="" className="w-full h-full object-cover" />
                    : <FileIcon fileType={entry.file?.type} />
                  }
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground truncate max-w-xs">{entry.file?.name}</span>
                    <UploadStatusBadge status={entry.status} />
                    {entry.file?.size && (
                      <span className="text-[10px] text-muted-foreground">{(entry.file.size / 1024).toFixed(0)}KB</span>
                    )}
                  </div>

                  {/* Doc type selector */}
                  {['pending', 'error'].includes(entry.status) && (
                    <Select value={entry.docType} onValueChange={v => setDocType(entry.id, v)}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Select document type…" />
                      </SelectTrigger>
                      <SelectContent>
                        {DOC_TYPE_LIST.map(dt => (
                          <SelectItem key={dt.value} value={dt.value} className="text-xs">
                            {dt.icon} {dt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {/* Error message */}
                  {entry.error && (
                    <div className="text-xs text-critical flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> {entry.error}
                    </div>
                  )}

                  {/* Processing indicator */}
                  {['uploading', 'queued_for_ocr'].includes(entry.status) && (
                    <div className="flex items-center gap-1.5 text-xs text-info">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {entry.status === 'uploading' ? 'Uploading file…' : 'Running document analysis…'}
                    </div>
                  )}

                  {entry.status === 'ocr_complete' && (
                    <div className="flex items-center gap-1.5 text-xs text-success">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded and analyzed — review results below
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  {entry.status === 'pending' && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => uploadFile(entry)}>
                      <Upload className="w-3 h-3 mr-1" /> Upload
                    </Button>
                  )}
                  {entry.status === 'error' && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => uploadFile(entry)}>
                      <RotateCcw className="w-3 h-3 mr-1" /> Retry
                    </Button>
                  )}
                  {['pending', 'error'].includes(entry.status) && (
                    <button onClick={() => removeFile(entry.id)} className="p-1.5 rounded hover:bg-muted/50 text-muted-foreground hover:text-foreground">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}

          {/* Bulk upload action */}
          {pendingCount > 0 && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-muted-foreground">{pendingCount} file{pendingCount > 1 ? 's' : ''} ready to upload</span>
              <Button size="sm" onClick={uploadAll} disabled={processingCount > 0}>
                {processingCount > 0
                  ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Processing…</>
                  : <><Upload className="w-3.5 h-3.5 mr-1.5" /> Upload All ({pendingCount})</>
                }
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
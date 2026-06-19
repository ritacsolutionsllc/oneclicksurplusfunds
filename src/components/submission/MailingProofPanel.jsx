import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import MobileSelect from '@/components/common/MobileSelect';
import { PROOF_TYPE_LABELS } from '@/lib/submissionEnums';
import { Upload, CheckCircle2, FileText, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const PROOF_OPTIONS = Object.entries(PROOF_TYPE_LABELS).map(([value, label]) => ({ value, label }));

export default function MailingProofPanel({ packet }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ proof_type: 'usps_acceptance_receipt', file: null });

  const { data: proofs = [] } = useQuery({
    queryKey: ['mailing_proofs', packet?.id],
    queryFn: () => base44.entities.MailingProof.filter({ submission_packet_id: packet.id }, '-created_date', 50),
    enabled: !!packet?.id,
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id }) => base44.entities.MailingProof.update(id, {
      verified: true,
      verified_by: user?.email,
      verified_at: new Date().toISOString(),
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['mailing_proofs', packet.id] }); toast.success('Proof verified'); },
  });

  const uploadProof = async () => {
    if (!form.file) { toast.error('Select a file first'); return; }
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: form.file });
      await base44.entities.MailingProof.create({
        submission_packet_id: packet.id,
        claim_id: packet.claim_id,
        proof_type: form.proof_type,
        file_url,
        file_name: form.file.name,
        file_type: form.file.type,
        uploaded_at: new Date().toISOString(),
        uploaded_by: user?.email,
        verified: false,
      });
      qc.invalidateQueries({ queryKey: ['mailing_proofs', packet.id] });
      setShowForm(false);
      setForm({ proof_type: 'usps_acceptance_receipt', file: null });
      toast.success('Proof uploaded');
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Mailing Proof Files ({proofs.length})</h4>
        <Button size="sm" variant="outline" onClick={() => setShowForm(v => !v)}><Plus className="w-3.5 h-3.5 mr-1" /> Add Proof</Button>
      </div>

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Proof Type</Label>
              <div className="mt-1">
                <MobileSelect value={form.proof_type} onValueChange={v => setForm(f => ({ ...f, proof_type: v }))} label="Proof Type" options={PROOF_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">File</Label>
              <Input type="file" className="mt-1" onChange={e => setForm(f => ({ ...f, file: e.target.files[0] }))} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={uploadProof} disabled={uploading}><Upload className="w-3.5 h-3.5 mr-1" />{uploading ? 'Uploading…' : 'Upload'}</Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {proofs.length === 0 ? (
        <div className="py-4 text-center text-muted-foreground text-sm italic">No proof files uploaded yet.</div>
      ) : (
        <div className="space-y-2">
          {proofs.map(p => (
            <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border bg-card">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{p.file_name || PROOF_TYPE_LABELS[p.proof_type]}</div>
                  <div className="text-xs text-muted-foreground">
                    {PROOF_TYPE_LABELS[p.proof_type]}
                    {p.uploaded_at && ` · ${format(new Date(p.uploaded_at), 'MMM d, yyyy')}`}
                    {p.uploaded_by && ` · ${p.uploaded_by}`}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {p.verified ? (
                  <span className="text-[10px] font-semibold text-success bg-success-soft px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => verifyMutation.mutate({ id: p.id })}>
                    Verify
                  </Button>
                )}
                {p.file_url && (
                  <a href={p.file_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline">View</a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
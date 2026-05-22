import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, formatCurrency } from '@/lib/plan';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ChevronLeft, Search, Phone, FileText, Send, Plus, CheckCircle2, Lock, Download, Link as LinkIcon, PenLine } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import ProBadge from '@/components/common/ProBadge';
import { trackEvent, EVENTS } from '@/lib/analytics';
import SendForSignatureDialog from '@/components/claim/SendForSignatureDialog';
import ProfitCalculator from '@/components/claim/ProfitCalculator';
import ClaimProgressBar from '@/components/claim/ClaimProgressBar';
import ClaimOsintLookup from '@/components/claim/ClaimOsintLookup';
import ClaimInternalNotes from '@/components/claim/ClaimInternalNotes';

const RESEARCH_STEPS = [
  'Pull official surplus list / verify amount',
  'Confirm parcel & property address',
  'Run owner OSINT (name, address, phone, email)',
  'Identify heirs / lienholders if applicable',
  'Document research findings in notes',
];

export default function ClaimDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);

  const { data: claim, isLoading } = useQuery({
    queryKey: ['claim', id],
    queryFn: async () => {
      const list = await base44.entities.Claim.filter({ id });
      return list[0] || null;
    },
  });

  const { data: contactLogs = [] } = useQuery({
    queryKey: ['contact_logs', id],
    queryFn: () => base44.entities.ContactLog.filter({ claim_id: id }, '-created_date'),
    enabled: !!id,
  });

  const { data: agreements = [] } = useQuery({
    queryKey: ['agreements', id],
    queryFn: () => base44.entities.Agreement.filter({ claim_id: id }, '-created_date'),
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (data) => base44.entities.Claim.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim', id] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      toast.success('Saved');
    },
  });

  if (isLoading) return <div className="max-w-5xl mx-auto px-6 py-16 text-muted-foreground">Loading claim…</div>;
  if (!claim) return (
    <div className="max-w-5xl mx-auto px-6 py-16">
      <h1 className="font-display text-3xl">Claim not found</h1>
      <Link to="/workspace"><Button variant="link" className="px-0 mt-4">← Back to workspace</Button></Link>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 animate-fade-in">
      <Link to="/workspace" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6">
        <ChevronLeft className="w-4 h-4" /> Back to workspace
      </Link>

      <div className="flex items-start justify-between gap-6 flex-wrap mb-2">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Claim</div>
          <h1 className="font-display text-4xl mt-2 leading-tight">{claim.owner_name || 'Untitled'}</h1>
          <p className="text-muted-foreground mt-2">{claim.county_name}, {claim.state}</p>
        </div>
        <div className="text-right">
          <div className="font-display text-3xl">{formatCurrency(claim.amount)}</div>
          <Select value={claim.status} onValueChange={(v) => {
            trackEvent(EVENTS.CLAIM_STATUS_CHANGED, { claim_id: id, from_status: claim.status, to_status: v, via: 'detail_select' });
            updateMutation.mutate({ status: v });
          }}>
            <SelectTrigger className="w-40 mt-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="in_progress">In progress</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-8">
        <ClaimProgressBar claim={claim} agreements={agreements} />
      </div>

      <Tabs defaultValue="research" className="mt-8">
        <TabsList className="grid grid-cols-4 w-full max-w-2xl">
          <TabsTrigger value="research"><Search className="w-3.5 h-3.5 mr-1.5" /> Research</TabsTrigger>
          <TabsTrigger value="contact"><Phone className="w-3.5 h-3.5 mr-1.5" /> Contact</TabsTrigger>
          <TabsTrigger value="documents"><FileText className="w-3.5 h-3.5 mr-1.5" /> Documents</TabsTrigger>
          <TabsTrigger value="submission"><Send className="w-3.5 h-3.5 mr-1.5" /> Submission</TabsTrigger>
        </TabsList>

        <TabsContent value="research" className="mt-6 space-y-6">
          <ClaimOsintLookup claim={claim} userIsPro={userIsPro} />

          <Card className="p-6">
            <h3 className="font-display text-xl mb-4">Research checklist</h3>
            <ul className="space-y-2.5">
              {RESEARCH_STEPS.map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-muted-foreground/40 mt-0.5 flex-shrink-0" />
                  <span className="text-foreground/90">{step}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-xl mb-4">Property details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Property address" value={claim.property_addr} onSave={(v) => updateMutation.mutate({ property_addr: v })} />
              <Field label="Parcel ID" value={claim.parcel_id} onSave={(v) => updateMutation.mutate({ parcel_id: v })} />
            </div>
            <div className="mt-4">
              <Label>Research notes</Label>
              <Textarea
                className="mt-1.5"
                rows={4}
                defaultValue={claim.notes || ''}
                onBlur={(e) => e.target.value !== (claim.notes || '') && updateMutation.mutate({ notes: e.target.value })}
                placeholder="OSINT findings, owner status, heirs, lienholders…"
              />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="mt-6 space-y-6">
          <ClaimInternalNotes claim={claim} />
          <ContactSection claimId={id} logs={contactLogs} />
        </TabsContent>

        <TabsContent value="documents" className="mt-6 space-y-6">
          <ProfitCalculator surplusAmount={claim.amount} />
          <DocumentsSection claimId={id} agreements={agreements} userIsPro={userIsPro} />
          <GeneratePdfCard claimId={id} ownerName={claim.owner_name} userIsPro={userIsPro} />
        </TabsContent>

        <TabsContent value="submission" className="mt-6 space-y-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-display text-xl">Submission details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Filed date" type="date" value={claim.filed_date} onSave={(v) => updateMutation.mutate({ filed_date: v })} />
              <Field label="Deadline" type="date" value={claim.deadline_date} onSave={(v) => updateMutation.mutate({ deadline_date: v })} />
              <Field label="Court case #" value={claim.court_case_num} onSave={(v) => updateMutation.mutate({ court_case_num: v })} />
              <Field label="Paid date" type="date" value={claim.paid_date} onSave={(v) => updateMutation.mutate({ paid_date: v })} />
              <Field label="Paid amount" type="number" value={claim.paid_amount} onSave={(v) => updateMutation.mutate({ paid_amount: v ? parseFloat(v) : null })} />
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Field({ label, value, type = 'text', onSave }) {
  const [local, setLocal] = useState(value ?? '');
  React.useEffect(() => { setLocal(value ?? ''); }, [value]);
  return (
    <div>
      <Label>{label}</Label>
      <Input
        type={type}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => { if ((local || '') !== (value || '')) onSave(local); }}
        className="mt-1.5"
      />
    </div>
  );
}

function ContactSection({ claimId, logs }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ channel: 'phone', direction: 'outbound', status: 'attempted', notes: '', duration: '' });

  const addMutation = useMutation({
    mutationFn: (data) => base44.entities.ContactLog.create({
      ...data,
      claim_id: claimId,
      duration: data.duration ? parseInt(data.duration, 10) : null,
    }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['contact_logs', claimId] });
      trackEvent(EVENTS.CONTACT_LOGGED, {
        claim_id: claimId,
        channel: form.channel,
        direction: form.direction,
        status: form.status,
      });
      setForm({ channel: 'phone', direction: 'outbound', status: 'attempted', notes: '', duration: '' });
      toast.success('Contact logged');
    },
  });

  return (
    <>
      <Card className="p-6">
        <h3 className="font-display text-xl mb-4">Log a contact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label>Channel</Label>
            <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="phone">Phone</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="mail">Mail</SelectItem>
                <SelectItem value="in_person">In person</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Direction</Label>
            <Select value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v })}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="outbound">Outbound</SelectItem>
                <SelectItem value="inbound">Inbound</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="attempted">Attempted</SelectItem>
                <SelectItem value="connected">Connected</SelectItem>
                <SelectItem value="voicemail">Voicemail</SelectItem>
                <SelectItem value="no_answer">No answer</SelectItem>
                <SelectItem value="replied">Replied</SelectItem>
                <SelectItem value="bounced">Bounced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-3">
          <Label>Notes</Label>
          <Textarea className="mt-1.5" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Conversation summary, next steps…" />
        </div>
        <div className="mt-3 flex items-end gap-3">
          <div className="flex-1 max-w-xs">
            <Label>Duration (seconds)</Label>
            <Input type="number" className="mt-1.5" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
          </div>
          <Button onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending}>
            <Plus className="w-4 h-4 mr-1.5" /> Log contact
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-3 bg-muted/30 border-b border-border text-sm font-medium">History ({logs.length})</div>
        {logs.length === 0 ? (
          <div className="px-5 py-10 text-center text-muted-foreground italic text-sm">No contacts logged yet.</div>
        ) : (
          <div className="divide-y divide-border">
            {logs.map((l) => (
              <div key={l.id} className="px-5 py-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-muted">{l.channel}</span>
                    <span className="text-muted-foreground">{l.direction}</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground">{l.status}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {l.created_date ? format(new Date(l.created_date), 'MMM d, yyyy h:mm a') : ''}
                  </div>
                </div>
                {l.notes && <div className="text-sm text-foreground/90 mt-2">{l.notes}</div>}
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

function DocumentsSection({ claimId, agreements, userIsPro }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ type: 'fee_agreement', fee_percent: '', fee_amount: '', status: 'draft' });

  const addMutation = useMutation({
    mutationFn: (data) => base44.entities.Agreement.create({
      ...data,
      claim_id: claimId,
      fee_percent: data.fee_percent ? parseFloat(data.fee_percent) : null,
      fee_amount: data.fee_amount ? parseFloat(data.fee_amount) : null,
    }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['agreements', claimId] });
      trackEvent(EVENTS.AGREEMENT_CREATED, {
        claim_id: claimId,
        agreement_id: created?.id || null,
        type: form.type,
        status: form.status,
      });
      setForm({ type: 'fee_agreement', fee_percent: '', fee_amount: '', status: 'draft' });
      toast.success('Agreement added');
    },
  });

  if (!userIsPro) {
    return (
      <Card className="p-10 text-center">
        <Lock className="w-7 h-7 mx-auto text-muted-foreground" />
        <h3 className="font-display text-xl mt-4">Agreements are a Pro feature <ProBadge className="ml-2" /></h3>
        <p className="text-muted-foreground mt-2 max-w-md mx-auto">Pro unlocks fee agreements, assignment contracts, and full document tracking per claim.</p>
        <Link to="/upgrade"><Button className="mt-5">See Pro plans</Button></Link>
      </Card>
    );
  }

  return (
    <>
      <Card className="p-6">
        <h3 className="font-display text-xl mb-4">Add agreement</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <Label>Type</Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fee_agreement">Fee agreement</SelectItem>
                <SelectItem value="assignment">Assignment</SelectItem>
                <SelectItem value="poa">Power of attorney</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Fee %</Label>
            <Input type="number" step="0.01" className="mt-1.5" value={form.fee_percent} onChange={(e) => setForm({ ...form, fee_percent: e.target.value })} />
          </div>
          <div>
            <Label>Fee $</Label>
            <Input type="number" step="0.01" className="mt-1.5" value={form.fee_amount} onChange={(e) => setForm({ ...form, fee_amount: e.target.value })} />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="signed">Signed</SelectItem>
                <SelectItem value="void">Void</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button className="mt-4" onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending}>
          <Plus className="w-4 h-4 mr-1.5" /> Add agreement
        </Button>
      </Card>

      <Card className="overflow-hidden mb-6">
        <div className="px-5 py-3 bg-muted/30 border-b border-border text-sm font-medium">Agreements ({agreements.length})</div>
        {agreements.length === 0 ? (
          <div className="px-5 py-10 text-center text-muted-foreground italic text-sm">No agreements yet.</div>
        ) : (
          <div className="divide-y divide-border">
            {agreements.map((a) => (
              <AgreementRow key={a.id} agreement={a} />
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

function AgreementRow({ agreement: a }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [showSig, setShowSig] = useState(false);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);

  const signLink = a.sign_token ? `${window.location.origin}/sign/${a.sign_token}` : null;

  const sendForSignature = async ({ recipient_email, recipient_name }) => {
    setBusy(true);
    try {
      const token = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '');
      await base44.entities.Agreement.update(a.id, {
        sign_token: token,
        status: 'sent',
        sent_at: new Date().toISOString(),
        recipient_email,
        recipient_name,
        reminder_sent_at: null,
      });
      const link = `${window.location.origin}/sign/${token}`;
      await navigator.clipboard.writeText(link).catch(() => {});
      trackEvent(EVENTS.AGREEMENT_SENT_FOR_SIGNATURE, {
        claim_id: a.claim_id,
        agreement_id: a.id,
        type: a.type,
      });
      toast.success('Sign link copied. A reminder will auto-send in 48h if unsigned.');
      setSendDialogOpen(false);
      qc.invalidateQueries({ queryKey: ['agreements', a.claim_id] });
    } catch {
      toast.error('Could not create sign link');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!signLink) return;
    await navigator.clipboard.writeText(signLink).catch(() => {});
    toast.success('Link copied');
  };

  return (
    <div className="px-5 py-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="font-medium capitalize">{a.type.replace('_', ' ')}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {a.fee_percent != null && `${a.fee_percent}%`}
            {a.fee_amount != null && ` · ${formatCurrency(a.fee_amount)}`}
            {a.signed_at && ` · signed ${format(new Date(a.signed_at), 'MMM d, yyyy')}${a.signer_name ? ' by ' + a.signer_name : ''}`}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full ${a.status === 'signed' ? 'bg-green-100 text-green-800' : 'bg-muted'}`}>{a.status}</span>
          {a.status === 'signed' && a.signature_data_url && (
            <Button size="sm" variant="outline" onClick={() => setShowSig((s) => !s)}>
              <PenLine className="w-3.5 h-3.5 mr-1.5" /> {showSig ? 'Hide' : 'View'} signature
            </Button>
          )}
          {a.status !== 'signed' && !a.sign_token && (
            <Button size="sm" onClick={() => setSendDialogOpen(true)} disabled={busy}>
              <Send className="w-3.5 h-3.5 mr-1.5" /> Send for signature
            </Button>
          )}
          {a.status !== 'signed' && a.sign_token && (
            <Button size="sm" variant="outline" onClick={copyLink}>
              <LinkIcon className="w-3.5 h-3.5 mr-1.5" /> Copy sign link
            </Button>
          )}
        </div>
      </div>
      {a.recipient_email && a.status === 'sent' && (
        <div className="text-xs text-muted-foreground mt-2">
          Sent to {a.recipient_email}
          {a.reminder_sent_at && ` · reminder sent ${format(new Date(a.reminder_sent_at), 'MMM d')}`}
        </div>
      )}
      {showSig && a.signature_data_url && (
        <div className="mt-3 rounded-md border border-border bg-card p-3 inline-block">
          <img src={a.signature_data_url} alt="Signature" className="max-h-24" />
        </div>
      )}
      <SendForSignatureDialog
        open={sendDialogOpen}
        onOpenChange={setSendDialogOpen}
        onConfirm={sendForSignature}
        isPending={busy}
      />
    </div>
  );
}

function GeneratePdfCard({ claimId, ownerName, userIsPro }) {
  const [busy, setBusy] = useState(false);

  const handleGenerate = async () => {
    if (!userIsPro) {
      toast.error('PDF generation is a Pro feature.');
      return;
    }
    setBusy(true);
    try {
      const res = await base44.functions.invoke('generateClaimAgreementPdf', { claim_id: claimId }, { responseType: 'blob' });
      const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: 'application/pdf' });
      const safeName = (ownerName || 'claim').replace(/[^a-z0-9]+/gi, '_').toLowerCase();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `fee_agreement_${safeName}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
      trackEvent(EVENTS.CLAIM_PDF_GENERATED, { claim_id: claimId });
      toast.success('PDF generated');
    } catch (err) {
      toast.error('Could not generate PDF');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6 flex items-start justify-between gap-6 flex-wrap">
      <div className="max-w-xl">
        <h3 className="font-display text-xl flex items-center gap-2">
          Generate fee agreement PDF
          {!userIsPro && <ProBadge />}
        </h3>
        <p className="text-sm text-muted-foreground mt-2">
          Builds a printable fee agreement pre-filled with this claim's owner, property, county, deadline, surplus amount, and a 30% fee structure.
        </p>
      </div>
      <Button onClick={handleGenerate} disabled={busy || !userIsPro}>
        <Download className="w-4 h-4 mr-1.5" />
        {busy ? 'Generating…' : 'Generate PDF'}
      </Button>
    </Card>
  );
}
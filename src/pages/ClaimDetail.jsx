import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, isAgency, formatCurrency } from '@/lib/plan';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ChevronLeft, Search, Phone, FileText, Send, Plus, Lock, Download, Link as LinkIcon, PenLine, Activity as ActivityIcon, GraduationCap, History as HistoryIcon, Users, AlertTriangle, DollarSign, MessageSquare, Share2, Wand2, MapPin } from 'lucide-react';
import ClaimLearnHelp from '@/components/claim/ClaimLearnHelp';
import CountyRulesAdvisorChat from '@/components/claim/CountyRulesAdvisorChat';
import { format } from 'date-fns';
import { toast } from 'sonner';
import ProBadge from '@/components/common/ProBadge';
import { trackEvent, EVENTS } from '@/lib/analytics';
import SendForSignatureDialog from '@/components/claim/SendForSignatureDialog';
import ProfitCalculator from '@/components/claim/ProfitCalculator';
import ClaimProgressBar from '@/components/claim/ClaimProgressBar';
import ClaimTasksProgress from '@/components/claim/ClaimTasksProgress';
import ClaimRecoveryProgress from '@/components/workspace/ClaimRecoveryProgress';
import ClaimOsintLookup from '@/components/claim/ClaimOsintLookup';
import ClaimInternalNotes from '@/components/claim/ClaimInternalNotes';
import ClaimActivityTimeline from '@/components/claim/ClaimActivityTimeline';
import ClaimHistoryTab from '@/components/claim/ClaimHistoryTab';
import ClaimNextActionPanel from '@/components/claim/ClaimNextActionPanel';
import ClaimTasksPanel from '@/components/claim/ClaimTasksPanel';
import ClaimStageChecklist from '@/components/claim/ClaimStageChecklist';
import ClaimDocumentsPanel from '@/components/claim/ClaimDocumentsPanel';
import ClaimDocStatusTracker from '@/components/claim/ClaimDocStatusTracker';
import ClaimKeyFacts from '@/components/claim/ClaimKeyFacts';
import ClaimCountyPlaybook from '@/components/claim/ClaimCountyPlaybook';
import { logActivity } from '@/lib/activityLogger';
import { evaluateFeeCap } from '@/lib/feeCapRules';
import { Checkbox } from '@/components/ui/checkbox';
import TemplatePicker from '@/components/outreach/TemplatePicker';
import { CLAIM_STAGES, CLAIM_PRIORITIES, CLAIM_STAGE_LABEL, CLAIM_PRIORITY_LABEL, currentStage as getCurrentStage, stageUpdate } from '@/lib/claimStageLabels';
import ClaimStickyHeader from '@/components/crm/ClaimStickyHeader';
import ClaimantPanel from '@/components/crm/ClaimantPanel';
import SubmissionPanel from '@/components/crm/SubmissionPanel';
import DeficiencyPanel from '@/components/crm/DeficiencyPanel';
import ClaimOutcomePanel from '@/components/crm/ClaimOutcomePanel';
import ClaimSubmissionDetails from '@/components/crm/ClaimSubmissionDetails';
import ClaimMessagesPanel from '@/components/comms/ClaimMessagesPanel';
import ClaimRemindersPanel from '@/components/comms/ClaimRemindersPanel';
import CountyCorrespondencePanel from '@/components/comms/CountyCorrespondencePanel';
import ClaimPaymentPanel from '@/components/comms/ClaimPaymentPanel';
import ClaimEscalationPanel from '@/components/comms/ClaimEscalationPanel';
import ClaimAuditTrail from '@/components/comms/ClaimAuditTrail';
import ClaimHealthStrip from '@/components/comms/ClaimHealthStrip';
import ClaimantPreferenceCard from '@/components/comms/ClaimantPreferenceCard';
import SubmissionPacketPanel from '@/components/submission/SubmissionPacketPanel';
import ClaimVerificationHealthPanel from '@/components/crm/ClaimVerificationHealthPanel';
import AgreementVersionHistory from '@/components/claim/AgreementVersionHistory';

export default function ClaimDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan) || isAgency(user?.plan);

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
      qc.invalidateQueries({ queryKey: ['activities', id] });
      toast.success('Saved');
    },
    onError: () => toast.error('Could not save. Please try again.'),
  });

  const currentStage = getCurrentStage(claim);

  const handleStageChange = (next) => {
    if (next === currentStage) return;
    updateMutation.mutate(stageUpdate(next));
    logActivity({
      claim_id: id,
      activity_type: 'stage_change',
      summary: `Stage: ${CLAIM_STAGE_LABEL[currentStage] || currentStage} → ${CLAIM_STAGE_LABEL[next] || next}`,
      meta: { from: currentStage, to: next },
      actor_email: user?.email,
      actor_name: user?.full_name,
    });
    trackEvent(EVENTS.CLAIM_STATUS_CHANGED, { claim_id: id, from_status: currentStage, to_status: next, via: 'detail_stage_select' });
  };

  const handlePriorityChange = (next) => {
    if (next === (claim?.priority || 'medium')) return;
    const prev = claim?.priority || 'medium';
    updateMutation.mutate({ priority: next });
    logActivity({
      claim_id: id,
      activity_type: 'priority_change',
      summary: `Priority: ${CLAIM_PRIORITY_LABEL[prev] || prev} → ${CLAIM_PRIORITY_LABEL[next] || next}`,
      meta: { from: prev, to: next },
      actor_email: user?.email,
      actor_name: user?.full_name,
    });
  };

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
        <div className="text-right space-y-2">
          <div className="font-display text-3xl">{formatCurrency(claim.amount)}</div>
          <div className="flex items-center gap-2 justify-end flex-wrap">
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                let token = claim.portal_token;
                if (!token) {
                  token = crypto.randomUUID().replace(/-/g, '');
                  await base44.entities.Claim.update(id, { portal_token: token });
                }
                const link = `${window.location.origin}/portal?token=${token}`;
                await navigator.clipboard.writeText(link).catch(() => {});
                toast.success('Portal link copied to clipboard');
              }}
            >
              <Share2 className="w-3.5 h-3.5 mr-1.5" /> Share Portal Link
            </Button>
            <Link to={`/workspace/${id}/docs`}>
              <Button size="sm" variant="outline">
                <Wand2 className="w-3.5 h-3.5 mr-1.5" /> Generate Docs
              </Button>
            </Link>
            <MobileSelect
              value={currentStage}
              onValueChange={handleStageChange}
              label="Claim stage"
              triggerClassName="w-44"
              options={CLAIM_STAGES}
            />
            <MobileSelect
              value={claim.priority || 'medium'}
              onValueChange={handlePriorityChange}
              label="Priority"
              triggerClassName="w-32"
              options={CLAIM_PRIORITIES}
            />
          </div>
        </div>
      </div>

      <ClaimKeyFacts claim={claim} />

      <div className="mt-4">
        <ClaimStickyHeader claim={claim} />
        <ClaimHealthStrip claim={claim} />
      </div>

      <div className="mt-6">
        <ClaimNextActionPanel claim={claim} />
      </div>

      <div className="mt-6">
        <ClaimRecoveryProgress claim={claim} />
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ClaimProgressBar claim={claim} agreements={agreements} />
        <ClaimTasksProgress claimId={id} />
      </div>

      <Tabs defaultValue="research" className="mt-8">
        <TabsList className="flex flex-wrap w-full max-w-5xl h-auto gap-0.5">
          <TabsTrigger value="research"><Search className="w-3.5 h-3.5 mr-1.5" /> Research</TabsTrigger>
          <TabsTrigger value="claimant"><Users className="w-3.5 h-3.5 mr-1.5" /> Claimant</TabsTrigger>
          <TabsTrigger value="contact"><Phone className="w-3.5 h-3.5 mr-1.5" /> Contact</TabsTrigger>
          <TabsTrigger value="documents"><FileText className="w-3.5 h-3.5 mr-1.5" /> Documents</TabsTrigger>
          <TabsTrigger value="submission"><Send className="w-3.5 h-3.5 mr-1.5" /> Submission</TabsTrigger>
          <TabsTrigger value="deficiency"><AlertTriangle className="w-3.5 h-3.5 mr-1.5" /> Deficiencies</TabsTrigger>
          <TabsTrigger value="outcome"><DollarSign className="w-3.5 h-3.5 mr-1.5" /> Outcome</TabsTrigger>
          <TabsTrigger value="comms"><MessageSquare className="w-3.5 h-3.5 mr-1.5" /> Comms</TabsTrigger>
          <TabsTrigger value="history"><HistoryIcon className="w-3.5 h-3.5 mr-1.5" /> History</TabsTrigger>
          <TabsTrigger value="timeline"><ActivityIcon className="w-3.5 h-3.5 mr-1.5" /> Timeline</TabsTrigger>
          <TabsTrigger value="playbook"><MapPin className="w-3.5 h-3.5 mr-1.5" /> County Rules</TabsTrigger>
          <TabsTrigger value="help"><GraduationCap className="w-3.5 h-3.5 mr-1.5" /> Help</TabsTrigger>
        </TabsList>

        <TabsContent value="research" className="mt-6 space-y-6">
          <ClaimCountyPlaybook claim={claim} />
          <ClaimStageChecklist claim={claim} />
          <ClaimTasksPanel claim={claim} />
          <ClaimOsintLookup claim={claim} userIsPro={userIsPro} />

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
          <ClickToCallBar claim={claim} />
          <ContactSection claimId={id} claim={claim} logs={contactLogs} />
        </TabsContent>

        <TabsContent value="documents" className="mt-6 space-y-6">
          <ClaimDocStatusTracker claim={claim} />
          <ClaimDocumentsPanel claim={claim} />
          <ProfitCalculator surplusAmount={claim.amount} />
          <DocumentsSection claimId={id} claim={claim} agreements={agreements} userIsPro={userIsPro} />
          <GeneratePdfCard claimId={id} ownerName={claim.owner_name} userIsPro={userIsPro} />
        </TabsContent>

        <TabsContent value="history" className="mt-6 space-y-6">
          <ClaimHistoryTab claim={claim} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-6 space-y-6">
          <ClaimActivityTimeline claim={claim} />
        </TabsContent>

        <TabsContent value="playbook" className="mt-6">
          <ClaimCountyPlaybook claim={claim} expanded />
        </TabsContent>

        <TabsContent value="help" className="mt-6 space-y-6">
          <CountyRulesAdvisorChat claim={claim} />
          <ClaimLearnHelp claim={claim} />
        </TabsContent>

        <TabsContent value="claimant" className="mt-6">
          <ClaimantPanel claim={claim} />
        </TabsContent>

        <TabsContent value="submission" className="mt-6 space-y-6">
          <ClaimVerificationHealthPanel claimId={id} countySlug={claim.county_slug} />
          <ClaimSubmissionDetails claim={claim} />
          <SubmissionPanel claim={claim} />
          <SubmissionPacketPanel claim={claim} />
        </TabsContent>

        <TabsContent value="deficiency" className="mt-6">
          <DeficiencyPanel claim={claim} />
        </TabsContent>

        <TabsContent value="outcome" className="mt-6">
          <ClaimOutcomePanel claim={claim} />
        </TabsContent>

        <TabsContent value="comms" className="mt-6 space-y-5">
          <ClaimantPreferenceCard claim={claim} />
          <ClaimMessagesPanel claim={claim} />
          <ClaimRemindersPanel claim={claim} />
          <CountyCorrespondencePanel claim={claim} />
          <ClaimPaymentPanel claim={claim} />
          <ClaimEscalationPanel claim={claim} />
          <ClaimAuditTrail claim={claim} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ClickToCallBar({ claim }) {
  const [logged, setLogged] = useState(false);
  const phone = claim?.claimant_phone || claim?.phone;
  if (!phone) return null;
  const tel = phone.replace(/[^0-9+]/g, '');
  return (
    <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-xl border border-border flex-wrap">
      <div className="flex-1 min-w-0">
        <div className="text-xs text-muted-foreground uppercase tracking-widest mb-0.5">Claimant Phone</div>
        <div className="font-semibold">{phone}</div>
      </div>
      <a
        href={`tel:${tel}`}
        onClick={() => setLogged(true)}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
      >
        <Phone className="w-4 h-4" /> Call Now
      </a>
      {logged && (
        <div className="text-xs text-success bg-success/10 px-3 py-1.5 rounded-full">
          Phone app opened — remember to log this call below
        </div>
      )}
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

function ContactSection({ claimId, claim, logs }) {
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
      qc.invalidateQueries({ queryKey: ['activities', claimId] });
      trackEvent(EVENTS.CONTACT_LOGGED, {
        claim_id: claimId,
        channel: form.channel,
        direction: form.direction,
        status: form.status,
      });
      logActivity({
        claim_id: claimId,
        activity_type: form.channel === 'phone' ? 'call' : form.channel === 'sms' ? 'sms' : form.channel === 'email' ? 'email' : 'note',
        summary: `${form.direction === 'inbound' ? 'Inbound' : 'Outbound'} ${form.channel} · ${form.status}`,
        body: form.notes,
        meta: { channel: form.channel, direction: form.direction, status: form.status, contact_log_id: created?.id },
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
            <div className="mt-1.5">
              <MobileSelect value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })} label="Channel" options={[
                { value: 'phone', label: 'Phone' }, { value: 'email', label: 'Email' }, { value: 'sms', label: 'SMS' },
                { value: 'mail', label: 'Mail' }, { value: 'in_person', label: 'In person' }, { value: 'other', label: 'Other' },
              ]} />
            </div>
          </div>
          <div>
            <Label>Direction</Label>
            <div className="mt-1.5">
              <MobileSelect value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v })} label="Direction" options={[
                { value: 'outbound', label: 'Outbound' }, { value: 'inbound', label: 'Inbound' },
              ]} />
            </div>
          </div>
          <div>
            <Label>Status</Label>
            <div className="mt-1.5">
              <MobileSelect value={form.status} onValueChange={(v) => setForm({ ...form, status: v })} label="Status" options={[
                { value: 'attempted', label: 'Attempted' }, { value: 'connected', label: 'Connected' }, { value: 'voicemail', label: 'Voicemail' },
                { value: 'no_answer', label: 'No answer' }, { value: 'replied', label: 'Replied' }, { value: 'bounced', label: 'Bounced' },
              ]} />
            </div>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <Label>Notes</Label>
            <TemplatePicker
              claim={claim}
              onApply={(text) => setForm((f) => ({ ...f, channel: 'email', notes: text }))}
            />
          </div>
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

const EMPTY_AGREEMENT_FORM = { type: 'fee_agreement', fee_percent: '', fee_amount: '', status: 'draft', agent_is_attorney: false, fee_disclosure_ack: false };

function DocumentsSection({ claimId, claim, agreements, userIsPro }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY_AGREEMENT_FORM);
  const { data: county } = useQuery({
    queryKey: ['county-fee-rules', claim?.county_slug],
    enabled: !!claim?.county_slug,
    queryFn: async () => (await base44.entities.County.filter({ slug: claim.county_slug }, '-updated_date', 1))[0] || null,
  });
  const feeCheck = evaluateFeeCap({
    state: claim?.state,
    agreementType: form.type,
    processType: county?.process_type || claim?.claim_type,
    feePercent: form.fee_percent,
    feeAmount: form.fee_amount,
    surplusAmount: claim?.amount,
    agentIsAttorney: form.agent_is_attorney,
    caDisclosureAck: form.fee_disclosure_ack,
    countyFeeCap: county?.fee_cap,
  });

  const addMutation = useMutation({
    mutationFn: (data) => base44.entities.Agreement.create({
      ...data,
      claim_id: claimId,
      fee_percent: data.fee_percent ? parseFloat(data.fee_percent) : null,
      fee_amount: data.fee_amount ? parseFloat(data.fee_amount) : null,
      fee_cap_check: { ...feeCheck, checked_at: new Date().toISOString() },
    }),
    onMutate: async (data) => {
      await qc.cancelQueries({ queryKey: ['agreements', claimId] });
      const prev = qc.getQueryData(['agreements', claimId]);
      const optimistic = {
        id: 'temp-' + Date.now(),
        ...data,
        claim_id: claimId,
        fee_percent: data.fee_percent ? parseFloat(data.fee_percent) : null,
        fee_amount: data.fee_amount ? parseFloat(data.fee_amount) : null,
        created_date: new Date().toISOString(),
      };
      qc.setQueryData(['agreements', claimId], (old = []) => [optimistic, ...old]);
      return { prev };
    },
    onError: (_err, _data, ctx) => {
      if (ctx?.prev) qc.setQueryData(['agreements', claimId], ctx.prev);
      toast.error('Could not add agreement');
    },
    onSuccess: (created) => {
      trackEvent(EVENTS.AGREEMENT_CREATED, {
        claim_id: claimId,
        agreement_id: created?.id || null,
        type: form.type,
        status: form.status,
      });
      setForm(EMPTY_AGREEMENT_FORM);
      toast.success('Agreement added');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['agreements', claimId] });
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
            <div className="mt-1.5">
              <MobileSelect value={form.type} onValueChange={(v) => setForm({ ...form, type: v })} label="Agreement type" options={[
                { value: 'fee_agreement', label: 'Fee agreement' }, { value: 'assignment', label: 'Assignment' },
                { value: 'poa', label: 'Power of attorney' }, { value: 'other', label: 'Other' },
              ]} />
            </div>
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
            <div className="mt-1.5">
              <MobileSelect value={form.status} onValueChange={(v) => setForm({ ...form, status: v })} label="Agreement status" options={[
                { value: 'draft', label: 'Draft' }, { value: 'sent', label: 'Sent' },
                { value: 'signed', label: 'Signed' }, { value: 'void', label: 'Void' },
              ]} />
            </div>
          </div>
        </div>
        {(feeCheck.needs.attorney_attestation || feeCheck.needs.ca_disclosure) && (
          <div className="mt-4 space-y-2">
            {feeCheck.needs.attorney_attestation && (
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.agent_is_attorney} onCheckedChange={(v) => setForm({ ...form, agent_is_attorney: v === true })} className="mt-0.5" />
                <span>The person charging this fee is a licensed Texas attorney.</span>
              </label>
            )}
            {feeCheck.needs.ca_disclosure && (
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.fee_disclosure_ack} onCheckedChange={(v) => setForm({ ...form, fee_disclosure_ack: v === true })} className="mt-0.5" />
                <span>The claimant has been told the amount and source of the excess proceeds and that they can file with the county themselves at no cost.</span>
              </label>
            )}
          </div>
        )}
        {feeCheck.level !== 'ok' && (
          <div role="alert" className={`mt-4 rounded-md border p-3 text-sm ${feeCheck.level === 'block' ? 'border-rose-300 bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-100' : 'border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100'}`}>
            <div className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="w-4 h-4" /> {feeCheck.level === 'block' ? 'This fee is not allowed' : 'Check before sending'}
            </div>
            <ul className="mt-1.5 list-disc pl-5 space-y-1">
              {feeCheck.messages.map((m) => <li key={m}>{m}</li>)}
            </ul>
            {feeCheck.citations.length > 0 && (
              <p className="mt-1.5 text-xs">
                Source: {feeCheck.citations.map((c, i) => (
                  <span key={c.url}>{i > 0 && ' · '}<a href={c.url} target="_blank" rel="noopener noreferrer" className="underline">{c.label}</a></span>
                ))}
              </p>
            )}
          </div>
        )}
        <Button className="mt-4" onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending || feeCheck.level === 'block'}>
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
  const { data: user } = useCurrentUser();
  const [busy, setBusy] = useState(false);
  const [showSig, setShowSig] = useState(false);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);

  const signLink = a.sign_token ? `${window.location.origin}/sign/${a.sign_token}` : null;

  const appendHistory = (existing = [], entry) => {
    return [...(Array.isArray(existing) ? existing : []), {
      id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
      changed_at: new Date().toISOString(),
      changed_by_email: user?.email || '',
      changed_by_name: user?.full_name || user?.email || 'Unknown',
      ...entry,
    }];
  };

  const sendForSignature = async ({ recipient_email, recipient_name }) => {
    setBusy(true);
    try {
      const token = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '');
      const newHistory = appendHistory(a.version_history, {
        change_type: 'sent_for_signature',
        summary: `Sent to ${recipient_email}${recipient_name ? ' (' + recipient_name + ')' : ''}`,
      });
      await base44.entities.Agreement.update(a.id, {
        sign_token: token,
        status: 'sent',
        sent_at: new Date().toISOString(),
        recipient_email,
        recipient_name,
        reminder_sent_at: null,
        version_history: newHistory,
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
      <AgreementVersionHistory agreement={a} />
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
      let msg = 'Could not generate PDF';
      try {
        const data = err?.response?.data;
        const text = data instanceof Blob ? await data.text() : (typeof data === 'string' ? data : JSON.stringify(data || {}));
        const parsed = JSON.parse(text || '{}');
        if (parsed?.code === 'FEE_CAP' && parsed.error) msg = parsed.error;
      } catch (_) { /* keep generic message */ }
      toast.error(msg);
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
          Builds a printable fee agreement pre-filled with this claim's owner, property, county, deadline and surplus amount, using the fee from the latest fee agreement (30% if none). Fees over a verified state or county cap are refused.
        </p>
      </div>
      <Button onClick={handleGenerate} disabled={busy || !userIsPro}>
        <Download className="w-4 h-4 mr-1.5" />
        {busy ? 'Generating…' : 'Generate PDF'}
      </Button>
    </Card>
  );
}
import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Search, Users, FileText, LayoutDashboard, AlertTriangle, Clock, Send, Plus } from 'lucide-react';
import ClaimDocVerificationBadge from '@/components/crm/ClaimDocVerificationBadge';
import DeadlineBadge, { StageBadge } from '@/components/crm/DeadlineBadge';
import CrmOpsDashboard from '@/components/crm/CrmOpsDashboard';
import { CLAIM_STAGE_LABEL, getStageGroup } from '@/lib/claimStageLabels';
import { getDeadlineRisk } from '@/lib/deadlineEngine';
import { formatCurrency } from '@/lib/plan';
import { format } from 'date-fns';
import MobileSelect from '@/components/common/MobileSelect';

const CLAIMANT_ROLE_LABEL = {
  owner: 'Owner', heir: 'Heir', estate_representative: 'Estate Rep',
  trust_representative: 'Trust Rep', lienholder: 'Lienholder',
  assignee: 'Assignee', attorney_in_fact: 'POA', business_entity: 'Business',
};

const STAGE_FILTER_OPTIONS = [
  { value: '', label: 'All Stages' },
  { value: 'new_intake', label: 'New Intake' },
  { value: 'docs_in_progress', label: 'Docs In Progress' },
  { value: 'docs_ready', label: 'Docs Ready' },
  { value: 'packet_generated', label: 'Packet Generated' },
  { value: 'ready_to_submit', label: 'Ready to Submit' },
  { value: 'submitted_to_county', label: 'Submitted' },
  { value: 'county_review', label: 'County Review' },
  { value: 'county_info_requested', label: 'Deficiency' },
  { value: 'approved', label: 'Approved' },
  { value: 'payment_pending', label: 'Payment Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'denied', label: 'Denied' },
  { value: 'closed', label: 'Closed' },
];

const STATE_OPTIONS = [
  { value: '', label: 'All States' },
  ...['CA', 'FL', 'TX', 'GA', 'AZ', 'NY', 'NC', 'OH', 'PA', 'MI'].map(s => ({ value: s, label: s })),
];

export default function Crm() {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');

  const { data: claims = [], isLoading: claimsLoading } = useQuery({
    queryKey: ['claims'],
    queryFn: () => base44.entities.Claim.list('-updated_date', 200),
  });

  const { data: verificationSnapshots = [] } = useQuery({
    queryKey: ['claim_verification_snapshots'],
    queryFn: () => base44.entities.ClaimVerificationSnapshot.list('-last_computed_at', 200),
  });

  const verificationMap = useMemo(() => {
    const m = {};
    verificationSnapshots.forEach(s => { m[s.claim_id] = s; });
    return m;
  }, [verificationSnapshots]);

  const { data: claimants = [], isLoading: claimantsLoading } = useQuery({
    queryKey: ['claimants'],
    queryFn: () => base44.entities.Claimant.list('-created_date', 200),
  });

  const filteredClaims = useMemo(() => {
    return claims.filter(c => {
      if (stageFilter && c.claim_stage !== stageFilter) return false;
      if (stateFilter && c.state !== stateFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          (c.owner_name || '').toLowerCase().includes(q) ||
          (c.county_name || '').toLowerCase().includes(q) ||
          (c.parcel_id || '').toLowerCase().includes(q) ||
          (c.claim_ref || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [claims, stageFilter, stateFilter, search]);

  const filteredClaimants = useMemo(() => {
    if (!search) return claimants;
    const q = search.toLowerCase();
    return claimants.filter(c =>
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q)
    );
  }, [claimants, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mb-1">Operations</div>
          <h1 className="font-display text-4xl">Claims CRM</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage claimants, track submissions, monitor deadlines.</p>
        </div>
        <Link to="/workspace">
          <Button size="sm" variant="outline"><Plus className="w-3.5 h-3.5 mr-1.5" /> New Claim</Button>
        </Link>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="w-full max-w-2xl grid grid-cols-3 mb-6">
          <TabsTrigger value="dashboard"><LayoutDashboard className="w-3.5 h-3.5 mr-1.5" /> Dashboard</TabsTrigger>
          <TabsTrigger value="claims"><FileText className="w-3.5 h-3.5 mr-1.5" /> All Claims</TabsTrigger>
          <TabsTrigger value="claimants"><Users className="w-3.5 h-3.5 mr-1.5" /> Claimants</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <CrmOpsDashboard />
        </TabsContent>

        <TabsContent value="claims">
          {/* Filters */}
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-48 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search claims…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <MobileSelect value={stageFilter} onValueChange={setStageFilter} label="Stage" options={STAGE_FILTER_OPTIONS} triggerClassName="w-44" />
            <MobileSelect value={stateFilter} onValueChange={setStateFilter} label="State" options={STATE_OPTIONS} triggerClassName="w-32" />
          </div>

          {claimsLoading ? (
            <div className="py-10 text-center text-muted-foreground text-sm">Loading claims…</div>
          ) : filteredClaims.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm italic">No claims found.</div>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/20 text-xs text-muted-foreground uppercase tracking-wider">
                      <th className="text-left px-4 py-3">Owner / Claimant</th>
                      <th className="text-left px-4 py-3">County</th>
                      <th className="text-left px-4 py-3">Stage</th>
                      <th className="text-left px-4 py-3">Amount</th>
                      <th className="text-left px-4 py-3">Deadline</th>
                      <th className="text-left px-4 py-3">Doc Verification</th>
                      <th className="text-left px-4 py-3">Follow-up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredClaims.map(c => {
                      const group = getStageGroup(c.claim_stage || 'new_intake');
                      return (
                        <tr key={c.id} className="hover:bg-muted/20 cursor-pointer" onClick={() => window.location.href = `/workspace/${c.id}`}>
                          <td className="px-4 py-3">
                            <div className="font-medium">{c.owner_name || '—'}</div>
                            {c.claimant_role && <div className="text-xs text-muted-foreground capitalize">{CLAIMANT_ROLE_LABEL[c.claimant_role] || c.claimant_role}</div>}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{c.county_name}{c.state ? `, ${c.state}` : ''}</td>
                          <td className="px-4 py-3">
                            <StageBadge stage={group} label={CLAIM_STAGE_LABEL[c.claim_stage] || c.claim_stage || 'Intake'} />
                          </td>
                          <td className="px-4 py-3 font-medium">{c.amount ? formatCurrency(c.amount) : '—'}</td>
                          <td className="px-4 py-3">
                            {c.deadline_date ? <DeadlineBadge deadlineDate={c.deadline_date} /> : <span className="text-muted-foreground text-xs">—</span>}
                          </td>
                          <td className="px-4 py-3">
                            <ClaimDocVerificationBadge snapshot={verificationMap[c.id]} compact />
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {c.next_followup_date ? format(new Date(c.next_followup_date), 'MMM d') : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 text-xs text-muted-foreground border-t border-border">
                {filteredClaims.length} of {claims.length} claims
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="claimants">
          <div className="mb-4">
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search claimants…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>

          {claimantsLoading ? (
            <div className="py-10 text-center text-muted-foreground text-sm">Loading…</div>
          ) : filteredClaimants.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm italic">No claimants found.</div>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/20 text-xs text-muted-foreground uppercase tracking-wider">
                      <th className="text-left px-4 py-3">Name</th>
                      <th className="text-left px-4 py-3">Role</th>
                      <th className="text-left px-4 py-3">Contact</th>
                      <th className="text-left px-4 py-3">Status</th>
                      <th className="text-left px-4 py-3">Lead Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredClaimants.map(c => (
                      <tr key={c.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <div className="font-medium">{c.full_name}</div>
                          {c.entity_name && <div className="text-xs text-muted-foreground">{c.entity_name}</div>}
                          {c.deceased_owner_name && <div className="text-xs text-muted-foreground italic">Re: {c.deceased_owner_name}</div>}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground capitalize text-xs">
                          {CLAIMANT_ROLE_LABEL[c.claimant_role] || c.claimant_role || '—'}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {c.phone && <div>{c.phone}</div>}
                          {c.email && <div className="text-muted-foreground">{c.email}</div>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            c.status === 'active' ? 'bg-success-soft text-success' :
                            c.status === 'signed' ? 'bg-info-soft text-info' :
                            c.status === 'declined' || c.status === 'do_not_contact' ? 'bg-critical-soft text-critical' :
                            'bg-muted text-muted-foreground'
                          }`}>{c.status || 'active'}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{c.lead_source || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 text-xs text-muted-foreground border-t border-border">
                {filteredClaimants.length} claimants
              </div>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
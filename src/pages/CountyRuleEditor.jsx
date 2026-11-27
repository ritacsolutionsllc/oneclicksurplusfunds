import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { fetchAllRecords } from '@/lib/fetchAllRecords';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Navigate } from 'react-router-dom';
import {
  Plus, Save, Copy, ChevronLeft, Settings, FileText, Clock, Info, Shield,
  History, Play, Layers, AlertTriangle
} from 'lucide-react';

import RuleSetCard from '@/components/rules/RuleSetCard';
import RequirementRuleRow from '@/components/rules/RequirementRuleRow';
import RequirementRuleForm from '@/components/rules/RequirementRuleForm';
import DeadlineRuleForm from '@/components/rules/DeadlineRuleForm';
import InstructionBlockForm from '@/components/rules/InstructionBlockForm';
import RuleSetValidationPanel from '@/components/rules/RuleSetValidationPanel';
import RuleEnginePreview from '@/components/rules/RuleEnginePreview';
import RuleVersionHistory from '@/components/rules/RuleVersionHistory';
import {
  RULE_SCOPE, CLAIM_TYPE_LABELS, VALIDATION_STATUS_LABELS, VALIDATION_STATUS_COLORS,
  INSTRUCTION_TYPE_LABELS, DEADLINE_TRIGGER_LABELS
} from '@/lib/ruleEngineEnums';
import { RULE_TEMPLATES } from '@/lib/ruleEngine';

const EMPTY_RULESET = {
  scope: 'county_override', state: 'CA', claim_type: 'tax_sale_excess_proceeds',
  active: false, validation_status: 'draft', version_label: 'v1',
  notarized_claim_form_required: false, separate_claim_per_parcel: false,
  originals_required: false, files_reviewed_only_after_deadline: false,
  allows_assignment: false, must_be_postmarked_by_deadline: false, must_be_received_by_deadline: false,
  in_person_allowed: true, portal_allowed: false,
  filing_methods: ['mail'],
};

export default function CountyRuleEditor() {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [selectedRuleSet, setSelectedRuleSet] = useState(null);
  const [search, setSearch] = useState('');
  const [editingRule, setEditingRule] = useState(null);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState(null);
  const [showDeadlineForm, setShowDeadlineForm] = useState(false);
  const [editingBlock, setEditingBlock] = useState(null);
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [editingRuleSet, setEditingRuleSet] = useState(null);
  const [showRuleSetForm, setShowRuleSetForm] = useState(false);
  const [activeTab, setActiveTab] = useState('rules');

  // ── Queries ────────────────────────────────────────────────────────────────
  // Every open of the rule engine re-reads these full lists. All mutations below
  // invalidate their key, so a short cache never shows a stale edit.
  const { data: ruleSets = [], isLoading } = useQuery({
    queryKey: ['county_rule_sets'],
    queryFn: () => fetchAllRecords('CountyRuleSet', { sort: '-created_date' }),
    staleTime: 60_000,
  });

  const { data: allRules = [] } = useQuery({
    queryKey: ['county_requirement_rules'],
    queryFn: () => fetchAllRecords('CountyRequirementRule'),
    staleTime: 60_000,
  });

  const { data: allDeadlines = [] } = useQuery({
    queryKey: ['county_deadline_rules'],
    queryFn: () => fetchAllRecords('CountyDeadlineRule'),
    staleTime: 60_000,
  });

  const { data: allBlocks = [] } = useQuery({
    queryKey: ['county_instruction_blocks'],
    queryFn: () => fetchAllRecords('CountyInstructionBlock'),
    staleTime: 60_000,
  });

  const { data: counties = [] } = useQuery({
    queryKey: ['counties_for_rules'],
    queryFn: () => base44.entities.County.list('name', 200),
    staleTime: 5 * 60 * 1000,
  });

  // Filtered for selected rule set
  const rules = allRules.filter(r => r.rule_set_id === selectedRuleSet?.id)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  const deadlines = allDeadlines.filter(d => d.rule_set_id === selectedRuleSet?.id);
  const blocks = allBlocks.filter(b => b.rule_set_id === selectedRuleSet?.id)
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  // ── Mutations ─────────────────────────────────────────────────────────────
  const saveRuleSet = useMutation({
    mutationFn: (data) => data.id
      ? base44.entities.CountyRuleSet.update(data.id, data)
      : base44.entities.CountyRuleSet.create(data),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['county_rule_sets'] });
      if (!editingRuleSet?.id) setSelectedRuleSet(result);
      setShowRuleSetForm(false); setEditingRuleSet(null);
      toast.success('Rule set saved');
    },
  });

  const saveRule = useMutation({
    mutationFn: (data) => data.id
      ? base44.entities.CountyRequirementRule.update(data.id, data)
      : base44.entities.CountyRequirementRule.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_requirement_rules'] }); setShowRuleForm(false); setEditingRule(null); toast.success('Rule saved'); },
  });

  const deleteRule = useMutation({
    mutationFn: (id) => base44.entities.CountyRequirementRule.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_requirement_rules'] }); toast.success('Rule deleted'); },
  });

  const toggleRule = useMutation({
    mutationFn: (rule) => base44.entities.CountyRequirementRule.update(rule.id, { active: !rule.active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['county_requirement_rules'] }),
  });

  const saveDeadline = useMutation({
    mutationFn: (data) => data.id
      ? base44.entities.CountyDeadlineRule.update(data.id, data)
      : base44.entities.CountyDeadlineRule.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_deadline_rules'] }); setShowDeadlineForm(false); setEditingDeadline(null); toast.success('Deadline rule saved'); },
  });

  const deleteDeadline = useMutation({
    mutationFn: (id) => base44.entities.CountyDeadlineRule.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['county_deadline_rules'] }),
  });

  const saveBlock = useMutation({
    mutationFn: (data) => data.id
      ? base44.entities.CountyInstructionBlock.update(data.id, data)
      : base44.entities.CountyInstructionBlock.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_instruction_blocks'] }); setShowBlockForm(false); setEditingBlock(null); toast.success('Instruction block saved'); },
  });

  const deleteBlock = useMutation({
    mutationFn: (id) => base44.entities.CountyInstructionBlock.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['county_instruction_blocks'] }),
  });

  const toggleRuleSet = useMutation({
    mutationFn: (rs) => base44.entities.CountyRuleSet.update(rs.id, { active: !rs.active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['county_rule_sets'] }),
  });

  // ── Seed from template ────────────────────────────────────────────────────
  const handleSeedTemplate = async (templateKey) => {
    const tmpl = RULE_TEMPLATES[templateKey];
    if (!tmpl) return;
    try {
      const rs = await base44.entities.CountyRuleSet.create({ ...tmpl.ruleSet, active: false, validation_status: 'draft' });
      await Promise.all([
        ...tmpl.deadlineRules.map(d => base44.entities.CountyDeadlineRule.create({ ...d, rule_set_id: rs.id })),
        ...tmpl.requirements.map(r => base44.entities.CountyRequirementRule.create({ ...r, rule_set_id: rs.id, active: true })),
      ]);
      qc.invalidateQueries({ queryKey: ['county_rule_sets'] });
      qc.invalidateQueries({ queryKey: ['county_requirement_rules'] });
      qc.invalidateQueries({ queryKey: ['county_deadline_rules'] });
      setSelectedRuleSet(rs);
      toast.success(`${templateKey} template created with ${tmpl.requirements.length} rules`);
    } catch { toast.error('Seed failed'); }
  };

  // ── Clone rule set ────────────────────────────────────────────────────────
  const handleClone = async (rs) => {
    try {
      const { id, created_date, updated_date, created_by_id, ...rest } = rs;
      const cloned = await base44.entities.CountyRuleSet.create({ ...rest, county_name: `${rs.county_name || rs.state} (Copy)`, active: false, validation_status: 'draft' });
      const srcRules = allRules.filter(r => r.rule_set_id === rs.id);
      const srcDeadlines = allDeadlines.filter(d => d.rule_set_id === rs.id);
      const srcBlocks = allBlocks.filter(b => b.rule_set_id === rs.id);
      await Promise.all([
        ...srcRules.map(({ id: _, created_date: __, updated_date: ___, created_by_id: ____, ...r }) => base44.entities.CountyRequirementRule.create({ ...r, rule_set_id: cloned.id })),
        ...srcDeadlines.map(({ id: _, created_date: __, updated_date: ___, created_by_id: ____, ...d }) => base44.entities.CountyDeadlineRule.create({ ...d, rule_set_id: cloned.id })),
        ...srcBlocks.map(({ id: _, created_date: __, updated_date: ___, created_by_id: ____, ...b }) => base44.entities.CountyInstructionBlock.create({ ...b, rule_set_id: cloned.id })),
      ]);
      qc.invalidateQueries(['county_rule_sets']); qc.invalidateQueries(['county_requirement_rules']); qc.invalidateQueries(['county_deadline_rules']); qc.invalidateQueries(['county_instruction_blocks']);
      toast.success('Rule set cloned');
    } catch { toast.error('Clone failed'); }
  };

  if (user && user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const filtered = ruleSets.filter(rs => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (rs.county_name || '').toLowerCase().includes(q) || rs.state?.toLowerCase().includes(q) || rs.scope?.includes(q);
  });

  const rulesCountMap = {};
  const deadlineCountMap = {};
  allRules.forEach(r => { rulesCountMap[r.rule_set_id] = (rulesCountMap[r.rule_set_id] || 0) + 1; });
  allDeadlines.forEach(d => { deadlineCountMap[d.rule_set_id] = (deadlineCountMap[d.rule_set_id] || 0) + 1; });

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Admin</div>
          <h1 className="font-display text-3xl mt-1">County Rule Engine</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure county-specific packet requirements, deadlines, and filing rules.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => handleSeedTemplate('ca_state_default')}>
            <Layers className="w-3.5 h-3.5 mr-1.5" /> Seed CA Default
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleSeedTemplate('fl_state_default')}>
            <Layers className="w-3.5 h-3.5 mr-1.5" /> Seed FL Default
          </Button>
          <Button size="sm" onClick={() => { setEditingRuleSet({ ...EMPTY_RULESET }); setShowRuleSetForm(true); }}>
            <Plus className="w-3.5 h-3.5 mr-1.5" /> New Rule Set
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left: Rule Set List ── */}
        <div className="space-y-3">
          <Input placeholder="Search counties, states…" value={search} onChange={e => setSearch(e.target.value)} />
          <div className="text-xs text-muted-foreground">{filtered.length} rule set{filtered.length !== 1 ? 's' : ''}</div>
          {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
          <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {filtered.map(rs => (
              <RuleSetCard
                key={rs.id}
                ruleSet={rs}
                rulesCount={rulesCountMap[rs.id] || 0}
                deadlineCount={deadlineCountMap[rs.id] || 0}
                selected={selectedRuleSet?.id === rs.id}
                onClick={() => { setSelectedRuleSet(rs); setShowRuleSetForm(false); setShowRuleForm(false); setShowDeadlineForm(false); setShowBlockForm(false); }}
                onEdit={(r) => { setEditingRuleSet(r); setShowRuleSetForm(true); }}
                onClone={handleClone}
                onToggle={(r) => toggleRuleSet.mutate(r)}
              />
            ))}
            {!isLoading && !filtered.length && (
              <div className="text-center py-8 text-muted-foreground text-sm">No rule sets yet. Use "Seed CA Default" or create one.</div>
            )}
          </div>
        </div>

        {/* ── Right: Rule Set Editor ── */}
        <div className="lg:col-span-2">
          {/* Rule Set Metadata Form */}
          {showRuleSetForm && (
            <RuleSetMetadataForm
              ruleSet={editingRuleSet}
              counties={counties}
              onSave={(data) => saveRuleSet.mutate(data)}
              onCancel={() => { setShowRuleSetForm(false); setEditingRuleSet(null); }}
              isSaving={saveRuleSet.isPending}
            />
          )}

          {/* Main editor panels */}
          {selectedRuleSet && !showRuleSetForm && (
            <div className="space-y-4">
              {/* Selected rule set header */}
              <Card className="p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Badge className={`text-[10px] ${VALIDATION_STATUS_COLORS[selectedRuleSet.validation_status]}`}>
                        {VALIDATION_STATUS_LABELS[selectedRuleSet.validation_status]}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">{RULE_SCOPE[selectedRuleSet.scope]}</Badge>
                      {selectedRuleSet.active && <Badge className="text-[10px] bg-green-100 text-green-800">Active</Badge>}
                    </div>
                    <div className="font-semibold">{selectedRuleSet.county_name || `${selectedRuleSet.state} Default`}</div>
                    <div className="text-xs text-muted-foreground">{selectedRuleSet.state} · {CLAIM_TYPE_LABELS[selectedRuleSet.claim_type]} · {rules.length} rules · {deadlines.length} deadlines</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => { setEditingRuleSet(selectedRuleSet); setShowRuleSetForm(true); }}>
                    <Settings className="w-3.5 h-3.5 mr-1.5" /> Edit Metadata
                  </Button>
                </div>
              </Card>

              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="flex flex-wrap h-auto gap-0.5 w-full">
                  <TabsTrigger value="rules"><FileText className="w-3.5 h-3.5 mr-1.5" />Rules ({rules.length})</TabsTrigger>
                  <TabsTrigger value="deadlines"><Clock className="w-3.5 h-3.5 mr-1.5" />Deadlines ({deadlines.length})</TabsTrigger>
                  <TabsTrigger value="instructions"><Info className="w-3.5 h-3.5 mr-1.5" />Instructions ({blocks.length})</TabsTrigger>
                  <TabsTrigger value="preview"><Play className="w-3.5 h-3.5 mr-1.5" />Preview</TabsTrigger>
                  <TabsTrigger value="validation"><Shield className="w-3.5 h-3.5 mr-1.5" />Validation</TabsTrigger>
                  <TabsTrigger value="history"><History className="w-3.5 h-3.5 mr-1.5" />History</TabsTrigger>
                </TabsList>

                {/* ── Requirements Tab ── */}
                <TabsContent value="rules" className="mt-4 space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="text-sm font-medium">{rules.length} requirement rule{rules.length !== 1 ? 's' : ''}</div>
                    <Button size="sm" onClick={() => { setEditingRule(null); setShowRuleForm(true); }}>
                      <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Rule
                    </Button>
                  </div>

                  {showRuleForm && (
                    <Card className="p-4">
                      <div className="font-semibold text-sm mb-4">{editingRule?.id ? 'Edit Rule' : 'New Requirement Rule'}</div>
                      <RequirementRuleForm
                        rule={editingRule}
                        ruleSetId={selectedRuleSet.id}
                        onSave={(data) => saveRule.mutate(data)}
                        onCancel={() => { setShowRuleForm(false); setEditingRule(null); }}
                        isSaving={saveRule.isPending}
                      />
                    </Card>
                  )}

                  <Card className="overflow-hidden">
                    {rules.length === 0 ? (
                      <div className="py-10 text-center text-muted-foreground text-sm">No requirement rules yet. Add one or use a seed template.</div>
                    ) : rules.map(rule => (
                      <RequirementRuleRow
                        key={rule.id}
                        rule={rule}
                        onEdit={(r) => { setEditingRule(r); setShowRuleForm(true); }}
                        onDelete={(r) => { if (confirm('Delete this rule?')) deleteRule.mutate(r.id); }}
                        onToggle={(r) => toggleRule.mutate(r)}
                      />
                    ))}
                  </Card>
                </TabsContent>

                {/* ── Deadlines Tab ── */}
                <TabsContent value="deadlines" className="mt-4 space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="text-sm font-medium">{deadlines.length} deadline rule{deadlines.length !== 1 ? 's' : ''}</div>
                    <Button size="sm" onClick={() => { setEditingDeadline(null); setShowDeadlineForm(true); }}>
                      <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Deadline
                    </Button>
                  </div>

                  {showDeadlineForm && (
                    <Card className="p-4">
                      <div className="font-semibold text-sm mb-4">{editingDeadline?.id ? 'Edit Deadline Rule' : 'New Deadline Rule'}</div>
                      <DeadlineRuleForm
                        rule={editingDeadline}
                        ruleSetId={selectedRuleSet.id}
                        onSave={(data) => saveDeadline.mutate(data)}
                        onCancel={() => { setShowDeadlineForm(false); setEditingDeadline(null); }}
                        isSaving={saveDeadline.isPending}
                      />
                    </Card>
                  )}

                  <div className="space-y-2">
                    {deadlines.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">No deadline rules yet.</div>
                    ) : deadlines.map(d => (
                      <Card key={d.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{d.deadline_name}</div>
                            <div className="text-xs text-muted-foreground mt-1">{d.deadline_description}</div>
                            <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                              <span>Trigger: {DEADLINE_TRIGGER_LABELS[d.trigger_type]}</span>
                              <span>+{d.trigger_offset_days} days</span>
                              <span className="capitalize">{d.filing_window_type}</span>
                              {!d.active && <Badge className="text-[10px] bg-muted text-muted-foreground">Inactive</Badge>}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditingDeadline(d); setShowDeadlineForm(true); }}>Edit</Button>
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => { if (confirm('Delete?')) deleteDeadline.mutate(d.id); }}>Del</Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </TabsContent>

                {/* ── Instructions Tab ── */}
                <TabsContent value="instructions" className="mt-4 space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="text-sm font-medium">{blocks.length} instruction block{blocks.length !== 1 ? 's' : ''}</div>
                    <Button size="sm" onClick={() => { setEditingBlock(null); setShowBlockForm(true); }}>
                      <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Block
                    </Button>
                  </div>

                  {showBlockForm && (
                    <Card className="p-4">
                      <div className="font-semibold text-sm mb-4">{editingBlock?.id ? 'Edit Block' : 'New Instruction Block'}</div>
                      <InstructionBlockForm
                        block={editingBlock}
                        ruleSetId={selectedRuleSet.id}
                        onSave={(data) => saveBlock.mutate(data)}
                        onCancel={() => { setShowBlockForm(false); setEditingBlock(null); }}
                        isSaving={saveBlock.isPending}
                      />
                    </Card>
                  )}

                  <div className="space-y-2">
                    {blocks.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">No instruction blocks yet.</div>
                    ) : blocks.map(b => (
                      <Card key={b.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <Badge variant="outline" className="text-[10px]">{INSTRUCTION_TYPE_LABELS[b.instruction_type]}</Badge>
                              {!b.active && <Badge className="text-[10px] bg-muted text-muted-foreground">Inactive</Badge>}
                            </div>
                            <div className="font-medium text-sm">{b.title}</div>
                            <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{b.body}</div>
                          </div>
                          <div className="flex gap-1 flex-shrink-0">
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditingBlock(b); setShowBlockForm(true); }}>Edit</Button>
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => { if (confirm('Delete?')) deleteBlock.mutate(b.id); }}>Del</Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </TabsContent>

                {/* ── Preview Tab ── */}
                <TabsContent value="preview" className="mt-4">
                  <RuleEnginePreview rules={rules} deadlineRules={deadlines} ruleSet={selectedRuleSet} />
                </TabsContent>

                {/* ── Validation Tab ── */}
                <TabsContent value="validation" className="mt-4 space-y-4">
                  <RuleSetValidationPanel ruleSet={selectedRuleSet} rules={rules} deadlineRules={deadlines} instructionBlocks={blocks} />
                  <Card className="p-4">
                    <div className="font-semibold text-sm mb-3">Change Validation Status</div>
                    <div className="flex gap-2 flex-wrap">
                      {Object.entries(VALIDATION_STATUS_LABELS).map(([k, l]) => (
                        <Button
                          key={k}
                          size="sm"
                          variant={selectedRuleSet.validation_status === k ? 'default' : 'outline'}
                          onClick={() => saveRuleSet.mutate({ ...selectedRuleSet, validation_status: k })}
                        >
                          {l}
                        </Button>
                      ))}
                    </div>
                  </Card>
                </TabsContent>

                {/* ── History Tab ── */}
                <TabsContent value="history" className="mt-4">
                  <RuleVersionHistory ruleSetId={selectedRuleSet.id} />
                </TabsContent>
              </Tabs>
            </div>
          )}

          {!selectedRuleSet && !showRuleSetForm && (
            <div className="flex flex-col items-center justify-center py-24 text-muted-foreground text-sm text-center">
              <Layers className="w-10 h-10 mb-4 opacity-30" />
              <div>Select a rule set on the left, or create a new one.</div>
              <div className="text-xs mt-2">Use the seed buttons to bootstrap CA or FL default rules.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Rule Set Metadata Form ────────────────────────────────────────────────────
function RuleSetMetadataForm({ ruleSet, counties, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({ ...EMPTY_RULESET, ...ruleSet });

  const handleSave = () => onSave(form);

  const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];

  return (
    <Card className="p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div className="font-semibold">{form.id ? 'Edit Rule Set' : 'New Rule Set'}</div>
        <Button variant="ghost" size="sm" onClick={onCancel}><ChevronLeft className="w-4 h-4" /></Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Scope *</Label>
          <Select value={form.scope} onValueChange={v => setForm(f => ({ ...f, scope: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(RULE_SCOPE).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>State *</Label>
          <Select value={form.state} onValueChange={v => setForm(f => ({ ...f, state: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{US_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {form.scope === 'county_override' && (
          <>
            <div>
              <Label>County Name</Label>
              <Input className="mt-1" value={form.county_name || ''} onChange={e => setForm(f => ({ ...f, county_name: e.target.value }))} placeholder="e.g. San Bernardino County" />
            </div>
            <div>
              <Label>County Slug</Label>
              <Input className="mt-1" value={form.county_slug || ''} onChange={e => setForm(f => ({ ...f, county_slug: e.target.value }))} placeholder="e.g. san-bernardino-ca" />
            </div>
          </>
        )}
        <div>
          <Label>Claim Type *</Label>
          <Select value={form.claim_type} onValueChange={v => setForm(f => ({ ...f, claim_type: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(CLAIM_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Validation Status</Label>
          <Select value={form.validation_status} onValueChange={v => setForm(f => ({ ...f, validation_status: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(VALIDATION_STATUS_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Version Label</Label>
          <Input className="mt-1" value={form.version_label || ''} onChange={e => setForm(f => ({ ...f, version_label: e.target.value }))} placeholder="v1" />
        </div>
        <div>
          <Label>Effective Date</Label>
          <Input type="date" className="mt-1" value={form.effective_date || ''} onChange={e => setForm(f => ({ ...f, effective_date: e.target.value }))} />
        </div>
        <div>
          <Label>Last Reviewed At</Label>
          <Input type="date" className="mt-1" value={form.last_reviewed_at || ''} onChange={e => setForm(f => ({ ...f, last_reviewed_at: e.target.value }))} />
        </div>
        <div>
          <Label>Maintained By</Label>
          <Input className="mt-1" value={form.maintained_by || ''} onChange={e => setForm(f => ({ ...f, maintained_by: e.target.value }))} />
        </div>
        <div>
          <Label>State Law Citation</Label>
          <Input className="mt-1" value={form.state_law_citation || ''} onChange={e => setForm(f => ({ ...f, state_law_citation: e.target.value }))} placeholder="e.g. CA R&T Code §4674" />
        </div>
      </div>

      {/* Filing Info */}
      <div className="border-t border-border pt-4">
        <div className="text-sm font-semibold mb-3">Filing / Mailing Info</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Filing Office</Label><Input className="mt-1" value={form.filing_office || ''} onChange={e => setForm(f => ({ ...f, filing_office: e.target.value }))} /></div>
          <div><Label>Department</Label><Input className="mt-1" value={form.filing_department || ''} onChange={e => setForm(f => ({ ...f, filing_department: e.target.value }))} /></div>
          <div className="sm:col-span-2"><Label>Mailing Address</Label><Input className="mt-1" value={form.filing_address || ''} onChange={e => setForm(f => ({ ...f, filing_address: e.target.value }))} /></div>
          <div><Label>Phone</Label><Input className="mt-1" value={form.filing_phone || ''} onChange={e => setForm(f => ({ ...f, filing_phone: e.target.value }))} /></div>
          <div><Label>Email</Label><Input className="mt-1" value={form.filing_email || ''} onChange={e => setForm(f => ({ ...f, filing_email: e.target.value }))} /></div>
        </div>
      </div>

      {/* Flags */}
      <div className="border-t border-border pt-4">
        <div className="text-sm font-semibold mb-3">Filing Flags</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ['active', 'Rule Set Active'],
            ['notarized_claim_form_required', 'Notarized Claim Form Required'],
            ['separate_claim_per_parcel', 'Separate Claim Per Parcel'],
            ['originals_required', 'Originals Required'],
            ['files_reviewed_only_after_deadline', 'Files Reviewed Only After Deadline'],
            ['allows_assignment', 'Allows Assignment'],
            ['must_be_postmarked_by_deadline', 'Must Be Postmarked by Deadline'],
            ['must_be_received_by_deadline', 'Must Be Received by Deadline'],
            ['in_person_allowed', 'In-Person Filing Allowed'],
            ['portal_allowed', 'Portal Filing Allowed'],
          ].map(([key, lbl]) => (
            <div key={key} className="flex items-center gap-2">
              <Switch checked={!!form[key]} onCheckedChange={v => setForm(f => ({ ...f, [key]: v }))} />
              <Label className="text-sm">{lbl}</Label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label>Notes</Label>
        <Textarea className="mt-1" rows={3} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>

      <div className="flex gap-2">
        <Button onClick={handleSave} disabled={isSaving}>
          <Save className="w-3.5 h-3.5 mr-1.5" /> {isSaving ? 'Saving…' : form.id ? 'Save Changes' : 'Create Rule Set'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </Card>
  );
}
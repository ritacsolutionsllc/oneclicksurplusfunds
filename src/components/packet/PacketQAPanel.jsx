import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  CheckCircle2, XCircle, AlertTriangle, FlaskConical, ChevronDown, ChevronRight,
  Save, Play, ClipboardCheck, Eye, FileText
} from 'lucide-react';
import { validateCountyRules, computeChecklist, computeRedFlags, QA_SCENARIOS } from '@/lib/packetRulesEngine';
import { validateTemplate, QA_STATUSES } from '@/lib/pdfTemplateEngine';
import PdfTemplateMapper from '@/components/packet/PdfTemplateMapper';

const SCENARIO_LABELS = {
  owner_basic: 'Owner (basic)',
  heir_probate: 'Heir with probate',
  lienholder_recorded: 'Lienholder (recorded)',
  assignee_with_assignment: 'Assignee with notarized assignment',
  poa_representative: 'POA representative',
};

const TABS = [
  { key: 'rules', label: 'Rules QA', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
  { key: 'template', label: 'PDF Template', icon: <FileText className="w-3.5 h-3.5" /> },
];

export default function PacketQAPanel({ county, rules, template, onSaveRulesJson, onSaveTemplate }) {
  const [activeTab, setActiveTab] = useState('rules');
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(county?.packet_rules_json || rules || {}, null, 2)
  );
  const [jsonError, setJsonError] = useState(null);
  const [activeScenario, setActiveScenario] = useState(null);
  const [scenarioAnswers, setScenarioAnswers] = useState(null);
  const [expanded, setExpanded] = useState({ validation: true, json: false, scenario: false });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const validationChecks = validateCountyRules(rules);
  const passCount = validationChecks.filter(c => c.status === 'pass').length;
  const warnCount = validationChecks.filter(c => c.status === 'warning').length;
  const failCount = validationChecks.filter(c => c.status === 'fail').length;

  const templateChecks = validateTemplate(template);
  const tPass = templateChecks.filter(c => c.status === 'pass').length;
  const tWarn = templateChecks.filter(c => c.status === 'warning').length;
  const tFail = templateChecks.filter(c => c.status === 'fail').length;

  const handleValidateJson = () => {
    try { JSON.parse(jsonText); setJsonError(null); } catch (e) { setJsonError(e.message); }
  };

  const handleRunScenario = (key) => {
    setActiveScenario(key);
    setScenarioAnswers(QA_SCENARIOS[key]);
    setExpanded(e => ({ ...e, scenario: true }));
  };

  const handleSave = async () => {
    try { JSON.parse(jsonText); } catch (e) { setJsonError(e.message); return; }
    setSaving(true);
    await onSaveRulesJson(jsonText);
    setSaving(false);
    setSaveMsg('Saved!');
    setTimeout(() => setSaveMsg(''), 2000);
  };

  const scenarioChecklist = scenarioAnswers && rules ? computeChecklist(rules, scenarioAnswers.claimant_role, scenarioAnswers) : [];
  const scenarioRedFlags = scenarioAnswers && rules ? computeRedFlags(rules, scenarioAnswers.claimant_role, scenarioAnswers) : [];
  const toggle = (key) => setExpanded(e => ({ ...e, [key]: !e[key] }));

  return (
    <div className="mt-8 space-y-4 border-t border-border pt-8">
      {/* QA header */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <FlaskConical className="w-4 h-4 text-primary" />
          Admin QA Mode — {county?.name}, {county?.state}
        </div>
        <Badge className="bg-pro-soft text-pro border-pro-soft text-[10px]">Admin only</Badge>
      </div>

      {/* Tab navigation */}
      <div className="flex gap-1 border-b border-border">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.key === 'rules' && (
              <span className="ml-1 text-[10px] text-muted-foreground">
                {passCount}✓ {warnCount}! {failCount}✗
              </span>
            )}
            {tab.key === 'template' && (
              <span className="ml-1 text-[10px] text-muted-foreground">
                {tPass}✓ {tWarn}! {tFail}✗
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Rules QA Tab ── */}
      {activeTab === 'rules' && (
        <div className="space-y-4">
          {/* Validation checks */}
          <SectionToggle title="QA Validation" icon={<ClipboardCheck className="w-4 h-4" />} open={expanded.validation} onToggle={() => toggle('validation')}>
            <div className="space-y-2">
              {validationChecks.map((check, i) => (
                <div key={i} className="flex items-start gap-3 text-sm">
                  {check.status === 'pass' && <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />}
                  {check.status === 'warning' && <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />}
                  {check.status === 'fail' && <XCircle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />}
                  <div className="flex-1">
                    <span className={`font-medium ${check.status === 'pass' ? 'text-foreground' : check.status === 'warning' ? 'text-warning' : 'text-critical'}`}>
                      {check.label}
                    </span>
                    {check.note && <div className="text-xs text-muted-foreground mt-0.5">{check.note}</div>}
                  </div>
                  <Badge variant="outline" className={`text-[10px] ${
                    check.status === 'pass' ? 'border-success text-success' :
                    check.status === 'warning' ? 'border-warning text-warning' : 'border-critical text-critical'
                  }`}>{check.status}</Badge>
                </div>
              ))}
            </div>
          </SectionToggle>

          {/* JSON editor */}
          <SectionToggle title="County Rules JSON Editor" icon={<Eye className="w-4 h-4" />} open={expanded.json} onToggle={() => toggle('json')}>
            <div className="space-y-3">
              <Textarea
                value={jsonText}
                onChange={e => { setJsonText(e.target.value); setJsonError(null); }}
                className="font-mono text-xs resize-none"
                rows={16}
              />
              {jsonError && (
                <div className="flex items-center gap-2 text-xs text-critical bg-critical-soft border border-critical-soft rounded px-3 py-2">
                  <XCircle className="w-3.5 h-3.5" /> {jsonError}
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={handleValidateJson}>Validate JSON</Button>
                <Button size="sm" onClick={handleSave} disabled={saving}>
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  {saving ? 'Saving…' : saveMsg || 'Save Rules to County Record'}
                </Button>
              </div>
            </div>
          </SectionToggle>

          {/* Sample scenarios */}
          <SectionToggle title="Run QA Scenario" icon={<Play className="w-4 h-4" />} open={expanded.scenario} onToggle={() => toggle('scenario')}>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {Object.entries(SCENARIO_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => handleRunScenario(key)}
                    className={`px-3 py-1.5 text-xs rounded-md border transition-colors font-medium ${
                      activeScenario === key
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border hover:border-primary/40 hover:bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {activeScenario && scenarioAnswers && rules && (
                <div className="border border-border rounded-lg p-4 space-y-4 bg-muted/20">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                    Scenario: {SCENARIO_LABELS[activeScenario]}
                  </div>
                  {scenarioRedFlags.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold">Red flags triggered:</div>
                      {scenarioRedFlags.map((f, i) => (
                        <div key={i} className={`flex items-start gap-2 text-xs ${f.severity === 'critical' ? 'text-critical' : 'text-warning'}`}>
                          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                          {f.message}
                        </div>
                      ))}
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-semibold mb-2">Checklist ({scenarioChecklist.length} items):</div>
                    <div className="space-y-1.5">
                      {scenarioChecklist.map((item, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0 mt-0.5" />
                          <span className={item.conditional ? 'text-warning' : 'text-foreground'}>
                            {item.doc}{item.conditional && ' (conditional)'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </SectionToggle>
        </div>
      )}

      {/* ── PDF Template Tab ── */}
      {activeTab === 'template' && (
        <PdfTemplateMapper
          county={county}
          template={template}
          onSave={onSaveTemplate}
        />
      )}
    </div>
  );
}

function SectionToggle({ title, icon, open, onToggle, children }) {
  return (
    <Card className="overflow-hidden">
      <button
        className="w-full flex items-center gap-2 p-4 text-sm font-medium text-left hover:bg-muted/30 transition-colors"
        onClick={onToggle}
      >
        {icon}
        {title}
        <span className="ml-auto">
          {open ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </span>
      </button>
      {open && <div className="px-4 pb-4 border-t border-border pt-4">{children}</div>}
    </Card>
  );
}
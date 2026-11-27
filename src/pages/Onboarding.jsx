import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import OnboardingStepRole from '@/components/onboarding/OnboardingStepRole';
import OnboardingStepState from '@/components/onboarding/OnboardingStepState';
import OnboardingStepTeam from '@/components/onboarding/OnboardingStepTeam';
import OnboardingStepSource from '@/components/onboarding/OnboardingStepSource';
import OnboardingStepPlan from '@/components/onboarding/OnboardingStepPlan';
import OnboardingFunnel from '@/components/onboarding/OnboardingFunnel';

export default function Onboarding() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState('funnel'); // 'funnel' | 'preferences'
  const [step, setStep] = useState(0);
  const [accountType, setAccountType] = useState(null); // 'individual' | 'agency'
  const [state, setState] = useState(null);
  const [source, setSource] = useState(null);
  const [plan, setPlan] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [teamSeats, setTeamSeats] = useState(3);
  const [saving, setSaving] = useState(false);

  const chooseRole = (role) => {
    setAccountType(role);
    // Agency teams start on the agency plan; switching back to solo clears it
    // so nobody is pushed into a team plan by a stale selection.
    if (role === 'agency') setPlan('agency');
    else if (plan === 'agency') setPlan(null);
  };

  // The step list branches on role: agency setups add a team workspace step.
  const steps = useMemo(() => {
    const list = [
      {
        key: 'role',
        label: 'You',
        canNext: !!accountType,
        render: () => <OnboardingStepRole value={accountType} onChange={chooseRole} />,
      },
      {
        key: 'state',
        label: 'State',
        canNext: !!state,
        render: () => <OnboardingStepState value={state} onChange={setState} />,
      },
    ];

    if (accountType === 'agency') {
      list.push({
        key: 'team',
        label: 'Team',
        canNext: teamName.trim().length > 1,
        render: () => (
          <OnboardingStepTeam
            name={teamName}
            onNameChange={setTeamName}
            seats={teamSeats}
            onSeatsChange={setTeamSeats}
          />
        ),
      });
    }

    list.push(
      {
        key: 'source',
        label: 'Lead source',
        canNext: !!source,
        render: () => <OnboardingStepSource value={source} onChange={setSource} />,
      },
      {
        key: 'plan',
        label: 'Plan',
        canNext: !!plan,
        render: () => (
          <OnboardingStepPlan
            value={plan}
            onChange={setPlan}
            recommendedKey={accountType === 'agency' ? 'agency' : undefined}
          />
        ),
      }
    );

    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountType, state, source, plan, teamName, teamSeats]);

  if (phase === 'funnel') {
    return <OnboardingFunnel onComplete={() => setPhase('preferences')} />;
  }

  // Clamp in case the step list shrank (agency → individual) while mid-flow.
  const index = Math.min(step, steps.length - 1);
  const current = steps[index];
  const isLast = index === steps.length - 1;

  const finish = async () => {
    setSaving(true);
    const payload = {
      account_type: accountType,
      onboarding_state: state,
      onboarding_source: source,
      onboarding_completed: true,
    };
    if (accountType === 'agency') {
      payload.team_name = teamName.trim();
      payload.team_seats = teamSeats;
    }
    try {
      await base44.auth.updateMe(payload).catch(() => {});
    } finally {
      setSaving(false);
    }
    if (plan && plan !== 'free') navigate('/upgrade');
    else if (accountType === 'agency') navigate('/team');
    else navigate('/dashboard');
  };

  return (
    <div className="animate-fade-in max-w-2xl mx-auto px-6 py-10 lg:py-16">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-8 flex-wrap">
        {steps.map((s, i) => (
          <React.Fragment key={s.key}>
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${i <= index ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                {i + 1}
              </div>
              <span className={`text-sm ${i === index ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>{s.label}</span>
            </div>
            {i < steps.length - 1 && <div className="flex-1 h-px bg-border min-w-4" />}
          </React.Fragment>
        ))}
      </div>

      <Card className="p-6 lg:p-8">
        {current.render()}

        <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(0, Math.min(s, index) - 1))}
            disabled={index === 0}
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </Button>
          {!isLast ? (
            <Button onClick={() => setStep(index + 1)} disabled={!current.canNext}>
              Continue <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={finish} disabled={!current.canNext || saving}>
              {saving ? 'Setting up…' : plan === 'free' ? 'Start recovering' : 'Continue to checkout'}
            </Button>
          )}
        </div>
      </Card>

      <p className="text-center text-sm text-muted-foreground mt-6">
        {accountType === 'agency'
          ? "We'll set up a shared workspace, then you can invite your team."
          : "Start your first recovery case — we'll set up your workspace based on your answers."}
      </p>
    </div>
  );
}
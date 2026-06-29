import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import OnboardingStepState from '@/components/onboarding/OnboardingStepState';
import OnboardingStepSource from '@/components/onboarding/OnboardingStepSource';
import OnboardingStepPlan from '@/components/onboarding/OnboardingStepPlan';
import OnboardingFunnel from '@/components/onboarding/OnboardingFunnel';

const STEPS = ['State', 'Lead source', 'Plan'];

export default function Onboarding() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState('funnel'); // 'funnel' | 'preferences'
  const [step, setStep] = useState(0);
  const [state, setState] = useState(null);
  const [source, setSource] = useState(null);
  const [plan, setPlan] = useState(null);
  const [saving, setSaving] = useState(false);

  // Show conversion funnel first, then preferences
  if (phase === 'funnel') {
    return (
      <OnboardingFunnel
        onComplete={() => setPhase('preferences')}
      />
    );
  }

  const canNext = (step === 0 && state) || (step === 1 && source) || (step === 2 && plan);

  const finish = async () => {
    setSaving(true);
    try {
      await base44.auth.updateMe({
        onboarding_state: state,
        onboarding_source: source,
        onboarding_completed: true,
      }).catch(() => {});
    } finally {
      setSaving(false);
      if (plan === 'free') navigate('/dashboard');
      else navigate('/upgrade');
    }
  };

  return (
    <div className="animate-fade-in max-w-2xl mx-auto px-6 py-10 lg:py-16">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((label, i) => (
          <React.Fragment key={label}>
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${i <= step ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                {i + 1}
              </div>
              <span className={`text-sm ${i === step ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>{label}</span>
            </div>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border" />}
          </React.Fragment>
        ))}
      </div>

      <Card className="p-6 lg:p-8">
        {step === 0 && <OnboardingStepState value={state} onChange={setState} />}
        {step === 1 && <OnboardingStepSource value={source} onChange={setSource} />}
        {step === 2 && <OnboardingStepPlan value={plan} onChange={setPlan} />}

        <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            <ChevronLeft className="w-4 h-4" /> Back
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
              Continue <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={finish} disabled={!canNext || saving}>
              {saving ? 'Setting up…' : plan === 'free' ? 'Start recovering' : 'Continue to checkout'}
            </Button>
          )}
        </div>
      </Card>

      <p className="text-center text-sm text-muted-foreground mt-6">
        Start your first recovery case — we'll set up your workspace based on your answers.
      </p>
    </div>
  );
}
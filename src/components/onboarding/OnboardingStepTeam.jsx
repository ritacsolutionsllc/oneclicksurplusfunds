import React from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Users, Mail } from 'lucide-react';

const SEAT_OPTIONS = [2, 3, 5, 10];

export default function OnboardingStepTeam({ name, onNameChange, seats, onSeatsChange }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1">Set up your team workspace</h2>
      <p className="text-muted-foreground mb-6">
        Your claims, leads, and documents will be shared with the people you invite.
      </p>

      <label className="block text-sm font-medium text-foreground mb-2" htmlFor="team-name">
        Workspace name
      </label>
      <Input
        id="team-name"
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder="e.g. Northstar Recovery Group"
        maxLength={80}
        autoFocus
      />

      <div className="mt-6">
        <div className="flex items-center gap-2 mb-2">
          <Users className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-foreground">How many seats do you need?</span>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Seats are how many people can sign in to this workspace. You can add more later.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {SEAT_OPTIONS.map((n) => (
            <button
              key={n}
              onClick={() => onSeatsChange(n)}
              className={cn(
                'px-3 py-2.5 rounded-lg border text-sm font-medium transition-all',
                seats === n
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/40'
              )}
            >
              {n === 10 ? '10+' : n}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
        <Mail className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground">
          You'll invite teammates from the Team page right after setup — each invite gets its own
          role (owner, manager, or VA) so permissions are set before they sign in.
        </p>
      </div>
    </div>
  );
}
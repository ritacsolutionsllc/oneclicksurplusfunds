import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Lightbulb } from 'lucide-react';
import { toast } from 'sonner';

export default function SuggestionRewardsCard() {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Shares the referral card's query key + cache so the dashboard makes one
  // referralDashboard call instead of two (each one is several entity reads).
  const { data } = useQuery({
    queryKey: ['referral_dashboard'],
    queryFn: async () => (await base44.functions.invoke('referralDashboard', {})).data,
    staleTime: 5 * 60 * 1000,
  });

  const submit = useMutation({
    mutationFn: () => base44.functions.invoke('submitSuggestion', { title, description }),
    onSuccess: () => {
      toast.success('Suggestion submitted');
      setTitle('');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['referral_dashboard'] });
    },
    onError: (error) => toast.error(error?.response?.data?.error || 'Could not submit suggestion'),
  });

  return (
    <Card className="p-5 lg:p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-warning-soft flex items-center justify-center flex-shrink-0">
          <Lightbulb className="w-5 h-5 text-warning" />
        </div>
        <div>
          <h2 className="font-display text-2xl">Earn Pro with suggestions.</h2>
          <p className="text-sm text-muted-foreground mt-1">If your idea gets implemented, you earn one free month of Pro membership.</p>
        </div>
      </div>

      <div className="mt-5 grid lg:grid-cols-2 gap-5">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit.mutate();
          }}
        >
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Suggestion title" aria-label="Suggestion title" maxLength={200} />
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the improvement and why it matters…" rows={5} maxLength={4000} />
          <Button type="submit" disabled={submit.isPending}>{submit.isPending ? 'Submitting…' : 'Submit suggestion'}</Button>
        </form>

        <div className="rounded-lg border border-border overflow-hidden">
          <div className="px-4 py-3 bg-muted/30 text-sm font-medium">My suggestions</div>
          <div className="divide-y divide-border max-h-64 overflow-auto">
            {(data?.suggestions || []).length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground">No suggestions submitted yet.</div>
            ) : (
              data.suggestions.slice(0, 8).map((suggestion) => (
                <div key={suggestion.id} className="p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium">{suggestion.title}</div>
                    <Badge variant="outline" className="capitalize">{suggestion.status}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Reward: {suggestion.reward_status}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
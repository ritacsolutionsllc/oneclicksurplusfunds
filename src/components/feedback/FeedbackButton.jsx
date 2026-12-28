import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MessageSquare } from 'lucide-react';
import { toast } from 'sonner';

export default function FeedbackButton() {
  const { data: user } = useCurrentUser();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('idea');
  const [message, setMessage] = useState('');

  const submit = useMutation({
    mutationFn: () =>
      base44.entities.Feedback.create({
        type,
        message: message.trim(),
        page_path: location.pathname,
        user_email: user?.email,
        user_plan: user?.plan,
        status: 'new',
      }),
    onSuccess: () => {
      toast.success("Thanks — we read every one.");
      setOpen(false);
      setMessage('');
      setType('idea');
    },
    onError: () => toast.error('Could not send feedback'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error('Please share a little detail');
      return;
    }
    submit.mutate();
  };

  // Hide on the public sign page where there's no app chrome.
  if (location.pathname.startsWith('/sign/')) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-24 lg:bottom-8 z-40 inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground shadow-lg px-4 py-2.5 text-sm hover:bg-primary/90 transition-colors"
        aria-label="Send feedback"
      >
        <MessageSquare className="w-4 h-4" />
        <span className="hidden sm:inline">Feedback</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Send us feedback</DialogTitle>
            <DialogDescription>Ideas, bugs, or anything you wish worked differently. We actually read these.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="idea">💡 Idea / feature request</SelectItem>
                  <SelectItem value="bug">🐞 Bug or issue</SelectItem>
                  <SelectItem value="question">❓ Question</SelectItem>
                  <SelectItem value="praise">⭐ Something working great</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Your message</Label>
              <Textarea
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what's on your mind…"
                maxLength={4000}
              />
              <div className="text-xs text-muted-foreground text-right">{message.length}/4000</div>
            </div>
            <div className="text-xs text-muted-foreground">
              Submitted from <span className="font-mono">{location.pathname}</span>
              {user?.email ? <> as <span className="font-mono">{user.email}</span></> : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submit.isPending}>{submit.isPending ? 'Sending…' : 'Send feedback'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
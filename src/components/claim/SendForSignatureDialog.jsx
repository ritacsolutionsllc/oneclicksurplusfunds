import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function SendForSignatureDialog({ open, onOpenChange, defaultName, onConfirm, isPending }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState(defaultName || '');

  React.useEffect(() => { setName(defaultName || ''); }, [defaultName, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    onConfirm({ recipient_email: email.trim(), recipient_name: name.trim() || null });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Send for signature</DialogTitle>
          <DialogDescription>
            Enter the claimant's email. We'll auto-send a reminder if they haven't signed within 48 hours.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Recipient email *</Label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="claimant@example.com"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>Recipient name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Margaret Chen" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Creating link…' : 'Create sign link'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
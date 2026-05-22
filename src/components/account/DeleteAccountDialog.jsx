import React, { useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function DeleteAccountDialog({ open, onOpenChange, userEmail }) {
  const [confirmation, setConfirmation] = useState('');
  const isConfirmed = confirmation === 'DELETE';

  const handleDelete = async () => {
    toast.info('Account deletion request submitted. You will receive a confirmation email shortly.');
    // Send deletion request email to admin
    await base44.integrations.Core.SendEmail({
      to: userEmail,
      subject: 'Account Deletion Request',
      body: `Your account deletion request has been received. We will process it within 7 business days.\n\nIf you did not request this, please contact support immediately.`,
    });
    base44.auth.logout('/');
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive">Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This action is <span className="font-semibold">permanent and cannot be undone</span>.
            All your claims, leads, agreements, and data will be permanently removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="py-3">
          <label className="text-sm text-muted-foreground mb-2 block">
            Type <span className="font-mono font-semibold text-foreground">DELETE</span> to confirm:
          </label>
          <Input
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            placeholder="DELETE"
            className="font-mono"
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setConfirmation('')}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={!isConfirmed}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
          >
            Delete my account
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
import React from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function SupportTierPanel({ user, userIsPro }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 font-medium text-foreground">
        <LifeBuoy className="w-4 h-4 text-primary" aria-hidden="true" />
        {userIsPro ? 'Priority support is on' : 'Email support for everyone'}
      </div>
      <p className="text-sm text-muted-foreground mt-2">
        {user
          ? 'Open a ticket to keep the conversation and replies in your account, or use the chat button in the app for quick answers.'
          : 'Use the form or email us. Once you have an account you can also open support tickets.'}
      </p>
      {user && <Button asChild size="sm" variant="outline" className="mt-4"><Link to="/support">Open a ticket</Link></Button>}
    </Card>
  );
}

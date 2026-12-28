import React from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function SupportCard({ userIsPro }) {
  return (
    <Card className="p-5">
      <h3 className="font-display text-xl flex items-center gap-2">
        <LifeBuoy className="w-4 h-4 text-primary" aria-hidden="true" /> Need help?
      </h3>
      <p className="text-sm text-muted-foreground mt-1 max-w-md">
        {userIsPro
          ? 'Your plan includes priority support. Open a ticket and it goes to the front of the queue.'
          : 'Open a ticket or email us. Pro and Agency plans include priority support.'}
      </p>
      <div className="flex flex-wrap gap-2 mt-4">
        <Button asChild size="sm"><Link to="/support">Open a ticket</Link></Button>
        <Button asChild size="sm" variant="outline"><Link to="/knowledge-base">Search help</Link></Button>
      </div>
    </Card>
  );
}

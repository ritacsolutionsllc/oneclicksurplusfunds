import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function AudienceSplit() {
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <Card className="p-7 flex flex-col items-start">
        <h3 className="font-display text-2xl text-foreground mb-2">For recovery professionals</h3>
        <p className="text-muted-foreground leading-relaxed mb-6 flex-1">
          Lead data, research tools, and a claim workspace for agents, firms, and teams who file on behalf of owners.
        </p>
        <Button asChild><Link to="/signup">Start Free</Link></Button>
      </Card>
      <Card className="p-7 flex flex-col items-start">
        <h3 className="font-display text-2xl text-foreground mb-2">For property owners</h3>
        <p className="text-muted-foreground leading-relaxed mb-6 flex-1">
          Enter your parcel ID to look for a possible match. A match isn't proof that you're owed money. The county or court decides
          that, and you can ask it how to file a claim yourself.
        </p>
        <Button asChild variant="outline"><Link to="/find-funds">Search for a match</Link></Button>
      </Card>
    </div>
  );
}

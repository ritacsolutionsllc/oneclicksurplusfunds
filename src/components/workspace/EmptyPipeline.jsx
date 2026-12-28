import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Plus } from 'lucide-react';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';

// Lead Finder and CSV import need a paid plan, so Free accounts are offered steps they can take now.
export default function EmptyPipeline({ onNewClaim, canUseLeads }) {
  return (
    <EmptyState
      icon={Briefcase}
      title="No opportunities yet"
      description={canUseLeads
        ? 'Find a surplus lead or import your existing records to get started.'
        : 'Add a claim you already have, or find a county surplus list to get started.'}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {canUseLeads ? (
            <>
              <Button asChild><Link to="/leads">Find Leads</Link></Button>
              <Button asChild variant="outline"><Link to="/leads?import=1">Import CSV</Link></Button>
              <NewClaimButton onClick={onNewClaim} variant="outline" />
            </>
          ) : (
            <>
              <NewClaimButton onClick={onNewClaim} />
              <Button asChild variant="outline"><Link to="/county-guides">Browse county guides</Link></Button>
            </>
          )}
          <Button asChild variant="ghost"><Link to="/how-it-works">View Tutorial</Link></Button>
        </div>
      }
    />
  );
}

function NewClaimButton({ onClick, variant }) {
  return <Button variant={variant} onClick={onClick}><Plus className="w-4 h-4 mr-1.5" /> New claim</Button>;
}

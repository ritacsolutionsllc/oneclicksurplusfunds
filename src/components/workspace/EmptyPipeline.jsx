import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Plus } from 'lucide-react';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';

export default function EmptyPipeline({ onNewClaim }) {
  return (
    <EmptyState
      icon={Briefcase}
      title="No opportunities yet"
      description="Find a surplus lead or import your existing records to get started."
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild><Link to="/leads">Find Leads</Link></Button>
          <Button asChild variant="outline"><Link to="/leads?import=1">Import CSV</Link></Button>
          <Button variant="outline" onClick={onNewClaim}><Plus className="w-4 h-4 mr-1.5" /> New claim</Button>
          <Button asChild variant="ghost"><Link to="/how-it-works">View Tutorial</Link></Button>
        </div>
      }
    />
  );
}

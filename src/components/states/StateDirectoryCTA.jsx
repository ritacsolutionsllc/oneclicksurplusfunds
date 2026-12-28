import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, Send, ArrowRight } from 'lucide-react';

/**
 * In-app entry points shown on the public State Directory so users
 * can reach the Lead Finder and Outreach tools inside the app.
 */
export default function StateDirectoryCTA() {
  return (
    <Card className="p-6 bg-gradient-primary text-white">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div>
          <div className="text-[11px] tracking-[0.2em] uppercase opacity-80">Inside the platform</div>
          <div className="font-display text-2xl mt-1 leading-tight">
            Stop searching one state at a time.
          </div>
          <p className="text-sm opacity-90 mt-1 max-w-md">
            Use the Lead Finder to surface high-surplus claims across covered counties, then reach owners
            with the built-in Outreach tools.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <Link to="/leads">
            <Button variant="secondary" className="w-full sm:w-auto text-foreground">
              <Search className="w-4 h-4 mr-1.5" /> Open Lead Finder
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
          <Link to="/outreach">
            <Button variant="secondary" className="w-full sm:w-auto text-foreground">
              <Send className="w-4 h-4 mr-1.5" /> Go to Outreach
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
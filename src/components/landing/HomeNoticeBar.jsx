import React from 'react';
import { Info } from 'lucide-react';

export default function HomeNoticeBar() {
  return (
    <div className="bg-secondary/70 border-b border-border">
      <div className="max-w-7xl mx-auto px-5 lg:px-10 py-2 flex items-center justify-center gap-2 text-center">
        <Info className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <p className="text-xs text-muted-foreground leading-snug">
          <strong className="text-foreground/80">Not a government website.</strong>{' '}
          A private research &amp; workflow platform. Official state unclaimed-property searches are free.
        </p>
      </div>
    </div>
  );
}
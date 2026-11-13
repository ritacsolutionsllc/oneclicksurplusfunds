import React from 'react';

const REPLACES = [
  'Leads database',
  'Skip-tracing service',
  'Generic CRM',
  'E-signature app',
  'Document generator',
  'County research tools',
  'OSINT tools',
];

export default function HomeReplacesStack() {
  return (
    <section className="px-5 lg:px-10 py-12 lg:py-16 bg-muted/30 border-y border-border">
      <div className="max-w-5xl mx-auto text-center">
        <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-6">
          One login replaces:
        </h2>
        <div className="flex flex-wrap justify-center gap-x-2 gap-y-3">
          {REPLACES.map((item, i) => (
            <React.Fragment key={item}>
              <span className="px-4 py-2 rounded-full border border-border bg-card text-sm text-foreground/85 font-medium">
                {item}
              </span>
              {i < REPLACES.length - 1 && (
                <span className="text-muted-foreground self-center hidden sm:inline">·</span>
              )}
            </React.Fragment>
          ))}
        </div>
        <p className="text-sm text-muted-foreground mt-8">
          Official county lists monitored automatically · 15+ cited county claim guides · Claim packets in one click
        </p>
      </div>
    </section>
  );
}
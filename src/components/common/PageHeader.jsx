import React from 'react';

export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="border-b border-border bg-hero-gradient relative overflow-hidden">
      {/* Decorative accent line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 lg:py-14 relative">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <div className="max-w-3xl">
            {eyebrow && (
              <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase text-primary mb-3">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse-soft" />
                {eyebrow}
              </div>
            )}
            <h1 className="font-display text-4xl lg:text-5xl leading-[1.05] text-foreground">
              {title}
            </h1>
            {description && (
              <p className="text-muted-foreground mt-4 text-lg leading-relaxed max-w-2xl">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
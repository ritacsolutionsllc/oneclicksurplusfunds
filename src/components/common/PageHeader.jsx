import React from 'react';

export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="border-b border-border bg-card/60 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 lg:py-14">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <div className="max-w-3xl">
            {eyebrow && (
              <div className="text-[11px] tracking-[0.24em] uppercase text-accent-foreground/80 mb-3">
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
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
import React from 'react';

export default function BookCover3D() {
  return (
    <div className="flex justify-center" style={{ perspective: '1200px' }}>
      <div
        className="relative w-56 h-80 sm:w-64 sm:h-[22rem] transition-transform duration-500 hover:[transform:rotateY(-12deg)]"
        style={{ transformStyle: 'preserve-3d', transform: 'rotateY(-28deg) rotateX(4deg)' }}
        role="img"
        aria-label="Surplus Funds Secrets book cover"
      >
        <div className="absolute inset-0 rounded-r-md rounded-l-sm bg-sidebar border border-accent/40 shadow-2xl p-6 flex flex-col justify-between">
          <div className="text-[10px] tracking-[0.25em] text-accent font-semibold">ONECLICKSURPLUSFUNDS</div>
          <div>
            <div className="h-0.5 w-12 bg-accent mb-4" />
            <div className="font-display text-4xl leading-[0.95] text-white font-bold">Surplus Funds Secrets</div>
            <div className="mt-3 text-xs text-white/70 leading-snug">How to Find, Claim, and Profit from Unclaimed Surplus Funds</div>
          </div>
          <div className="text-[10px] text-accent font-semibold">DIGITAL PDF EDITION</div>
        </div>
        <div
          className="absolute top-0 left-0 h-full w-5 bg-primary origin-left"
          style={{ transform: 'rotateY(90deg) translateX(-10px)' }}
        />
      </div>
    </div>
  );
}
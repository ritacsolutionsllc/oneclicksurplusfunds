import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldCheck } from 'lucide-react';
import BookCover3D from '@/components/book/BookCover3D';
import { trackBook } from '@/lib/bookAnalytics';

export default function BookHero() {
  return (
    <section className="bg-sidebar text-sidebar-foreground">
      <div className="max-w-6xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-accent mb-4">
            <ShieldCheck className="w-4 h-4" /> Surplus Funds Guide
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.05] text-white">
            Discover Hidden Money Most People Never Claim
          </h1>
          <p className="mt-5 text-lg text-white/75 max-w-xl">
            Learn the exact process for locating, researching, and claiming surplus funds from foreclosure sales and tax auctions.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 font-semibold">
              <a href="#buy" onClick={() => trackBook('book_cta_download', { location: 'hero' })}>Download the Book</a>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 text-white bg-transparent hover:bg-white/10 hover:text-white">
              <Link to="/signup" onClick={() => trackBook('book_cta_signup', { location: 'hero' })}>Get Started Today</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-white/60">Instant PDF download · Secure checkout · Free chapter available</p>
        </div>
        <BookCover3D />
      </div>
    </section>
  );
}
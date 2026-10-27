import React, { useEffect } from 'react';
import PublicNav from '@/components/public/PublicNav';
import BookHero from '@/components/book/BookHero';
import BookLearn from '@/components/book/BookLearn';
import BookCover3D from '@/components/book/BookCover3D';
import BookProof from '@/components/book/BookProof';
import BookLeadForm from '@/components/book/BookLeadForm';
import BookCheckout from '@/components/book/BookCheckout';
import BookBonus from '@/components/book/BookBonus';
import BookFaq from '@/components/book/BookFaq';
import BookAuthor from '@/components/book/BookAuthor';
import BookFooter from '@/components/book/BookFooter';
import { Button } from '@/components/ui/button';
import { trackBook } from '@/lib/bookAnalytics';

export default function SurplusBook() {
  useEffect(() => {
    trackBook('book_page_view');
    let el = document.head.querySelector('meta[name="keywords"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute('name', 'keywords'); document.head.appendChild(el); }
    el.setAttribute('content', 'surplus funds, unclaimed surplus funds, foreclosure surplus funds, surplus funds recovery, surplus funds guide');
  }, []);

  return (
    <div className="book-theme bg-background text-foreground min-h-screen">
      <PublicNav />
      <BookHero />
      <BookLearn />
      <section className="bg-sidebar text-sidebar-foreground py-16">
        <div className="max-w-5xl mx-auto px-6 grid md:grid-cols-2 gap-10 items-center">
          <BookCover3D />
          <div>
            <h2 className="font-display text-3xl sm:text-4xl text-white">Surplus Funds Secrets</h2>
            <p className="mt-3 text-white/75">How to Find, Claim, and Profit from Unclaimed Surplus Funds. Written for real estate investors, entrepreneurs, side hustlers, researchers, and attorneys.</p>
            <Button asChild size="lg" className="mt-6 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold">
              <a href="#buy" onClick={() => trackBook('book_cta_download', { location: 'mockup' })}>Download the Book</a>
            </Button>
          </div>
        </div>
      </section>
      <BookProof />
      <BookLeadForm />
      <BookCheckout />
      <BookBonus />
      <BookFaq />
      <BookAuthor />
      <BookFooter />
    </div>
  );
}
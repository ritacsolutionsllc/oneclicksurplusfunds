import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { trackBook } from '@/lib/bookAnalytics';

export default function BookAuthor() {
  return (
    <section className="bg-secondary py-16">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <h2 className="font-display text-3xl sm:text-4xl text-foreground">About the Author</h2>
        <p className="mt-4 text-muted-foreground">
          Written by the team behind <strong className="text-foreground">OneClickIT</strong> and <strong className="text-foreground">OneClick Surplus Funds</strong>, technology-driven solutions that help users identify and pursue surplus funds opportunities. The platform tracks county rules, organizes leads, and manages every claim from research to payout.
        </p>
        <Button asChild size="lg" className="mt-6 bg-primary text-primary-foreground">
          <Link to="/signup" onClick={() => trackBook('book_cta_signup', { location: 'author' })}>Join the Platform Free</Link>
        </Button>
      </div>
    </section>
  );
}
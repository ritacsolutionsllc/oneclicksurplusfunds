import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AudienceSplit from '@/components/landing/AudienceSplit';
import { BRAND_NAME, OPERATOR_NAME } from '@/lib/brand';

export default function HomeFinalCTA() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-20 border-t border-border">
      <div className="max-w-5xl mx-auto">
        <h2 className="sr-only">Who it's for</h2>
        <AudienceSplit />
        <div className="mt-14 text-center">
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">Clear about what we are</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {BRAND_NAME} is a private software product operated by {OPERATOR_NAME}. It is not a government website or a
            law firm. Always confirm amounts, deadlines, and fee limits with the county.{' '}
            <Link to="/trust" className="text-primary font-medium underline underline-offset-2">Read our trust and compliance page</Link>
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-8">
            <Button asChild size="lg"><Link to="/signup">Start Free <ArrowRight className="w-4 h-4 ml-2" /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/contact">Ask a question</Link></Button>
          </div>
        </div>
      </div>
    </section>
  );
}

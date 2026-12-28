import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { trackEvent, EVENTS } from '@/lib/analytics';
import { BRAND_NAME } from '@/lib/brand';

function trackStart() {
  trackEvent(EVENTS.PRIMARY_CTA_CLICK, { cta: 'start_free', location: 'hero' });
  trackEvent(EVENTS.SIGNUP_STARTED, { source: 'hero' });
}

export default function HomeHero() {
  const { data: user } = useCurrentUser();
  return (
    <section className="relative overflow-hidden px-5 lg:px-10 pt-16 lg:pt-24 pb-8 lg:pb-12">
      <div className="absolute inset-0 bg-hero-gradient" />
      <div className="relative max-w-3xl mx-auto text-center">
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.06] text-foreground mb-5">
          Find opportunities, manage claims, and keep recovery work organized.
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8 leading-relaxed">
          {BRAND_NAME} is software for people who recover tax sale and foreclosure surplus. Search county data, research
          owners, and track every claim in one place.
        </p>
        <div className="flex flex-wrap justify-center gap-3 mb-5">
          {user ? (
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link to="/dashboard"><LayoutDashboard className="w-5 h-5 mr-2" /> Go to Dashboard</Link>
            </Button>
          ) : (
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link to="/signup" onClick={trackStart}>Start Free <ArrowRight className="w-5 h-5 ml-2" /></Link>
            </Button>
          )}
          <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
            <Link to="/how-it-works">See how it works</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          No card required. Owed money from a sale of your own property?{' '}
          <Link to="/find-funds" className="text-primary font-medium underline underline-offset-2">Check for a match</Link>
        </p>
      </div>
    </section>
  );
}

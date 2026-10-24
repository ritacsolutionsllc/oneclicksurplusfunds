import React from 'react';
import { Link } from 'react-router-dom';
import { trackEventOnce, EVENTS } from '@/lib/analytics';
import AppFooter from '@/components/layout/AppFooter';
import PublicNav from '@/components/public/PublicNav';
import HomeNoticeBar from '@/components/landing/HomeNoticeBar';
import HomeHero from '@/components/landing/HomeHero';
import HomeTrustStrip from '@/components/landing/HomeTrustStrip';
import HomeWhyDifferent from '@/components/landing/HomeWhyDifferent';
import HomePillars from '@/components/landing/HomePillars';
import HomeHowItWorks from '@/components/landing/HomeHowItWorks';
import HomeLearnPlaybooks from '@/components/landing/HomeLearnPlaybooks';
import HomeWorkspaceShowcase from '@/components/landing/HomeWorkspaceShowcase';
import HomePricingTeaser from '@/components/landing/HomePricingTeaser';
import HomeProBenefits from '@/components/landing/HomeProBenefits';
import HomeFeatureGrid from '@/components/landing/HomeFeatureGrid';
import LandingFAQ from '@/components/landing/LandingFAQ';
import HomeFinalCTA from '@/components/landing/HomeFinalCTA';
import LaunchSpecialBanner from '@/components/landing/LaunchSpecialBanner';
import HomeValueProps from '@/components/landing/HomeValueProps';
import HomeReplacesStack from '@/components/landing/HomeReplacesStack';

export default function Landing() {
  // Pricing checkout returns buyers to "/?checkout=success"; without this they landed on the
  // marketing page with no confirmation and no path to their account.
  const checkoutSuccess = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('checkout') === 'success';

  React.useEffect(() => {
    trackEventOnce('landing:/', EVENTS.LANDING_VIEW, { page: 'home', checkout_return: checkoutSuccess });
  }, [checkoutSuccess]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <HomeNoticeBar />
      <PublicNav />
      {checkoutSuccess && (
        <div role="status" className="bg-success/10 border-b border-success/30">
          <div className="max-w-7xl mx-auto px-5 lg:px-10 py-3 flex flex-wrap items-center justify-center gap-3 text-sm text-foreground">
            <span>Payment received. Your plan activates as soon as Stripe confirms it.</span>
            <Link to="/billing" className="font-semibold text-primary underline underline-offset-4">View billing</Link>
          </div>
        </div>
      )}
      <main className="flex-1">
        <LaunchSpecialBanner />
        <HomeHero />
        <HomeValueProps />
        <HomeTrustStrip />
        <HomeWhyDifferent />
        <HomePillars />
        <HomeHowItWorks />
        <HomeFeatureGrid />
        <HomeReplacesStack />
        <HomeLearnPlaybooks />
        <HomeWorkspaceShowcase />
        <HomeProBenefits />
        <HomePricingTeaser />
        <LandingFAQ />
        <HomeFinalCTA />
      </main>
      <AppFooter />
    </div>
  );
}
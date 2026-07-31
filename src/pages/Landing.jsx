import React from 'react';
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
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <HomeNoticeBar />
      <PublicNav />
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
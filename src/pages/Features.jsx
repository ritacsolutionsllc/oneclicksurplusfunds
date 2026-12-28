import React from 'react';
import AppFooter from '@/components/layout/AppFooter';
import PublicNav from '@/components/public/PublicNav';
import HomeFeatureGrid from '@/components/landing/HomeFeatureGrid';
import HomeLearnPlaybooks from '@/components/landing/HomeLearnPlaybooks';
import HomeWorkspaceShowcase from '@/components/landing/HomeWorkspaceShowcase';
import LandingFAQ from '@/components/landing/LandingFAQ';

export default function Features() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <main className="flex-1">
        <section className="px-5 lg:px-10 pt-16 lg:pt-20 pb-4 text-center max-w-3xl mx-auto">
          <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight mb-4">Everything in the workspace</h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Lead data, research, documents, and claim tracking. Each feature shows the first plan that includes it.
          </p>
        </section>
        <HomeFeatureGrid />
        <HomeWorkspaceShowcase />
        <HomeLearnPlaybooks />
        <LandingFAQ />
      </main>
      <AppFooter />
    </div>
  );
}

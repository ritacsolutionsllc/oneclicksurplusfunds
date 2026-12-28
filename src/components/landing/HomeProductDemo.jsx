import React from 'react';
import ProductDemo from '@/components/landing/ProductDemo';

export default function HomeProductDemo() {
  return (
    <section className="px-5 lg:px-10 py-12 lg:py-16">
      <div className="max-w-5xl mx-auto">
        <h2 className="font-display text-3xl lg:text-4xl text-foreground text-center mb-8">See how the work is organized</h2>
        <ProductDemo />
      </div>
    </section>
  );
}

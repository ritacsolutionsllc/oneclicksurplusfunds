import React from 'react';
import { Link } from 'react-router-dom';

export default function AppFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-card/40 mt-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <div className="font-display text-xl text-foreground">SurplusFunds</div>
          <div className="text-xs text-muted-foreground mt-1 max-w-xs">A complete recovery operating system for surplus-funds operators — leads, claimants, documents, and payouts in one workflow.</div>
        </div>
        <FooterCol title="Product" links={[
          { to: '/learn', label: 'Learn' },
          { to: '/upgrade', label: 'Plans' },
          { to: '/contact', label: 'Book a demo' },
        ]} />
        <FooterCol title="Company" links={[
          { to: '/about', label: 'About' },
          { to: '/trust', label: 'Trust & Compliance' },
          { to: '/contact', label: 'Contact' },
        ]} />
        <FooterCol title="Get started" links={[
          { to: '/signup', label: 'Create account' },
          { to: '/upgrade', label: 'See pricing' },
        ]} />
      </div>
      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-4 flex items-center justify-between gap-4 flex-wrap text-xs text-muted-foreground">
          <div>© {year} SurplusFunds · Not legal advice.</div>
          <div>Education-first platform for surplus-funds operators.</div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <div className="text-[10px] tracking-[0.22em] uppercase text-muted-foreground mb-3">{title}</div>
      <nav className="space-y-2">
        {links.map((link) => (
          <Link key={link.to + link.label} to={link.to} className="block text-foreground/80 hover:text-foreground transition-colors">
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
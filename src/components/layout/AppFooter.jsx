import React from 'react';
import { Link } from 'react-router-dom';

export default function AppFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-card/40 mt-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <div className="font-display text-xl text-foreground">OneClickSurplusFunds</div>
          <div className="text-xs text-muted-foreground mt-1 max-w-xs">The operating system for surplus funds recovery — find leads, work claims, contact owners, generate agreements, and track recoveries in one place.</div>
        </div>
        <FooterCol title="Product" links={[
          { to: '/how-it-works', label: 'How it works' },
          { to: '/learn', label: 'Learn' },
          { to: '/playbooks', label: 'County playbooks' },
          { to: '/pricing', label: 'Pricing' },
        ]} />
        <FooterCol title="Company" links={[
          { to: '/about', label: 'About' },
          { to: '/trust', label: 'Trust & Compliance' },
          { to: '/contact', label: 'Contact / Demo' },
        ]} />
        <div>
          <div className="text-[10px] tracking-[0.22em] uppercase text-muted-foreground mb-3">Get started</div>
          <nav className="space-y-2">
            <Link to="/signup" className="block text-foreground/80 hover:text-foreground transition-colors">Create account</Link>
            <Link to="/upgrade" className="block text-foreground/80 hover:text-foreground transition-colors">See pricing</Link>
            <a
              href="https://whatsapp.com/channel/0029Vb8WOyCIiRokBH5IBg3D"
              target="_blank"
              rel="noopener noreferrer"
              className="block text-green-500 hover:text-green-400 transition-colors"
            >
              WhatsApp Channel
            </a>
          </nav>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-4 flex items-center justify-between gap-4 flex-wrap text-xs text-muted-foreground">
          <div>© {year} OneClickSurplusFunds · Not legal advice or a government website.</div>
          <div>A private research &amp; workflow platform. Official state searches are free.</div>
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
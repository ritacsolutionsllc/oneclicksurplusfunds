import React from 'react';
import { Link } from 'react-router-dom';

export default function AppFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-card/40 mt-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 flex items-center justify-between gap-4 flex-wrap text-sm">
        <div className="text-muted-foreground">
          © {year} OneClickIT SurplusFunds
        </div>
        <nav className="flex items-center gap-5">
          <Link to="/about" className="text-muted-foreground hover:text-foreground transition-colors">About</Link>
          <Link to="/trust" className="text-muted-foreground hover:text-foreground transition-colors">Trust & Compliance</Link>
          <Link to="/contact" className="text-muted-foreground hover:text-foreground transition-colors">Contact</Link>
          <Link to="/upgrade" className="text-muted-foreground hover:text-foreground transition-colors">Plans</Link>
        </nav>
      </div>
    </footer>
  );
}
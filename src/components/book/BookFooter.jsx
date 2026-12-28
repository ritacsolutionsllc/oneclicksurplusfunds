import React from 'react';
import { Link } from 'react-router-dom';

export default function BookFooter() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground py-10">
      <div className="max-w-6xl mx-auto px-6 text-sm">
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-white/80">
          <Link to="/privacy" className="hover:text-accent">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-accent">Terms of Service</Link>
          <Link to="/contact" className="hover:text-accent">Contact</Link>
          <a href="#disclaimer" className="hover:text-accent">Disclaimer</a>
        </nav>
        <p id="disclaimer" className="mt-5 text-xs text-white/60 max-w-3xl">
          Disclaimer: This book and website are for general education only. They are not legal, tax, accounting, or financial advice and do not create an attorney-client relationship. Examples are illustrative and not predictions of income. Laws vary by state and county and change often. Consult a licensed attorney and tax professional before acting.
        </p>
        <p className="mt-3 text-xs text-white/50">© 2026 OneClick Surplus Funds. All rights reserved.</p>
      </div>
    </footer>
  );
}
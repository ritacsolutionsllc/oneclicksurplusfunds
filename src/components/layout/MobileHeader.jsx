import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, Menu, X } from 'lucide-react';
import AuthMenu from '@/components/layout/AuthMenu';
import ThemeToggle from '@/components/layout/ThemeToggle';

// Child routes that should show a back button
const CHILD_PREFIXES = ['/learn/', '/playbooks/', '/workspace/', '/pro/tips/'];

export default function MobileHeader({ mobileOpen, setMobileOpen }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isChild = CHILD_PREFIXES.some((p) => pathname.startsWith(p) && pathname !== p.slice(0, -1));

  return (
    <header
      className="lg:hidden fixed top-0 inset-x-0 z-40 bg-sidebar text-sidebar-foreground border-b border-sidebar-border flex items-center justify-between px-3 h-14"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center gap-1 min-w-0">
        {isChild ? (
          <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-md hover:bg-sidebar-accent/60">
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : null}
        <Link to="/dashboard" className="font-display text-lg truncate">OneClick Surplus Funds</Link>
      </div>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <AuthMenu compact />
        <button type="button" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)} className="p-2 rounded-md hover:bg-sidebar-accent/60">
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
    </header>
  );
}
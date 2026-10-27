import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Menu, X, LayoutDashboard, ArrowRight, LogIn, Search, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

const LINKS = [
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/find-funds', label: 'Find My Funds' },
  { to: '/book', label: 'Free Guide' },
  { to: '/states', label: 'State Directory' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/knowledge-base', label: 'Knowledge Base' },
  { to: '/glossary', label: 'Glossary' },
];

export default function PublicNav() {
  const [open, setOpen] = useState(false);
  const { data: user } = useCurrentUser();
  const isAuthed = !!user;

  return (
    <header className="border-b border-border sticky top-0 z-40 bg-background/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-5 lg:px-10 py-3.5 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center text-white font-display text-lg shadow-sm">
            O
          </div>
          <div className="leading-tight">
            <div className="font-display text-xl text-foreground">OneClickSurplusFunds</div>
            <div className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">Surplus recovery OS</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="px-3 py-2 rounded-md text-sm text-foreground/70 hover:text-foreground hover:bg-muted transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          {isAuthed ? (
            <>
              <Link to="/leads" className="px-3 py-2 rounded-md text-sm text-foreground/70 hover:text-foreground hover:bg-muted transition-colors flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5" /> Lead Finder
              </Link>
              <Link to="/outreach" className="px-3 py-2 rounded-md text-sm text-foreground/70 hover:text-foreground hover:bg-muted transition-colors flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" /> Outreach
              </Link>
              <Link to="/dashboard">
                <Button size="sm">
                  <LayoutDashboard className="w-4 h-4 mr-1.5" /> Go to Dashboard
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/30 font-semibold px-5"
                onClick={() => base44.auth.redirectToLogin(window.location.href)}
              >
                <LogIn className="w-4 h-4 mr-1.5" /> Log In
              </Button>
              <Link to="/signup">
                <Button size="sm" variant="outline">Start Free</Button>
              </Link>
            </>
          )}
        </div>

        <button
          className="lg:hidden p-2 -mr-2 text-foreground"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile hint bar — only for guests */}
      {!isAuthed && (
        <div className="lg:hidden flex items-center justify-between gap-3 px-5 py-2 bg-primary text-primary-foreground text-xs font-medium">
          <span>Already have an account? Tap <strong>☰</strong> (top right) for the menu.</span>
          <button
            className="shrink-0 underline underline-offset-2 font-semibold whitespace-nowrap"
            onClick={() => base44.auth.redirectToLogin(window.location.href)}
          >
            Log In →
          </button>
        </div>
      )}

      <div className={cn('lg:hidden overflow-y-auto transition-all', open ? 'max-h-[85vh] border-t border-border' : 'max-h-0')}>
        <div className="px-5 py-3 space-y-1">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block px-3 py-2.5 rounded-md text-sm text-foreground/80 hover:bg-muted"
            >
              {l.label}
            </Link>
          ))}
          <div className="space-y-2 pt-2">
            {isAuthed ? (
              <>
                <Link to="/leads" className="block" onClick={() => setOpen(false)}>
                  <Button size="sm" variant="outline" className="w-full justify-start">
                    <Search className="w-4 h-4 mr-1.5" /> Lead Finder
                  </Button>
                </Link>
                <Link to="/outreach" className="block" onClick={() => setOpen(false)}>
                  <Button size="sm" variant="outline" className="w-full justify-start">
                    <Send className="w-4 h-4 mr-1.5" /> Outreach
                  </Button>
                </Link>
                <Link to="/dashboard" className="block" onClick={() => setOpen(false)}>
                  <Button size="sm" className="w-full justify-start">
                    <LayoutDashboard className="w-4 h-4 mr-1.5" /> Go to Dashboard
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => base44.auth.redirectToLogin(window.location.href)}>
                  Log in
                </Button>
                <Link to="/signup" className="flex-1" onClick={() => setOpen(false)}>
                  <Button size="sm" className="w-full">Start Free</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
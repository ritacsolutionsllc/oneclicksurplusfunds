import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import PublicMobileMenu from '@/components/public/PublicMobileMenu';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { BRAND_NAME } from '@/lib/brand';
import { MAIN_LINKS, OWNER_LINK, RESOURCE_LINKS } from '@/lib/publicNavLinks';
import { cn } from '@/lib/utils';

const LINK_CLASS = 'px-3 py-2 rounded-md text-sm text-foreground/75 hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function PublicNav() {
  const [open, setOpen] = useState(false);
  const { data: user } = useCurrentUser();
  const { pathname } = useLocation();

  return (
    <header className="border-b border-border sticky top-0 z-40 bg-background/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-5 lg:px-10 py-3.5 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span aria-hidden="true" className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center text-white font-display text-lg shadow-sm">O</span>
          <span className="font-display text-xl text-foreground whitespace-nowrap">{BRAND_NAME}</span>
        </Link>

        <nav aria-label="Main" className="hidden lg:flex items-center gap-1">
          {MAIN_LINKS.map((l) => <NavLink key={l.to} link={l} pathname={pathname} />)}
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(LINK_CLASS, 'inline-flex items-center gap-1')}>
              Resources <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              {RESOURCE_LINKS.map((l) => (
                <DropdownMenuItem key={l.to} asChild>
                  <Link to={l.to} className="cursor-pointer">{l.label}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <NavLink link={OWNER_LINK} pathname={pathname} />
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {user ? (
            <Button asChild size="sm">
              <Link to="/dashboard"><LayoutDashboard className="w-4 h-4 mr-1.5" /> Go to Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild size="sm" variant="ghost"><Link to="/login">Log In</Link></Button>
              <Button asChild size="sm"><Link to="/signup">Start Free</Link></Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2.5 -mr-2 rounded-md text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="public-mobile-menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>
      {open && <PublicMobileMenu isAuthed={!!user} onNavigate={() => setOpen(false)} />}
    </header>
  );
}

function NavLink({ link, pathname }) {
  const active = pathname === link.to;
  return (
    <Link to={link.to} aria-current={active ? 'page' : undefined} className={cn(LINK_CLASS, 'whitespace-nowrap', active && 'text-foreground font-medium')}>
      {link.label}
    </Link>
  );
}

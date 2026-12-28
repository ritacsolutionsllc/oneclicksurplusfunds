import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MAIN_LINKS, OWNER_LINK, RESOURCE_LINKS } from '@/lib/publicNavLinks';

export default function PublicMobileMenu({ isAuthed, onNavigate }) {
  return (
    <nav id="public-mobile-menu" aria-label="Main" className="lg:hidden border-t border-border max-h-[80vh] overflow-y-auto px-5 py-3">
      {[...MAIN_LINKS, OWNER_LINK].map((l) => <MenuLink key={l.to} link={l} onNavigate={onNavigate} />)}
      <div className="px-3 pt-4 pb-1 text-xs text-muted-foreground">Resources</div>
      {RESOURCE_LINKS.map((l) => <MenuLink key={l.to} link={l} onNavigate={onNavigate} />)}
      <div className="flex gap-2 pt-4 pb-2">
        {isAuthed ? (
          <Button asChild className="flex-1"><Link to="/dashboard" onClick={onNavigate}>Go to Dashboard</Link></Button>
        ) : (
          <>
            <Button asChild variant="outline" className="flex-1"><Link to="/login" onClick={onNavigate}>Log In</Link></Button>
            <Button asChild className="flex-1"><Link to="/signup" onClick={onNavigate}>Start Free</Link></Button>
          </>
        )}
      </div>
    </nav>
  );
}

function MenuLink({ link, onNavigate }) {
  return (
    <Link to={link.to} onClick={onNavigate} className="block px-3 py-3 rounded-md text-foreground/85 hover:bg-muted">
      {link.label}
    </Link>
  );
}

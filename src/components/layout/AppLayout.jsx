import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { GraduationCap, Map, Search, Briefcase, LayoutDashboard, Settings, Menu, X, Sparkles, Microscope, Crown, Gift } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, PLAN_LABELS } from '@/lib/plan';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import AppFooter from '@/components/layout/AppFooter';
import AuthMenu from '@/components/layout/AuthMenu';
import FeedbackButton from '@/components/feedback/FeedbackButton';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/playbooks', label: 'Playbooks', icon: Map },
  { to: '/leads', label: 'Lead Finder', icon: Search },
  { to: '/research', label: 'Research Lab', icon: Microscope },
  { to: '/workspace', label: 'Workspace', icon: Briefcase },
  { to: '/pro', label: 'Pro Members', icon: Crown, proOnly: true },
  { to: '/referrals', label: 'Refer & Earn', icon: Gift },
];

export default function AppLayout() {
  const location = useLocation();
  const { data: user } = useCurrentUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const userIsPro = isPro(user?.plan);
  const isAdmin = user?.role === 'admin';

  const navLinks = (
    <nav className="space-y-1">
      {NAV.map((item) => {
        const active = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to));
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors',
              active
                ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
              item.proOnly && 'border border-accent/30 bg-accent/5 hover:bg-accent/10'
            )}
          >
            <Icon className={cn('w-4 h-4', item.proOnly && 'text-accent')} />
            <span className="flex-1">{item.label}</span>
            {item.proOnly && !userIsPro && (
              <span className="text-[9px] tracking-widest uppercase px-1.5 py-0.5 rounded bg-accent text-accent-foreground font-semibold">
                Pro
              </span>
            )}
          </Link>
        );
      })}
      {isAdmin && (
        <Link
          to="/admin"
          onClick={() => setMobileOpen(false)}
          className={cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors',
            location.pathname.startsWith('/admin')
              ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
              : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
          )}
        >
          <Settings className="w-4 h-4" />
          Admin
        </Link>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 bg-sidebar text-sidebar-foreground flex-col fixed inset-y-0 left-0 border-r border-sidebar-border">
        <div className="px-6 py-7 border-b border-sidebar-border">
          <Link to="/" className="block">
            <div className="text-[11px] tracking-[0.22em] text-sidebar-foreground/60 uppercase">OneClickIT</div>
            <div className="font-display text-2xl text-sidebar-foreground mt-1 leading-tight">
              SurplusFunds
            </div>
            <div className="text-xs text-sidebar-foreground/60 mt-0.5 italic">Training & Deal Platform</div>
          </Link>
        </div>
        <div className="flex-1 px-3 py-5 overflow-y-auto">{navLinks}</div>
        <div className="p-4 border-t border-sidebar-border">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-sidebar-primary/20 flex items-center justify-center font-display text-sidebar-primary">
                  {(user.full_name || user.email || '?')[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{user.full_name || 'Member'}</div>
                  <div className="text-xs text-sidebar-foreground/60 truncate">{user.email}</div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={cn(
                  'text-[10px] tracking-widest uppercase px-2 py-1 rounded-full',
                  userIsPro
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground font-semibold'
                    : 'bg-sidebar-accent text-sidebar-foreground/80'
                )}>
                  {PLAN_LABELS[user.plan] || 'Free'}
                </span>
                {!userIsPro && (
                  <Link to="/upgrade">
                    <Button size="sm" variant="outline" className="h-7 text-xs bg-sidebar-primary text-sidebar-primary-foreground border-sidebar-primary hover:bg-sidebar-primary/90">
                      <Sparkles className="w-3 h-3 mr-1" /> Pro
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Mobile header */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 bg-sidebar text-sidebar-foreground border-b border-sidebar-border h-14 flex items-center justify-between px-4">
        <Link to="/" className="font-display text-lg">SurplusFunds</Link>
        <div className="flex items-center gap-2">
          <AuthMenu compact />
          <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2">
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Desktop top bar (right-aligned auth/upgrade) */}
      <header className="hidden lg:flex fixed top-0 right-0 left-64 z-30 h-14 items-center justify-end gap-3 px-6 bg-background/80 backdrop-blur border-b border-border">
        <AuthMenu />
      </header>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-sidebar pt-14 p-4">
          {navLinks}
        </div>
      )}

      <main className="flex-1 lg:ml-64 pt-14 min-h-screen flex flex-col">
        <div className="flex-1">
          <Outlet />
        </div>
        <AppFooter />
      </main>

      <FeedbackButton />
    </div>
  );
}
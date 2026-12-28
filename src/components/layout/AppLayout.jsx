import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { GraduationCap, Map, Search, Briefcase, LayoutDashboard, Settings, Sparkles, FlaskConical, Crown, FileText, Fingerprint, SearchCheck, Library, ClipboardList, CalendarDays, Handshake, Zap, Award, Send, Star, Users, MessageSquare, Package, Building2, TrendingUp, Landmark, Bot, ShoppingBag, LifeBuoy, CreditCard } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCertification } from '@/hooks/useCertification';
import { isPro, isAgency as isAgencyPlan, PLAN_LABELS } from '@/lib/plan';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import AppFooter from '@/components/layout/AppFooter';
import AuthMenu from '@/components/layout/AuthMenu';
import FeedbackButton from '@/components/feedback/FeedbackButton';
import SupportChatWidget from '@/components/support/SupportChatWidget';
import BottomNav from '@/components/layout/BottomNav';
import MobileHeader from '@/components/layout/MobileHeader';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useEffect, useCallback } from 'react';

// Grouped by the job someone is doing. `proOnly` only adds a badge; access is set by PlanGate in App.jsx.
const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { section: 'Leads' },
  { to: '/leads', label: 'Lead Finder', icon: Search },
  { to: '/leads/dashboard', label: 'Leads Dashboard', icon: TrendingUp },
  { to: '/leads/this-week', label: 'Fresh Leads', icon: Zap },
  { to: '/research-tracker', label: 'County Research Tracker', icon: Map },
  { to: '/states', label: 'State Directory', icon: Library },
  { to: '/property-search', label: 'Property & Owner Lookup', icon: Landmark, proOnly: true },
  { to: '/research', label: 'OSINT Lab', icon: FlaskConical, proOnly: true },
  { to: '/enrichment', label: 'Enrichment', icon: Fingerprint, proOnly: true },
  { to: '/marketplace', label: 'Deal Marketplace', icon: Handshake, proOnly: true },
  { to: '/search', label: 'Unclaimed Property Search', icon: SearchCheck, agencyOnly: true },
  { section: 'Claims' },
  { to: '/workspace', label: 'Workspace', icon: Briefcase },
  { to: '/library', label: 'Personal Document Database', icon: Library },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, proOnly: true },
  { to: '/packet-generator', label: 'County Packet Generator', icon: FileText, proOnly: true },
  { to: '/submission-ops', label: 'Submission Ops', icon: Package, proOnly: true },
  { section: 'Outreach' },
  { to: '/outreach', label: 'Outreach', icon: Send, proOnly: true },
  { to: '/communications', label: 'Communications', icon: MessageSquare, proOnly: true },
  { to: '/crm', label: 'Claims CRM', icon: Users, proOnly: true },
  { to: '/templates', label: 'Templates', icon: FileText },
  { to: '/help', label: 'Scripts & Checklists', icon: ClipboardList },
  { section: 'Learning' },
  { to: '/learn', label: 'Learn', icon: GraduationCap, proOnly: true },
  { to: '/learn/certification', label: 'Certification', icon: Award, proOnly: true },
  { to: '/playbooks', label: 'County Playbooks', icon: Map, proOnly: true },
  { to: '/county-guides', label: 'County Claim Guides', icon: Map },
  { to: '/pro', label: 'Pro Info Hub', icon: Crown, proOnly: true },
  { section: 'Reports' },
  { to: '/reports', label: 'Reports', icon: TrendingUp },
  { section: 'Team', agencyOnly: true },
  { to: '/agency', label: 'Team Workspace & Chat', icon: Building2, agencyOnly: true },
  { to: '/team', label: 'Team & Roles', icon: Users, agencyOnly: true },
  { section: 'Settings' },
  { to: '/billing', label: 'Plan & Billing', icon: CreditCard },
  { to: '/add-ons', label: 'Add-ons', icon: ShoppingBag },
  { to: '/connect', label: 'Connect AI Assistant', icon: Bot },
  { to: '/support', label: 'Support', icon: LifeBuoy },
];

// The most specific entry wins, so /leads/this-week doesn't also highlight /leads.
function activeNavPath(pathname) {
  return NAV
    .filter((item) => item.to && (pathname === item.to || pathname.startsWith(`${item.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to;
}

const PRIMARY_TABS = ['/dashboard', '/learn', '/leads', '/workspace'];

// isAgency imported from lib/plan.js — removed local duplicate

export default function AppLayout() {
  const location = useLocation();
  const { data: user } = useCurrentUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const userIsPro = isPro(user?.plan) || isAgencyPlan(user?.plan);
  const userIsAgency = isAgencyPlan(user?.plan);
  const isAdmin = user?.role === 'admin';
  const isCertified = useCertification(user);

  // Preserve scroll positions for primary bottom-nav tabs
  const scrollPositions = useRef({});
  const prevPath = useRef(location.pathname);

  const getTabKey = useCallback((path) => PRIMARY_TABS.find(t => t === path || (t !== '/' && path.startsWith(t))), []);

  useEffect(() => {
    const prev = prevPath.current;
    const prevTab = getTabKey(prev);
    const currTab = getTabKey(location.pathname);

    // Save scroll position of previous tab
    if (prevTab) {
      scrollPositions.current[prevTab] = window.scrollY;
    }

    // Restore scroll position for new tab, or scroll to top for non-tab pages
    if (currTab && scrollPositions.current[currTab] != null) {
      requestAnimationFrame(() => window.scrollTo(0, scrollPositions.current[currTab]));
    } else {
      window.scrollTo(0, 0);
    }

    prevPath.current = location.pathname;
  }, [location.pathname, getTabKey]);

  const currentPath = activeNavPath(location.pathname);

  const navLinks = (
    <nav aria-label="App" className="space-y-1">
      {NAV.map((item, idx) => {
        // Section header
        if (item.section) {
          // Hide agency-only section header from non-agency users
          if (item.agencyOnly && !userIsAgency) return null;
          return (
            <div key={`section-${idx}`} className="pt-4 pb-1 px-3">
              <span className="text-[9px] tracking-[0.2em] uppercase font-semibold text-sidebar-foreground/40">
                {item.section}
              </span>
            </div>
          );
        }
        // Hide agency-only items from non-agency users
        if (item.agencyOnly && !userIsAgency) return null;
        const active = item.to === currentPath;
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors',
              active
                ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
              item.proOnly && !userIsPro && 'border border-accent/30 bg-accent/5 hover:bg-accent/10'
            )}
          >
            <Icon className={cn('w-4 h-4', item.proOnly && !userIsPro && 'text-accent')} />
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
          <Link to="/dashboard" className="block">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center text-white font-display text-lg shadow-sm shrink-0">O</div>
              <div className="leading-tight">
                <div className="font-display text-xl text-sidebar-foreground">OneClick Surplus Funds</div>
                <div className="text-[10px] tracking-[0.18em] text-sidebar-foreground/60 uppercase">Surplus recovery OS</div>
              </div>
            </div>
          </Link>
        </div>
        <div className="flex-1 px-3 py-5 overflow-y-auto">
          {navLinks}
          {!userIsPro && (
            <Link
              to="/upgrade"
              onClick={() => setMobileOpen(false)}
              className="mt-4 mx-1 block rounded-lg p-3 bg-gradient-to-br from-accent to-accent/80 text-accent-foreground hover:shadow-lg transition-all group"
            >
              <div className="font-display text-lg leading-tight mt-1">See what Pro adds</div>
              <div className="text-xs mt-1 opacity-90">Unlimited claims, research tools, outreach, and training</div>
            </Link>
          )}
        </div>
        <div className="p-4 border-t border-sidebar-border">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative w-9 h-9 shrink-0">
                  <div className="w-9 h-9 rounded-full bg-sidebar-primary/20 flex items-center justify-center font-display text-sidebar-primary">
                    {(user.full_name || user.email || '?')[0].toUpperCase()}
                  </div>
                  {isCertified && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center shadow-sm" title="Certified Surplus Funds Recovery Agent">
                      <Star className="w-2.5 h-2.5 text-white fill-white" />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{user.full_name || 'Member'}</div>
                  {isCertified ? (
                    <div className="text-[9px] text-amber-400 font-semibold truncate">⭐ Certified Recovery Agent</div>
                  ) : (
                    <div className="text-xs text-sidebar-foreground/60 truncate">{user.email}</div>
                  )}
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
      <MobileHeader mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Desktop top bar */}
      <header className="hidden lg:flex fixed top-0 right-0 left-64 z-30 h-14 items-center justify-end gap-3 px-6 bg-background/80 backdrop-blur border-b border-border">
        <ThemeToggle />
        <AuthMenu />
      </header>

      {/* Mobile slide-over menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden fixed inset-0 z-30 bg-sidebar pt-14 p-4 overflow-y-auto"
          >
            {navLinks}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1 min-w-0 lg:ml-64 pt-14 pb-16 lg:pb-0 min-h-screen flex flex-col">
        <div className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
        <AppFooter />
      </main>

      {/* Mobile bottom nav */}
      <BottomNav />

      <FeedbackButton />
      <SupportChatWidget />
    </div>
  );
}
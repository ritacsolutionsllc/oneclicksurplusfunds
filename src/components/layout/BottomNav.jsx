import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, GraduationCap, Search, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/leads', label: 'Leads', icon: Search },
  { to: '/workspace', label: 'Workspace', icon: Briefcase },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-sidebar text-sidebar-foreground border-t border-sidebar-border select-none-ui"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-stretch justify-around h-14">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active = pathname === to || (to !== '/' && pathname.startsWith(to));
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                'flex flex-col items-center justify-center flex-1 gap-0.5 text-[10px] transition-colors',
                active
                  ? 'text-sidebar-primary font-semibold'
                  : 'text-sidebar-foreground/60'
              )}
            >
              <Icon className={cn('w-5 h-5', active && 'text-sidebar-primary')} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
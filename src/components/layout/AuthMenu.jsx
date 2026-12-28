import React from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess, PLAN_LABELS } from '@/lib/plan';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sparkles, LogOut, User as UserIcon, CreditCard, LogIn, Trash2, Star } from 'lucide-react';
import DeleteAccountDialog from '@/components/account/DeleteAccountDialog';
import { useCertification } from '@/hooks/useCertification';

export default function AuthMenu({ compact = false }) {
  const { data: user, isLoading } = useCurrentUser();
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const userIsPro = hasProAccess(user?.plan);
  const isCertified = useCertification(user);
  const initial = (user?.full_name || user?.email || '?')[0].toUpperCase();

  if (isLoading) {
    return <div className="h-9 w-24 rounded-md bg-muted animate-pulse" />;
  }

  // Logged out → Login + Register (free)
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => base44.auth.redirectToLogin()}
        >
          <LogIn className="w-4 h-4 mr-1.5" /> Log in
        </Button>
        <Button
          asChild
          size="sm"
          className="bg-accent text-accent-foreground hover:bg-accent/90"
        >
          <Link to="/register">Start Free</Link>
        </Button>
        {!compact && (
          <Link to="/upgrade" className="hidden md:inline-flex">
            <Button size="sm" variant="outline">
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Go Pro
            </Button>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {!userIsPro && (
        <Link to="/upgrade" className="hidden sm:inline-flex">
          <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Sparkles className="w-3.5 h-3.5 mr-1" /> Upgrade to Pro
          </Button>
        </Link>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button aria-label="Account menu" className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-muted transition-colors">
            <div className="relative w-8 h-8 shrink-0">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-display text-sm">
                {initial}
              </div>
              {isCertified && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center shadow-sm" title="Certified Surplus Funds Recovery Agent">
                  <Star className="w-2.5 h-2.5 text-white fill-white" />
                </span>
              )}
            </div>
            <div className="hidden md:flex flex-col items-start leading-tight">
              <span className="text-xs font-medium max-w-[120px] truncate flex items-center gap-1">
                {user.full_name || user.email}
              </span>
              {isCertified ? (
                <span className="text-[9px] tracking-wide text-amber-500 font-semibold">
                  ⭐ Certified Agent
                </span>
              ) : (
                <span className={`text-[9px] tracking-widest uppercase ${userIsPro ? 'text-accent-foreground' : 'text-muted-foreground'}`}>
                  {PLAN_LABELS[user.plan] || 'Free'}
                </span>
              )}
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="font-normal">
              <div className="text-sm font-medium truncate flex items-center gap-1.5">
                {isCertified && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />}
                {user.full_name || 'Member'}
              </div>
              <div className="text-xs text-muted-foreground truncate">{user.email}</div>
              {isCertified && (
                <div className="mt-1 text-[10px] font-semibold text-amber-500">
                  Certified Surplus Funds Recovery Agent
                </div>
              )}
              <div className="mt-1.5">
                <span className={`text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded-full ${userIsPro ? 'bg-accent/30 text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
                  {PLAN_LABELS[user.plan] || 'Free'} plan
                </span>
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {!userIsPro && (
            <DropdownMenuItem asChild>
              <Link to="/upgrade" className="cursor-pointer">
                <Sparkles className="w-4 h-4 mr-2 text-accent-foreground" /> Upgrade to Pro
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link to="/billing" className="cursor-pointer">
              <CreditCard className="w-4 h-4 mr-2" /> Plans & billing
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/dashboard" className="cursor-pointer">
              <UserIcon className="w-4 h-4 mr-2" /> Dashboard
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => base44.auth.logout()} className="cursor-pointer text-destructive focus:text-destructive">
            <LogOut className="w-4 h-4 mr-2" /> Log out
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="cursor-pointer text-destructive/70 focus:text-destructive">
            <Trash2 className="w-4 h-4 mr-2" /> Delete account
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} userEmail={user.email} />
    </div>
  );
}
import React from 'react';
import { Card } from '@/components/ui/card';
import { Activity, Database, Sparkles, Info, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

/**
 * Right-side rail: quota, cache status of last search, tips, and an upgrade nudge.
 */
export default function OsintRightRail({ used, limit, plan, fromCache, cachedAt, userIsPro }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  const low = limit - used <= 1;

  return (
    <div className="space-y-4">
      {/* Quota */}
      <Card className="p-4">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <Activity className="w-3.5 h-3.5" /> Today's searches
        </div>
        <div className="font-display text-2xl mt-1 leading-none">
          {used} <span className="text-muted-foreground text-base">/ {limit}</span>
        </div>
        <div className="text-xs text-muted-foreground mt-1 capitalize">{(plan || 'free').replace('_', ' · ')}</div>
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden mt-3">
          <div className={`h-full transition-all duration-500 ${low ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="text-[11px] text-muted-foreground mt-2">
          Cached repeats don't count against your quota.
        </div>
      </Card>

      {/* Cache status */}
      <Card className="p-4">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <Database className="w-3.5 h-3.5" /> Last search
        </div>
        {fromCache == null ? (
          <div className="text-sm text-muted-foreground italic mt-2">Run a search to see status.</div>
        ) : fromCache ? (
          <>
            <div className="font-display text-lg mt-1 text-success">From cache</div>
            <div className="text-xs text-muted-foreground mt-1">
              Stored {cachedAt ? new Date(cachedAt).toLocaleDateString() : 'recently'} — free of quota.
            </div>
          </>
        ) : (
          <>
            <div className="font-display text-lg mt-1 text-info">Fresh lookup</div>
            <div className="text-xs text-muted-foreground mt-1">Provider returned new data; cached for next time.</div>
          </>
        )}
      </Card>

      {/* Upgrade nudge */}
      {!userIsPro && (
        <Card className="p-5 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-0">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary-foreground/80">
            <Sparkles className="w-3.5 h-3.5" /> Unlock the lab
          </div>
          <div className="font-display text-xl mt-2 leading-tight">Attach + 50 searches / day</div>
          <p className="text-sm text-primary-foreground/80 mt-2">
            Pro lets you save findings to leads, claims, and claimants — with auto Activity logging.
          </p>
          <Link to="/upgrade">
            <Button size="sm" variant="outline" className="mt-3 bg-accent text-accent-foreground border-accent hover:bg-accent/90">
              See plans
            </Button>
          </Link>
        </Card>
      )}

      {/* Tips */}
      <Card className="p-4 text-xs text-muted-foreground space-y-1.5">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Info className="w-3.5 h-3.5" /> What to do next
        </div>
        <p>• Start with first + last name + state.</p>
        <p>• Add the city when you have it — it dramatically improves match quality.</p>
        <p>• Attach the best match to the lead or claim. The Timeline will record it.</p>
        {!userIsPro && <p className="flex items-center gap-1 pt-1"><Lock className="w-3 h-3" /> Refresh & bulk attach are Pro.</p>}
      </Card>
    </div>
  );
}
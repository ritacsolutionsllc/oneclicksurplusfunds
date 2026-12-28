import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import ProLocked from '@/components/pro/ProLocked';
import ProTipCard from '@/components/pro/ProTipCard';

export default function ProTips() {
  const { data: user } = useCurrentUser();
  const userIsPro = hasProAccess(user?.plan);

  const { data: tips = [], isLoading } = useQuery({
    queryKey: ['pro-tips'],
    queryFn: () => base44.entities.ProTip.filter({ is_draft: false }, 'week', 100),
    enabled: userIsPro,
    // Weekly editorial content, read-only here.
    staleTime: 5 * 60 * 1000,
  });

  if (!userIsPro) return <ProLocked />;

  const featured = tips[tips.length - 1]; // latest week
  const rest = tips.slice(0, -1).reverse(); // most recent first, excluding featured

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Members Only · Pro Tips"
        title="The Pro Tips archive."
        description="Short, weekly posts — one hook, three bullets, one example, one tool to use. New tip every Monday."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-10">
        {isLoading ? (
          <div className="text-muted-foreground">Loading tips…</div>
        ) : tips.length === 0 ? (
          <div className="text-muted-foreground italic">No tips published yet — check back Monday.</div>
        ) : (
          <>
            {featured && (
              <section>
                <div className="mb-4 text-[11px] tracking-[0.22em] uppercase text-accent-foreground/80">Latest</div>
                <ProTipCard tip={featured} featured />
              </section>
            )}

            {rest.length > 0 && (
              <section>
                <div className="mb-5">
                  <h2 className="font-display text-2xl leading-tight">Earlier tips</h2>
                  <p className="text-muted-foreground text-sm mt-1">
                    {rest.length} previous {rest.length === 1 ? 'post' : 'posts'} in the archive.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {rest.map((t) => (
                    <ProTipCard key={t.id} tip={t} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
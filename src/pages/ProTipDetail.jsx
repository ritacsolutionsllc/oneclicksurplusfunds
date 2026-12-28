import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess } from '@/lib/plan';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeft, ArrowRight, Play, Lightbulb, Clock } from 'lucide-react';
import ProLocked from '@/components/pro/ProLocked';

export default function ProTipDetail() {
  const { slug } = useParams();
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
  if (isLoading) {
    return <div className="max-w-3xl mx-auto px-6 py-16 text-muted-foreground">Loading…</div>;
  }

  const tip = tips.find((t) => t.slug === slug);
  if (!tip) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <p className="text-muted-foreground">Tip not found.</p>
        <Link to="/pro/tips" className="text-primary text-sm mt-3 inline-block">← Back to Pro Tips</Link>
      </div>
    );
  }

  const isVideo = tip.type === 'video';
  const Icon = isVideo ? Play : Lightbulb;

  return (
    <div className="animate-fade-in max-w-3xl mx-auto px-6 lg:px-10 py-10">
      <Link to="/pro/tips" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-6">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Pro Tips
      </Link>

      <div className="flex items-center gap-3 text-[11px] tracking-[0.22em] uppercase text-accent-foreground/80 mb-3">
        <Icon className="w-3.5 h-3.5" />
        Week {tip.week} · {isVideo ? 'Video' : 'Pro Tip'}
        {tip.duration_label && (
          <span className="flex items-center gap-1 text-muted-foreground normal-case tracking-normal">
            <Clock className="w-3 h-3" /> {tip.duration_label}
          </span>
        )}
      </div>

      <h1 className="font-display text-4xl leading-tight">{tip.title}</h1>
      {tip.hook && <p className="text-lg text-muted-foreground mt-4 italic">"{tip.hook}"</p>}

      {isVideo && tip.video_url && (
        <Card className="mt-8 p-6 text-center bg-muted/40">
          <Play className="w-10 h-10 mx-auto text-accent-foreground mb-3" />
          <div className="font-medium">Watch the walkthrough</div>
          <a
            href={tip.video_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary text-sm mt-1 inline-block"
          >
            Open video →
          </a>
        </Card>
      )}

      {tip.bullets && tip.bullets.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl mb-4">Three things to do</h2>
          <ul className="space-y-3">
            {tip.bullets.map((b, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-display text-xl text-accent-foreground/70 w-5">{i + 1}.</span>
                <span className="flex-1">{b}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tip.example && (
        <section className="mt-10">
          <h2 className="font-display text-2xl mb-3">Example</h2>
          <Card className="p-5 bg-muted/40">
            <p className="text-sm leading-relaxed">{tip.example}</p>
          </Card>
        </section>
      )}

      {tip.cta_label && tip.cta_href && (
        <section className="mt-10 pt-8 border-t border-border">
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mb-2">Your move</div>
          {tip.cta_href.startsWith('http') ? (
            <a href={tip.cta_href} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="gap-2">{tip.cta_label} <ArrowRight className="w-4 h-4" /></Button>
            </a>
          ) : (
            <Link to={tip.cta_href}>
              <Button size="lg" className="gap-2">{tip.cta_label} <ArrowRight className="w-4 h-4" /></Button>
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
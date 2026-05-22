import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { ArrowRight, Play, Lightbulb, Clock } from 'lucide-react';

export default function ProTipCard({ tip, featured = false }) {
  const isVideo = tip.type === 'video';
  const Icon = isVideo ? Play : Lightbulb;

  return (
    <Link to={`/pro/tips/${tip.slug}`} className="block h-full">
      <Card
        className={`p-6 h-full flex flex-col hover:border-primary/40 hover:shadow-md transition-all cursor-pointer ${
          featured ? 'bg-gradient-to-br from-accent/5 to-background border-accent/30' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-accent-foreground/80">
            <Icon className="w-3.5 h-3.5" />
            Week {tip.week} · {isVideo ? 'Video' : 'Pro Tip'}
          </div>
          {tip.duration_label && (
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {tip.duration_label}
            </span>
          )}
        </div>

        <h3 className={`font-display leading-tight ${featured ? 'text-2xl' : 'text-xl'}`}>{tip.title}</h3>
        {tip.hook && <p className="text-sm text-muted-foreground mt-2 line-clamp-3 flex-1">{tip.hook}</p>}

        <div className="text-xs text-primary flex items-center gap-1 mt-5 pt-4 border-t border-border">
          Read tip <ArrowRight className="w-3 h-3" />
        </div>
      </Card>
    </Link>
  );
}
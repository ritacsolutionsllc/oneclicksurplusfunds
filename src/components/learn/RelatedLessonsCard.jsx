import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { GraduationCap, Clock, ArrowRight, Lock } from 'lucide-react';
import { canViewLesson } from '@/lib/plan';
import LessonProgressChip from './LessonProgressChip';

/**
 * Compact list of related lessons — used on Playbooks, ClaimDetail, OSINT, etc.
 */
export default function RelatedLessonsCard({ title = 'Related lessons', lessons = [], user, progressMap, emptyHint }) {
  const visible = lessons.filter(Boolean);
  if (visible.length === 0) {
    if (!emptyHint) return null;
    return (
      <Card className="p-4">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <GraduationCap className="w-3.5 h-3.5" /> {title}
        </div>
        <p className="text-sm text-muted-foreground mt-2 italic">{emptyHint}</p>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
        <GraduationCap className="w-3.5 h-3.5" /> {title}
      </div>
      <div className="mt-3 divide-y divide-border -mx-1">
        {visible.map((l) => {
          const access = canViewLesson(user?.plan, l.required_plan);
          const to = access ? `/learn/${l.slug}` : '/upgrade';
          const progress = progressMap?.get(l.slug)?.status || 'not_started';
          return (
            <Link
              key={l.id || l.slug}
              to={to}
              className="flex items-center gap-3 px-1 py-2.5 hover:bg-muted/30 rounded-md transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                  {l.title}
                </div>
                <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                  {l.duration_min && (
                    <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {l.duration_min} min</span>
                  )}
                  {l.level && <span>· {l.level}</span>}
                  {!access && <span className="inline-flex items-center gap-1"><Lock className="w-3 h-3" /> Pro</span>}
                </div>
              </div>
              {access && <LessonProgressChip status={progress} />}
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
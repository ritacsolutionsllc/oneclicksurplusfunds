import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GraduationCap, MapPin, ArrowRight, Clock, Star } from 'lucide-react';
import { useLessonProgressMap } from '@/hooks/useLessonProgress';
import LessonProgressChip from '@/components/learn/LessonProgressChip';
import {
  recommendedLessonsForClaim, recommendedPlaybookForClaim,
} from '@/lib/learnPlaybookLinks';

/**
 * Dashboard widget: "Recommended next lesson" + "Recommended county playbook".
 * Picks signal from the most recently updated active claim.
 */
export default function RecommendedNextCard({ user, claims = [] }) {
  // Reference catalogues — mounted on the dashboard for every user, edited rarely.
  const { data: lessons = [] } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list('order', 200),
    staleTime: 5 * 60 * 1000,
  });
  const { data: counties = [] } = useQuery({
    queryKey: ['counties'],
    queryFn: () => base44.entities.County.list('rank', 200),
    staleTime: 5 * 60 * 1000,
  });
  const { map: progressMap } = useLessonProgressMap(user?.email);

  // Pick freshest non-closed claim as the signal.
  const activeClaim = [...claims]
    .filter((c) => !['paid', 'closed_lost', 'closed'].includes(c.claim_stage || c.status))
    .sort((a, b) => new Date(b.updated_date || b.created_date) - new Date(a.updated_date || a.created_date))[0];

  const recommendedLessons = activeClaim
    ? recommendedLessonsForClaim(activeClaim, lessons)
    : lessons.filter((l) => !l.is_stub).slice(0, 2);

  // Prefer first not-completed lesson.
  const lesson = recommendedLessons.find((l) => progressMap.get(l.slug)?.status !== 'completed') || recommendedLessons[0];

  const playbook = activeClaim ? recommendedPlaybookForClaim(activeClaim, counties) : null;

  if (!lesson && !playbook) return null;

  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
        <GraduationCap className="w-3.5 h-3.5" /> Recommended next
      </div>
      <div className="mt-1 text-xs text-muted-foreground">
        {activeClaim
          ? <>Based on your active claim — <span className="font-medium text-foreground">{activeClaim.owner_name || 'unnamed'}</span> in <span className="font-medium text-foreground">{activeClaim.county_name}</span>.</>
          : 'A great place to start.'}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        {lesson && (
          <Link to={`/learn/${lesson.slug}`} className="group">
            <div className="rounded-lg border border-border p-4 h-full hover:border-primary/40 hover:bg-muted/20 transition-colors">
              <div className="text-[10px] tracking-widest uppercase text-primary flex items-center gap-1.5">
                <GraduationCap className="w-3 h-3" /> Lesson
              </div>
              <div className="font-display text-lg leading-tight mt-1.5 group-hover:text-primary transition-colors">{lesson.title}</div>
              {lesson.summary && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{lesson.summary}</p>}
              <div className="flex items-center justify-between mt-3">
                <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  {lesson.duration_min && <><Clock className="w-3 h-3" />{lesson.duration_min} min</>}
                </div>
                <LessonProgressChip status={progressMap.get(lesson.slug)?.status || 'not_started'} />
              </div>
            </div>
          </Link>
        )}

        {playbook && (
          <Link to={`/playbooks/${playbook.slug}`} className="group">
            <div className="rounded-lg border border-border p-4 h-full hover:border-primary/40 hover:bg-muted/20 transition-colors">
              <div className="text-[10px] tracking-widest uppercase text-accent-foreground flex items-center gap-1.5">
                <MapPin className="w-3 h-3" /> Playbook
              </div>
              <div className="font-display text-lg leading-tight mt-1.5 group-hover:text-primary transition-colors">{playbook.name}, {playbook.state}</div>
              {playbook.reason_to_include && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{playbook.reason_to_include}</p>}
              <div className="flex items-center justify-between mt-3">
                <div className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                  {[1,2,3,4,5].map((n) => (
                    <Star key={n} className={`w-3 h-3 ${n <= (playbook.easy_rating || 0) ? 'fill-accent text-accent' : 'text-border'}`} />
                  ))}
                </div>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs">
                  Open <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </div>
            </div>
          </Link>
        )}
      </div>
    </Card>
  );
}
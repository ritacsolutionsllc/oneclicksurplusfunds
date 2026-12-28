import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { canViewLesson, hasProAccess } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import ProBadge from '@/components/common/ProBadge';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import { Card } from '@/components/ui/card';
import { Lock, BookOpen, ArrowRight, Sparkles } from 'lucide-react';
import { TRACKS, groupByTrack } from '@/lib/lessonTracks';
import { useLessonProgressMap } from '@/hooks/useLessonProgress';
import LessonProgressChip from '@/components/learn/LessonProgressChip';

export default function Learn() {
  const { data: user } = useCurrentUser();
  const userIsPro = hasProAccess(user?.plan);

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list('order', 200),
    staleTime: 5 * 60 * 1000,
  });
  const { map: progressMap } = useLessonProgressMap(user?.email);

  // Hide drafts from the catalog.
  const visibleLessons = React.useMemo(
    () => lessons.filter((l) => !l.status || l.status === 'published'),
    [lessons]
  );

  const grouped = React.useMemo(() => groupByTrack(visibleLessons), [visibleLessons]);
  const total = visibleLessons.length;
  const ready = visibleLessons.filter((l) => !l.is_stub).length;
  const completed = visibleLessons.filter((l) => progressMap.get(l.slug)?.status === 'completed').length;

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Curriculum"
        title="Learn Surplus Funds. Then Go Work It."
        description="Lessons connect directly to your claim workflow. Start a lesson, then open the related tool — training that turns into action, not just knowledge."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-12">
        {/* Track nav */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {TRACKS.map((t) => {
            const Icon = t.icon;
            const count = grouped.find((g) => g.key === t.key)?.lessons.length || 0;
            return (
              <a
                key={t.key}
                href={`#track-${t.key}`}
                className="border border-border rounded-lg p-3 hover:border-primary/40 hover:bg-muted/40 transition-colors"
              >
                <Icon className="w-4 h-4 text-accent" />
                <div className="font-medium text-sm mt-1.5 leading-tight">{t.label}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{count} lesson{count === 1 ? '' : 's'}</div>
              </a>
            );
          })}
        </div>

        {!isLoading && total > 0 && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span><span className="font-medium text-foreground">{ready}</span> of {total} lessons fully written.</span>
            {user?.email && (
              <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-success-soft text-success font-medium">
                {completed} completed
              </span>
            )}
          </div>
        )}

        {/* Tracks */}
        {isLoading ? (
          <div className="text-muted-foreground">Loading lessons…</div>
        ) : (
          grouped.map((track) => (
            <TrackSection key={track.key} track={track} user={user} userIsPro={userIsPro} progressMap={progressMap} />
          ))
        )}

        {!userIsPro && <UpgradeCTA title="Unlock every Pro lesson" description="Advanced county strategy, legal deep dives, OSINT walkthroughs, and full claim sprints." />}
      </div>
    </div>
  );
}

function TrackSection({ track, user, userIsPro, progressMap }) {
  if (track.lessons.length === 0) return null;
  const Icon = track.icon;
  const trackCompleted = track.lessons.filter((l) => progressMap?.get(l.slug)?.status === 'completed').length;

  return (
    <section id={`track-${track.key}`} className="scroll-mt-20">
      <div className="flex items-start gap-4 mb-6">
        <div className="w-11 h-11 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-accent-foreground" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-3xl leading-tight">{track.label}</h2>
            <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
              {trackCompleted}/{track.lessons.length} done
            </span>
          </div>
          <p className="text-muted-foreground mt-1">{track.blurb}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {track.lessons.map((l) => {
          const canOpen = canViewLesson(user?.plan, l.required_plan);
          const progress = progressMap?.get(l.slug)?.status || 'not_started';
          return <LessonCard key={l.id} lesson={l} canOpen={canOpen} userIsPro={userIsPro} progress={progress} />;
        })}
      </div>
    </section>
  );
}

function LessonCard({ lesson, canOpen, progress }) {
  const isStub = !!lesson.is_stub;

  const content = (
    <Card
      className={`p-5 h-full flex flex-col transition-all ${
        canOpen ? 'hover:border-primary/40 hover:shadow-md cursor-pointer' : 'opacity-70'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {lesson.level && (
            <span className="text-[10px] tracking-wider uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              {lesson.level}
            </span>
          )}
          {isStub && (
            <span className="text-[10px] tracking-wider uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 inline-flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" /> Coming soon
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {canOpen && progress && progress !== 'not_started' && <LessonProgressChip status={progress} />}
          {lesson.required_plan === 'pro' && <ProBadge variant={canOpen ? 'default' : 'lock'} />}
        </div>
      </div>

      <h3 className="font-display text-lg leading-snug">{lesson.title}</h3>
      {lesson.summary && <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{lesson.summary}</p>}

      <div className="flex items-center justify-between mt-auto pt-4 border-t border-border">
        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          {canOpen ? <BookOpen className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          {lesson.duration_min ? `${lesson.duration_min} min` : 'Lesson'}
        </div>
        <div className="text-xs text-primary flex items-center gap-1">
          {!canOpen ? 'Pro only' : isStub ? 'Preview' : 'Open'}
          <ArrowRight className="w-3 h-3" />
        </div>
      </div>
    </Card>
  );

  if (!canOpen) return <Link to="/upgrade">{content}</Link>;
  return <Link to={`/learn/${lesson.slug}`}>{content}</Link>;
}
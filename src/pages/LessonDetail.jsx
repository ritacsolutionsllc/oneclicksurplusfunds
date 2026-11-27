import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { canViewLesson } from '@/lib/plan';
import { useSetLessonProgress, useLessonProgressMap } from '@/hooks/useLessonProgress';
import PageHeader from '@/components/common/PageHeader';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import UseThisInAppPanel from '@/components/learn/UseThisInAppPanel';
import LessonProgressChip from '@/components/learn/LessonProgressChip';
import LessonFeedbackWidget from '@/components/learn/LessonFeedbackWidget';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, CheckCircle2, BookOpen } from 'lucide-react';

export default function LessonDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list('order', 200),
    staleTime: 5 * 60 * 1000,
  });

  const lesson = React.useMemo(
    () => lessons.find((l) => l.slug === slug),
    [lessons, slug]
  );

  const { map: progressMap } = useLessonProgressMap(user?.email);
  const progress = progressMap.get(slug)?.status || 'not_started';
  const setProgress = useSetLessonProgress(user?.email);

  // Mark as in_progress on open
  React.useEffect(() => {
    if (!user?.email || !lesson || progress === 'completed') return;
    if (progress === 'not_started') {
      setProgress.mutate({ lessonSlug: lesson.slug, status: 'in_progress', source: 'learn' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email, lesson?.slug]);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-muted-foreground">Loading lesson…</div>
    );
  }

  if (!lesson) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="font-display text-3xl">Lesson not found</h1>
        <p className="text-muted-foreground mt-2">We couldn't find that lesson.</p>
        <Link to="/learn"><Button className="mt-6" variant="outline"><ArrowLeft className="w-4 h-4" /> Back to Learn</Button></Link>
      </div>
    );
  }

  const canOpen = canViewLesson(user?.plan, lesson.required_plan);

  if (!canOpen) {
    return (
      <div className="animate-fade-in">
        <PageHeader eyebrow="Lesson · Pro" title={lesson.title} description={lesson.summary} />
        <div className="max-w-3xl mx-auto px-6 py-10">
          <UpgradeCTA
            title="This lesson is part of Pro"
            description="Upgrade to unlock the full curriculum, including advanced research, OSINT, and outreach playbooks."
          />
        </div>
      </div>
    );
  }

  const handleComplete = () => {
    setProgress.mutate({ lessonSlug: lesson.slug, status: 'completed', source: 'learn' });
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow={lesson.category ? `Lesson · ${lesson.category}` : 'Lesson'}
        title={lesson.title}
        description={lesson.summary}
        actions={
          <Button variant="outline" onClick={() => navigate('/learn')} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> All lessons
          </Button>
        }
      />

      <div className="max-w-3xl mx-auto px-6 lg:px-10 py-10">
        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-6 flex-wrap">
          {lesson.level && (
            <span className="px-2 py-0.5 rounded bg-muted text-foreground tracking-wider uppercase text-[10px]">
              {lesson.level}
            </span>
          )}
          {lesson.duration_min && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {lesson.duration_min} min read
            </span>
          )}
          <LessonProgressChip status={progress} />
        </div>

        {lesson.is_stub ? (
          <Card className="p-6">
            <div className="flex items-center gap-2 text-amber-700 text-sm font-medium">
              <BookOpen className="w-4 h-4" /> Coming soon
            </div>
            <p className="text-muted-foreground mt-2">
              This lesson is in production. Check back shortly — it'll appear here as soon as it's published.
            </p>
          </Card>
        ) : (
          <article className="prose prose-elegant prose-slate max-w-none prose-headings:font-display prose-headings:tracking-tight prose-h2:mt-10 prose-h3:mt-6 prose-a:text-primary prose-strong:text-foreground">
            <ReactMarkdown>{lesson.content || ''}</ReactMarkdown>
          </article>
        )}

        <UseThisInAppPanel lesson={lesson} />

        {!lesson.is_stub && user?.email && (
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Button
              onClick={handleComplete}
              disabled={progress === 'completed' || setProgress.isPending}
              className="gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {progress === 'completed' ? 'Lesson completed' : 'Mark as complete'}
            </Button>
            <Link to="/learn">
              <Button variant="ghost" className="gap-2">
                Back to all lessons <ArrowLeft className="w-4 h-4 rotate-180" />
              </Button>
            </Link>
          </div>
        )}

        {!lesson.is_stub && (
          <div className="mt-10">
            <LessonFeedbackWidget lessonSlug={lesson.slug} lessonTitle={lesson.title} user={user} />
          </div>
        )}
      </div>
    </div>
  );
}
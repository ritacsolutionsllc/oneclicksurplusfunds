import React from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { canViewLesson } from '@/lib/plan';
import ReactMarkdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Lock, Clock } from 'lucide-react';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import LessonFeedbackWidget from '@/components/learn/LessonFeedbackWidget';

export default function LessonDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list('order', 100),
  });

  const lesson = lessons.find((l) => l.slug === slug);
  const idx = lessons.findIndex((l) => l.slug === slug);
  const next = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null;

  if (isLoading) {
    return <div className="max-w-3xl mx-auto px-6 py-16 text-muted-foreground">Loading lesson…</div>;
  }

  if (!lesson) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="font-display text-3xl">Lesson not found</h1>
        <Link to="/learn"><Button variant="link" className="mt-4 px-0">← Back to all lessons</Button></Link>
      </div>
    );
  }

  if (!canViewLesson(user?.plan, lesson.required_plan)) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12 space-y-6 animate-fade-in">
        <Link to="/learn" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to lessons
        </Link>
        <div className="border border-border rounded-xl bg-card p-10 text-center">
          <Lock className="w-8 h-8 mx-auto text-muted-foreground" />
          <h1 className="font-display text-3xl mt-4">{lesson.title}</h1>
          <p className="text-muted-foreground mt-2">This lesson is part of the Pro curriculum.</p>
        </div>
        <UpgradeCTA />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12 animate-fade-in">
      <Link to="/learn" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6">
        <ChevronLeft className="w-4 h-4" /> All lessons
      </Link>

      <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">{lesson.category}</div>
      <h1 className="font-display text-4xl lg:text-5xl mt-3 leading-[1.05]">{lesson.title}</h1>
      {lesson.summary && <p className="text-muted-foreground text-lg mt-4 leading-relaxed">{lesson.summary}</p>}
      {lesson.duration_min && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-4">
          <Clock className="w-3.5 h-3.5" /> {lesson.duration_min} min read
        </div>
      )}

      <article className="prose-elegant mt-10 text-foreground">
        <ReactMarkdown
          components={{
            h1: ({ children }) => <h2 className="font-display text-2xl mt-10 mb-4">{children}</h2>,
            h2: ({ children }) => <h3 className="font-display text-xl mt-8 mb-3">{children}</h3>,
            h3: ({ children }) => <h4 className="font-display text-lg mt-6 mb-2">{children}</h4>,
            p: ({ children }) => <p className="mb-4 leading-relaxed text-foreground/90">{children}</p>,
            ul: ({ children }) => <ul className="list-disc pl-6 mb-4 space-y-1.5">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal pl-6 mb-4 space-y-1.5">{children}</ol>,
            li: ({ children }) => <li className="text-foreground/90">{children}</li>,
            strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
            blockquote: ({ children }) => (
              <blockquote className="border-l-2 border-accent pl-4 italic text-muted-foreground my-6">{children}</blockquote>
            ),
          }}
        >
          {lesson.content || '*No content yet.*'}
        </ReactMarkdown>
      </article>

      <LessonFeedbackWidget lesson={lesson} user={user} />

      <div className="mt-16 pt-8 border-t border-border flex items-center justify-between">
        <Link to="/learn"><Button variant="outline">← All lessons</Button></Link>
        {next && (
          <Button onClick={() => navigate(`/learn/${next.slug}`)}>
            Next: {next.title} <ChevronRight className="w-4 h-4 ml-1.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
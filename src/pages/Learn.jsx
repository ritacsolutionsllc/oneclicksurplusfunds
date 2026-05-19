import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { canViewLesson, isPro } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import ProBadge from '@/components/common/ProBadge';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import { Card } from '@/components/ui/card';
import { Clock, Lock, BookOpen, ArrowRight } from 'lucide-react';

export default function Learn() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list('order', 100),
  });

  const free = lessons.filter((l) => l.required_plan === 'free');
  const pro = lessons.filter((l) => l.required_plan === 'pro');

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Curriculum"
        title="Learn surplus funds, end to end."
        description="Bite-sized lessons that take you from the basics to running real claims in rural counties."
      />

      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10 space-y-12">
        <Section title="Free Lessons" subtitle="Start here — included for everyone">
          {isLoading ? (
            <div className="text-muted-foreground">Loading…</div>
          ) : free.length === 0 ? (
            <div className="text-muted-foreground italic">No lessons yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {free.map((l) => (
                <LessonCard key={l.id} lesson={l} canOpen={true} />
              ))}
            </div>
          )}
        </Section>

        <Section
          title="Pro Lessons"
          subtitle={userIsPro ? 'Full library unlocked' : 'Upgrade to unlock advanced playbooks and walkthroughs'}
        >
          {pro.length === 0 ? (
            <div className="text-muted-foreground italic">No Pro lessons yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pro.map((l) => (
                <LessonCard key={l.id} lesson={l} canOpen={canViewLesson(user?.plan, 'pro')} />
              ))}
            </div>
          )}
        </Section>

        {!userIsPro && <UpgradeCTA title="Unlock every lesson" description="Advanced county strategy, legal deep dives, OSINT, and end-to-end claim walkthroughs." />}
      </div>
    </div>
  );
}

function Section({ title, subtitle, children }) {
  return (
    <section>
      <div className="mb-6">
        <h2 className="font-display text-3xl">{title}</h2>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function LessonCard({ lesson, canOpen }) {
  const content = (
    <Card className={`p-6 h-full transition-all ${canOpen ? 'hover:border-primary/40 hover:shadow-md cursor-pointer' : 'opacity-70'}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="text-[10px] tracking-[0.22em] uppercase text-muted-foreground">{lesson.category}</div>
        {lesson.required_plan === 'pro' && <ProBadge variant={canOpen ? 'default' : 'lock'} />}
      </div>
      <h3 className="font-display text-xl leading-tight">{lesson.title}</h3>
      {lesson.summary && <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{lesson.summary}</p>}
      <div className="flex items-center justify-between mt-5 pt-4 border-t border-border">
        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          {canOpen ? <BookOpen className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          {lesson.duration_min ? `${lesson.duration_min} min read` : 'Lesson'}
        </div>
        <div className="text-xs text-primary flex items-center gap-1">
          {canOpen ? 'Open' : 'Pro only — start trial'} <ArrowRight className="w-3 h-3" />
        </div>
      </div>
    </Card>
  );

  if (!canOpen) {
    return <Link to="/upgrade">{content}</Link>;
  }
  return <Link to={`/learn/${lesson.slug}`}>{content}</Link>;
}
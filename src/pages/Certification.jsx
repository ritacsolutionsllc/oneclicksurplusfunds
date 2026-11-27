import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Award, CheckCircle2, Lock, BookOpen, ArrowRight, Share2 } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useLessonProgressMap } from '@/hooks/useLessonProgress';
import { computeCertificationProgress } from '@/lib/certification';
import { canViewLesson } from '@/lib/plan';
import { toast } from 'sonner';

export default function Certification() {
  const { data: user } = useCurrentUser();
  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['lessons_for_cert'],
    queryFn: () => base44.entities.Lesson.list('order', 300),
    // Curriculum catalogue — reference content.
    staleTime: 5 * 60 * 1000,
  });
  const { map: progressMap } = useLessonProgressMap(user?.email);

  const visibleLessons = useMemo(
    () => lessons.filter((l) => !l.status || l.status === 'published'),
    [lessons]
  );
  const progress = useMemo(
    () => computeCertificationProgress(visibleLessons, progressMap),
    [visibleLessons, progressMap]
  );

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/learn/certification` : '';
  const shareText = `I just earned my Certified Surplus Recovery Operator credential on SurplusFunds.app`;

  const copyShare = () => {
    navigator.clipboard.writeText(`${shareText} — ${shareUrl}`);
    toast.success('Share text copied');
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Certification Track"
        title="Certified Surplus Recovery Operator"
        description="A structured path through every lesson on the platform. Complete all six modules to earn a shareable credential."
      />

      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        <Card className={`p-6 ${progress.certified ? 'bg-pro-soft border-pro-soft' : ''}`}>
          <div className="flex items-start gap-4 flex-wrap">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 ${progress.certified ? 'bg-pro text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              <Award className="w-8 h-8" />
            </div>
            <div className="flex-1 min-w-[200px]">
              <h2 className="font-display text-2xl">
                {progress.certified ? '🎉 You are certified' : 'Your certification progress'}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {progress.totalCompleted} of {progress.totalLessons} lessons complete · {progress.pct}%
              </p>
              <div className="h-2 bg-muted rounded-full overflow-hidden mt-3 max-w-md">
                <div className={`h-full ${progress.certified ? 'bg-pro' : 'bg-primary'} transition-all`} style={{ width: `${progress.pct}%` }} />
              </div>
            </div>
            {progress.certified && (
              <Button onClick={copyShare} variant="outline">
                <Share2 className="w-4 h-4 mr-1.5" /> Share credential
              </Button>
            )}
          </div>
        </Card>

        {isLoading ? (
          <div className="text-center py-16 text-muted-foreground">Loading curriculum…</div>
        ) : (
          progress.modules.map((mod) => (
            <ModuleCard key={mod.key} module={mod} user={user} progressMap={progressMap} />
          ))
        )}
      </div>
    </div>
  );
}

function ModuleCard({ module: mod, user, progressMap }) {
  const Icon = mod.complete ? CheckCircle2 : BookOpen;
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${mod.complete ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground'}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h3 className="font-display text-lg">{mod.title}</h3>
          <p className="text-sm text-muted-foreground">{mod.description}</p>
        </div>
        <div className="text-sm text-muted-foreground">{mod.completed}/{mod.total}</div>
      </div>

      {mod.lessons.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">No published lessons yet in this module.</p>
      ) : (
        <ul className="divide-y divide-border">
          {mod.lessons.map((l) => {
            const canOpen = canViewLesson(user?.plan, l.required_plan);
            const status = progressMap.get(l.slug)?.status;
            const done = status === 'completed';
            return (
              <li key={l.id}>
                <Link
                  to={canOpen ? `/learn/${l.slug}` : '/upgrade'}
                  className="flex items-center gap-3 py-2.5 hover:bg-muted/40 rounded-md px-2 -mx-2 transition-colors"
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                  ) : !canOpen ? (
                    <Lock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-border flex-shrink-0" />
                  )}
                  <span className={`flex-1 text-sm ${done ? 'text-muted-foreground line-through' : ''}`}>{l.title}</span>
                  {l.duration_min && <span className="text-xs text-muted-foreground">{l.duration_min}m</span>}
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
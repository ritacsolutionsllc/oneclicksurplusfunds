import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { GraduationCap, MapPin, ArrowRight, Lightbulb } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useLessonProgressMap } from '@/hooks/useLessonProgress';
import { recommendedLessonsForClaim, recommendedPlaybookForClaim } from '@/lib/learnPlaybookLinks';
import { CLAIM_STAGE_LABEL } from '@/lib/claimStageLabels';
import RelatedLessonsCard from '@/components/learn/RelatedLessonsCard';

/**
 * "Learn / Playbook help" block on ClaimDetail — surfaces the most relevant
 * lesson(s) and county playbook for the claim's current stage and county.
 */
export default function ClaimLearnHelp({ claim }) {
  const { data: user } = useCurrentUser();
  // Reference catalogues — read on every claim view, edited rarely.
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

  const relevant = recommendedLessonsForClaim(claim, lessons);
  const playbook = recommendedPlaybookForClaim(claim, counties);

  if (relevant.length === 0 && !playbook) return null;

  const stageLabel = CLAIM_STAGE_LABEL[claim?.claim_stage] || 'this stage';

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Lightbulb className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Learn &amp; playbook help</div>
            <div className="font-display text-lg leading-tight mt-0.5">
              Recommended for {stageLabel.toLowerCase()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Quick reference material — pulled from your county playbook and the school.
            </p>
          </div>
        </div>

        {playbook && (
          <Link to={`/playbooks/${playbook.slug}`} className="block mt-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 hover:border-primary/40 hover:bg-muted/30 transition-colors group">
              <div className="flex items-center gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-accent flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                    {playbook.name}, {playbook.state} playbook
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {playbook.claim_deadline || (playbook.deadline_days ? `${playbook.deadline_days}-day deadline` : 'Open playbook')}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
            </div>
          </Link>
        )}
      </Card>

      <RelatedLessonsCard
        title={`Lessons for ${stageLabel.toLowerCase()}`}
        lessons={relevant}
        user={user}
        progressMap={progressMap}
      />
    </div>
  );
}
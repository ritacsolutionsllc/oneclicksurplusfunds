import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { computeCertificationProgress } from '@/lib/certification';

export function useCertification(user) {
  const { data: lessons = [] } = useQuery({
    queryKey: ['lessons_cert_check'],
    queryFn: () => base44.entities.Lesson.filter({ status: 'published' }, 'order', 200),
    enabled: !!user,
    staleTime: 5 * 60_000,
  });

  const { data: progressRecords = [] } = useQuery({
    queryKey: ['lesson_progress_cert_check', user?.email],
    queryFn: () => base44.entities.LessonProgress.filter({ user_email: user.email }),
    enabled: !!user?.email,
    staleTime: 5 * 60_000,
  });

  const progressMap = new Map(progressRecords.map(p => [p.lesson_slug, p]));
  const { certified } = computeCertificationProgress(lessons, progressMap);

  return certified;
}
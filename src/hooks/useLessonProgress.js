import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// Single source of truth for a user's LessonProgress records.
export function useLessonProgress(userEmail) {
  return useQuery({
    queryKey: ['lesson_progress', userEmail],
    queryFn: () => base44.entities.LessonProgress.filter({ user_email: userEmail }),
    enabled: !!userEmail,
    staleTime: 30_000,
  });
}

export function useLessonProgressMap(userEmail) {
  const q = useLessonProgress(userEmail);
  const map = new Map();
  for (const row of q.data || []) map.set(row.lesson_slug, row);
  return { ...q, map };
}

// Upsert progress for a single lesson; returns the resulting row.
export function useSetLessonProgress(userEmail) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ lessonSlug, status, source }) => {
      if (!userEmail || !lessonSlug) return null;
      const existing = await base44.entities.LessonProgress.filter({
        user_email: userEmail,
        lesson_slug: lessonSlug,
      });
      const patch = {
        user_email: userEmail,
        lesson_slug: lessonSlug,
        status: status || 'in_progress',
        source: source || undefined,
        opened_at: existing[0]?.opened_at || new Date().toISOString(),
        completed_at: status === 'completed' ? new Date().toISOString() : existing[0]?.completed_at,
      };
      if (existing[0]) {
        return base44.entities.LessonProgress.update(existing[0].id, patch);
      }
      return base44.entities.LessonProgress.create(patch);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lesson_progress', userEmail] }),
  });
}
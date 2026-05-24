import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ThumbsUp, ThumbsDown, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function LessonFeedbackWidget({ lesson, user }) {
  const qc = useQueryClient();
  const [showComment, setShowComment] = useState(false);
  const [comment, setComment] = useState('');
  const [pendingRating, setPendingRating] = useState(null);

  // Has this user already rated this lesson?
  const { data: existing } = useQuery({
    queryKey: ['lesson_feedback_mine', lesson?.slug, user?.email],
    queryFn: async () => {
      if (!user?.email || !lesson?.slug) return null;
      const list = await base44.entities.LessonFeedback.filter(
        { lesson_slug: lesson.slug, created_by: user.email },
        '-created_date',
        1
      );
      return list?.[0] || null;
    },
    enabled: !!user?.email && !!lesson?.slug,
  });

  const submit = useMutation({
    mutationFn: ({ rating, commentText }) =>
      base44.entities.LessonFeedback.create({
        lesson_slug: lesson?.slug,
        lesson_title: lesson?.title,
        rating,
        comment: commentText || undefined,
        user_email: user?.email,
        user_plan: user?.plan,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lesson_feedback_mine', lesson?.slug] });
      toast.success('Thanks for the feedback!');
      setShowComment(false);
      setComment('');
      setPendingRating(null);
    },
    onError: () => toast.error('Could not save feedback'),
  });

  if (!lesson?.slug) return null;

  if (existing) {
    return (
      <div className="mt-12 pt-6 border-t border-border">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Check className="w-4 h-4 text-accent" />
          You rated this lesson {existing.rating === 'up' ? '👍' : '👎'} — thanks!
        </div>
      </div>
    );
  }

  const handleRate = (rating) => {
    setPendingRating(rating);
    setShowComment(true);
  };

  const handleSkipComment = () => submit.mutate({ rating: pendingRating, commentText: '' });
  const handleSendComment = () => submit.mutate({ rating: pendingRating, commentText: comment.trim() });

  return (
    <div className="mt-12 pt-6 border-t border-border">
      {!showComment ? (
        <div>
          <div className="text-sm font-medium mb-3">Was this lesson helpful?</div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => handleRate('up')} disabled={!user || submit.isPending}>
              <ThumbsUp className="w-4 h-4 mr-1.5" /> Yes
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleRate('down')} disabled={!user || submit.isPending}>
              <ThumbsDown className="w-4 h-4 mr-1.5" /> Not really
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-sm font-medium">
            {pendingRating === 'up' ? 'Glad it helped — anything to add?' : 'What could be clearer? (optional)'}
          </div>
          <Textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional comment — what worked, what was missing, what you'd want next."
            maxLength={2000}
          />
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleSendComment} disabled={submit.isPending}>
              {submit.isPending ? 'Sending…' : 'Send'}
            </Button>
            <Button size="sm" variant="ghost" onClick={handleSkipComment} disabled={submit.isPending}>
              Skip comment
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
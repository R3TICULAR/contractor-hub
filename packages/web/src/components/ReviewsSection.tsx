import { useState, useEffect, useCallback } from 'react';
import StarRating from './StarRating';
import LoadingSpinner from './LoadingSpinner';
import ErrorMessage from './ErrorMessage';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Reviewer {
  id: string;
  display_name: string;
}

interface Review {
  id: string;
  rating: number;
  comment?: string;
  created_at: string;
  reviewer: Reviewer;
}

interface ReviewsResponse {
  avg_rating: number;
  review_count: number;
  reviews: Review[];
}

interface ReviewsSectionProps {
  contractorId: string;
}

const MAX_COMMENT = 500;

export default function ReviewsSection({ contractorId }: ReviewsSectionProps) {
  const { user } = useAuth();

  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchReviews = useCallback(() => {
    setLoading(true);
    setError(null);
    apiFetch<ReviewsResponse>(`/contractors/${contractorId}/reviews`)
      .then(setData)
      .catch((err: Error) => setError(err.message || 'Failed to load reviews'))
      .finally(() => setLoading(false));
  }, [contractorId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const isConsumer = user?.role === 'consumer';
  const reviews = data?.reviews ?? [];
  const hasReviewed = isConsumer && reviews.some((r) => r.reviewer.id === user?.id);
  const showForm = isConsumer && !hasReviewed;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          direction: 'consumer_to_contractor',
          reviewee_id: contractorId,
          rating,
          comment,
        }),
      });
      setRating(0);
      setComment('');
      fetchReviews();
    } catch (err: unknown) {
      const apiErr = err as { status?: number; message?: string };
      if (apiErr.status === 409) {
        setSubmitError('You have already reviewed this contractor.');
      } else {
        setSubmitError(apiErr.message || 'Failed to submit review.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingSpinner className="py-8" />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="space-y-6">
      {reviews.length === 0 ? (
        <p className="text-sm text-gray-500 py-4">No reviews yet.</p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="bg-white rounded-xl border border-gray-200 p-4 space-y-1"
            >
              <div className="flex items-center gap-2">
                <StarRating rating={review.rating} size="sm" />
                <span className="text-sm font-medium text-gray-700">
                  {review.reviewer.display_name}
                </span>
                <span className="ml-auto text-xs text-gray-400">
                  {new Date(review.created_at).toLocaleDateString()}
                </span>
              </div>
              {review.comment && (
                <p className="text-sm text-gray-600">{review.comment}</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-gray-50 rounded-xl border border-gray-200 p-4 space-y-3"
          aria-label="Leave a review"
        >
          <h3 className="text-sm font-semibold text-gray-800">Leave a review</h3>

          <div>
            <StarRating rating={rating} interactive onChange={setRating} size="lg" />
          </div>

          <div className="space-y-1">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
              placeholder="Share your experience (optional)"
              rows={3}
              maxLength={MAX_COMMENT}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <p className="text-xs text-gray-400 text-right">
              {comment.length}/{MAX_COMMENT}
            </p>
          </div>

          {submitError && <ErrorMessage message={submitError} />}

          <button
            type="submit"
            disabled={rating === 0 || submitting}
            className="w-full sm:w-auto rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? 'Submitting\u2026' : 'Submit Review'}
          </button>
        </form>
      )}
    </div>
  );
}

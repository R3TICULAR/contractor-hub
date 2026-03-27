import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

interface ConsumerProfile {
  id: string;
  user_id: string;
  display_name: string;
  created_at: string;
  avg_rating: number | null;
  review_count: number;
}

export default function ConsumerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [profile, setProfile] = useState<ConsumerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Rating form state
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    apiFetch<ConsumerProfile>(`/consumers/${id}`)
      .then(setProfile)
      .catch(() => setError('Failed to load consumer profile.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleRatingSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          direction: 'contractor_to_consumer',
          reviewee_id: id,
          rating,
          comment,
        }),
      });
      setSubmitted(true);
      // Refresh profile to show updated avg rating
      const updated = await apiFetch<ConsumerProfile>(`/consumers/${id}`);
      setProfile(updated);
    } catch (err: unknown) {
      const e = err as { status?: number; body?: { message?: string } };
      if (e.status === 409) {
        setAlreadyRated(true);
      } else {
        setSubmitError(e.body?.message || 'Failed to submit rating.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="flex justify-center py-16"><LoadingSpinner /></div>;
  if (error || !profile) return <div className="p-4"><ErrorMessage message={error ?? 'Profile not found.'} /></div>;

  const canRate = user?.role === 'contractor' && user.id !== profile.user_id;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {/* Profile card */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700">
            {profile.display_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{profile.display_name}</h1>
            <p className="text-sm text-gray-500">
              Member since {new Date(profile.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Average rating */}
        <div className="mt-4 flex items-center gap-2">
          {profile.avg_rating != null ? (
            <>
              <StarRating value={profile.avg_rating} readOnly />
              <span className="text-sm text-gray-600">
                {profile.avg_rating.toFixed(1)} ({profile.review_count} rating{profile.review_count !== 1 ? 's' : ''})
              </span>
            </>
          ) : (
            <span className="text-sm text-gray-400">No ratings yet</span>
          )}
        </div>
      </div>

      {/* Rating form for contractors */}
      {canRate && (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-gray-900">Rate this consumer</h2>

          {submitted || alreadyRated ? (
            <p className="text-sm text-green-700">
              {alreadyRated ? 'You have already rated this consumer.' : 'Your rating was submitted.'}
            </p>
          ) : (
            <form onSubmit={handleRatingSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Rating</label>
                <StarRating value={rating} onChange={setRating} />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Comment <span className="text-gray-400">(optional, max 500 chars)</span>
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={500}
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-right text-xs text-gray-400">{comment.length}/500</p>
              </div>

              {submitError && <p className="text-sm text-red-600">{submitError}</p>}

              <button
                type="submit"
                disabled={submitting || rating === 0}
                className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
              >
                {submitting ? 'Submitting…' : 'Submit Rating'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

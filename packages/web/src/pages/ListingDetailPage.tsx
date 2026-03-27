import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StarRating from '../components/StarRating';
import CategoryBadge from '../components/CategoryBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { apiFetch } from '../api/client';

interface ListingImage {
  id: string;
  storage_key: string;
  position: number;
}

interface Listing {
  id: string;
  title: string;
  description: string;
  category_id: string;
  category_name?: string;
  price_min: number;
  price_max?: number;
  availability?: string;
  contractor_id: string;
  contractor_name?: string;
  is_verified?: boolean;
  avg_rating?: number;
  review_count?: number;
  images?: ListingImage[];
}

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setNotFound(false);

    apiFetch<Listing>(`/listings/${id}`)
      .then(setListing)
      .catch((err: Error & { status?: number }) => {
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message || 'Failed to load listing');
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <LoadingSpinner className="py-24" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <p className="text-2xl font-semibold text-gray-700">Listing not found</p>
          <p className="mt-2 text-sm text-gray-500">
            This listing may have been removed or the link is incorrect.
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-6 text-sm text-blue-600 hover:underline"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16">
          <ErrorMessage message={error} />
        </div>
      </div>
    );
  }

  if (!listing) return null;

  const images = listing.images ?? [];

  const priceLabel = listing.price_max
    ? `$${listing.price_min} – $${listing.price_max}`
    : `$${listing.price_min}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Image gallery / photo count */}
        <section aria-label="Listing photos">
          {images.length === 0 ? (
            <div className="w-full h-48 bg-gray-200 rounded-xl flex items-center justify-center text-gray-400 text-sm">
              No photos available
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-gray-800 text-white text-sm font-medium px-3 py-1.5 rounded-full">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {images.length} photo{images.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Main listing details */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
              {/* Category badge */}
              {listing.category_name && (
                <CategoryBadge name={listing.category_name} />
              )}

              {/* Title */}
              <h1 className="text-2xl font-bold text-gray-900">{listing.title}</h1>

              {/* Price */}
              <p className="text-xl font-semibold text-blue-700">{priceLabel}</p>

              {/* Availability */}
              {listing.availability && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium text-gray-700">Availability:</span>{' '}
                  {listing.availability}
                </p>
              )}

              {/* Description */}
              <div>
                <h2 className="text-sm font-semibold text-gray-700 mb-1">About this service</h2>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                  {listing.description}
                </p>
              </div>
            </div>
          </div>

          {/* Contractor summary card + CTA */}
          <aside className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Service Provider
              </h2>

              <Link
                to={`/contractors/${listing.contractor_id}`}
                className="block group"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {listing.contractor_name ?? 'View Profile'}
                  </span>
                  {listing.is_verified && (
                    <span className="text-sm font-medium text-blue-600">✓ Verified</span>
                  )}
                </div>
              </Link>

              {listing.avg_rating != null && (
                <div className="flex items-center gap-2">
                  <StarRating rating={listing.avg_rating} size="sm" />
                  <span className="text-sm text-gray-700">
                    {listing.avg_rating.toFixed(1)}
                    {listing.review_count != null && (
                      <span className="text-gray-500">
                        {' '}({listing.review_count} review{listing.review_count !== 1 ? 's' : ''})
                      </span>
                    )}
                  </span>
                </div>
              )}

              <Link
                to={`/contractors/${listing.contractor_id}`}
                className="block w-full text-center bg-blue-600 text-white text-sm font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
              >
                Send Inquiry
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

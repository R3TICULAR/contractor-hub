import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StarRating from '../components/StarRating';
import ListingCard from '../components/ListingCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ReviewsSection from '../components/ReviewsSection';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Listing {
  id: string;
  title: string;
  category_id: string;
  category_name?: string;
  price_min: number;
  price_max?: number;
  avg_rating?: number;
  review_count?: number;
  contractor_name?: string;
  is_verified?: boolean;
}

interface ContractorProfile {
  user_id: string;
  display_name: string;
  bio?: string;
  service_area?: string;
  is_verified: boolean;
  avg_rating?: number;
  review_count?: number;
  listings: Listing[];
}

export default function ContractorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState<ContractorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // Inquiry form state
  const [showContactForm, setShowContactForm] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquirySuccess, setInquirySuccess] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setNotFound(false);

    apiFetch<ContractorProfile>(`/contractors/${id}`)
      .then(setProfile)
      .catch((err: Error & { status?: number }) => {
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message || 'Failed to load profile');
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !message.trim()) return;

    setSubmitting(true);
    setInquiryError(null);

    try {
      await apiFetch('/inquiries', {
        method: 'POST',
        body: JSON.stringify({ contractor_id: id, message: message.trim() }),
      });
      setInquirySuccess(true);
      setMessage('');
    } catch (err: unknown) {
      const apiErr = err as Error & { status?: number; body?: { message?: string } };
      if (apiErr.status === 429) {
        setInquiryError(
          apiErr.body?.message ??
            'You have reached the inquiry limit for this contractor. Please try again later.',
        );
      } else {
        setInquiryError(apiErr.message || 'Failed to send inquiry');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const contactForm = (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
      <h2 className="text-base font-semibold text-gray-900">Contact Contractor</h2>

      {!user || user.role !== 'consumer' ? (
        <p className="text-sm text-gray-600">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-blue-600 hover:underline font-medium"
          >
            Login
          </button>{' '}
          to contact this contractor.
        </p>
      ) : inquirySuccess ? (
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-4 py-3">
          Your message was sent successfully.
        </p>
      ) : (
        <form onSubmit={handleInquirySubmit} className="space-y-3">
          {inquiryError && <ErrorMessage message={inquiryError} />}
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe what you need..."
            rows={4}
            required
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            aria-label="Inquiry message"
          />
          <button
            type="submit"
            disabled={submitting || !message.trim()}
            className="w-full bg-blue-600 text-white text-sm font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Sending…' : 'Send Message'}
          </button>
        </form>
      )}
    </div>
  );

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
          <p className="text-2xl font-semibold text-gray-700">Contractor not found</p>
          <p className="mt-2 text-sm text-gray-500">
            This profile may have been removed or the link is incorrect.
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

  if (!profile) return null;

  const profileSection = (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
      {/* Name + verified badge */}
      <div className="flex items-start gap-2 flex-wrap">
        <h1 className="text-2xl font-bold text-gray-900">{profile.display_name}</h1>
        {profile.is_verified && (
          <span className="mt-1 text-sm font-medium text-blue-600 flex items-center gap-0.5">
            ✓ Verified
          </span>
        )}
      </div>

      {/* Rating */}
      {profile.avg_rating != null && (
        <div className="flex items-center gap-2">
          <StarRating rating={profile.avg_rating} size="sm" />
          <span className="text-sm text-gray-700">
            {profile.avg_rating.toFixed(1)}
            {profile.review_count != null && (
              <span className="text-gray-500"> ({profile.review_count} review{profile.review_count !== 1 ? 's' : ''})</span>
            )}
          </span>
        </div>
      )}

      {/* Bio */}
      {profile.bio && (
        <p className="text-sm text-gray-600 leading-relaxed">{profile.bio}</p>
      )}

      {/* Service area */}
      {profile.service_area && (
        <p className="text-sm text-gray-500">
          <span className="font-medium text-gray-700">Service area:</span> {profile.service_area}
        </p>
      )}

      {/* Contact button — mobile only (lg+ shows form inline on right) */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setShowContactForm((v) => !v)}
          className="w-full bg-blue-600 text-white text-sm font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
        >
          {showContactForm ? 'Hide Contact Form' : 'Contact'}
        </button>
        {showContactForm && <div className="mt-4">{contactForm}</div>}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Two-column grid on md+, single column on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left column: profile info */}
          <div className="md:col-span-2 space-y-8">
            {profileSection}

            {/* Listings */}
            <section aria-labelledby="services-heading">
              <h2 id="services-heading" className="text-lg font-semibold text-gray-900 mb-4">
                Services
              </h2>
              {profile.listings.length === 0 ? (
                <p className="text-sm text-gray-500">No active listings.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.listings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              )}
            </section>

            {/* Reviews */}
            <section aria-labelledby="reviews-heading">
              <h2 id="reviews-heading" className="text-lg font-semibold text-gray-900 mb-4">
                Reviews
              </h2>
              {id && <ReviewsSection contractorId={id} />}
            </section>
          </div>

          {/* Right column: contact form (lg+ only) */}
          <aside className="hidden lg:block space-y-6">
            {contactForm}
          </aside>
        </div>
      </div>
    </div>
  );
}

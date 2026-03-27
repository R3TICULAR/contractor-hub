import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ListingForm from '../components/ListingForm';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';

interface Listing {
  id: string;
  title: string;
  price_min: number;
  price_max?: number;
  is_active: boolean;
  category_id: string;
  category_name?: string;
  description?: string;
  availability?: string;
}

interface ContractorProfile {
  user_id: string;
  display_name: string;
  listings: Listing[];
}

interface InquiryReply {
  id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

interface Inquiry {
  id: string;
  consumer_id: string;
  consumer_name?: string;
  message: string;
  created_at: string;
  replies?: InquiryReply[];
}

interface InquiriesResponse {
  data: Inquiry[];
  total?: number;
}

type ActiveTab = 'listings' | 'inquiries';

export default function ContractorDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Redirect if not a contractor (belt-and-suspenders on top of ProtectedRoute)
  useEffect(() => {
    if (user && user.role !== 'contractor') {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  // Profile + listings state
  const [listings, setListings] = useState<Listing[]>([]);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Inquiries state
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(true);
  const [inquiriesError, setInquiriesError] = useState<string | null>(null);
  const [expandedInquiry, setExpandedInquiry] = useState<string | null>(null);

  // Listing form state
  const [showListingForm, setShowListingForm] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);

  // Tab state (md+ only)
  const [activeTab, setActiveTab] = useState<ActiveTab>('listings');

  const fetchProfile = useCallback(() => {
    if (!user) return;
    setProfileLoading(true);
    setProfileError(null);
    apiFetch<ContractorProfile>(`/contractors/${user.id}`)
      .then((profile) => setListings(profile.listings ?? []))
      .catch((err: Error) => setProfileError(err.message || 'Failed to load listings'))
      .finally(() => setProfileLoading(false));
  }, [user]);

  const fetchInquiries = useCallback(() => {
    setInquiriesLoading(true);
    setInquiriesError(null);
    apiFetch<InquiriesResponse | Inquiry[]>('/inquiries?page=0')
      .then((res) => {
        // Handle both array and paginated object responses
        const items = Array.isArray(res) ? res : (res as InquiriesResponse).data ?? [];
        setInquiries(items);
      })
      .catch((err: Error) => setInquiriesError(err.message || 'Failed to load inquiries'))
      .finally(() => setInquiriesLoading(false));
  }, []);

  useEffect(() => {
    fetchProfile();
    fetchInquiries();
  }, [fetchProfile, fetchInquiries]);

  function handleCreateListing() {
    setEditingListing(null);
    setShowListingForm(true);
  }

  function handleEditListing(listing: Listing) {
    setEditingListing(listing);
    setShowListingForm(true);
  }

  async function handleDeleteListing(id: string, title: string) {
    if (!window.confirm(`Delete listing "${title}"? This cannot be undone.`)) return;
    try {
      await apiFetch(`/listings/${id}`, { method: 'DELETE' });
      fetchProfile();
    } catch (err: unknown) {
      const e = err as Error;
      alert(e.message || 'Failed to delete listing');
    }
  }

  function handleFormSuccess() {
    setShowListingForm(false);
    setEditingListing(null);
    fetchProfile();
  }

  function handleFormCancel() {
    setShowListingForm(false);
    setEditingListing(null);
  }

  function toggleInquiry(id: string) {
    setExpandedInquiry((prev) => (prev === id ? null : id));
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  // ── Listings section ──────────────────────────────────────────────────────
  const listingsSection = (
    <section aria-labelledby="listings-heading">
      <div className="flex items-center justify-between mb-4">
        <h2 id="listings-heading" className="text-lg font-semibold text-gray-900">
          My Listings
        </h2>
        <button
          type="button"
          onClick={handleCreateListing}
          className="bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
        >
          + Create Listing
        </button>
      </div>

      {/* Listing form modal/toggle */}
      {showListingForm && (
        <div className="mb-6 bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-base font-semibold text-gray-900 mb-4">
            {editingListing ? 'Edit Listing' : 'New Listing'}
          </h3>
          <ListingForm
            listing={editingListing ?? undefined}
            onSuccess={handleFormSuccess}
            onCancel={handleFormCancel}
          />
        </div>
      )}

      {profileLoading ? (
        <LoadingSpinner className="py-12" />
      ) : profileError ? (
        <ErrorMessage message={profileError} />
      ) : listings.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p className="text-sm">No listings yet.</p>
          <p className="text-xs mt-1">Create your first listing to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Title</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Price</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {listings.map((listing) => (
                <tr key={listing.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{listing.title}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {listing.price_min != null
                      ? listing.price_max != null
                        ? `$${listing.price_min} – $${listing.price_max}`
                        : `$${listing.price_min}`
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        listing.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {listing.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleEditListing(listing)}
                      className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteListing(listing.id, listing.title)}
                      className="text-red-600 hover:text-red-800 text-xs font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  // ── Inquiries section ─────────────────────────────────────────────────────
  const inquiriesSection = (
    <section aria-labelledby="inquiries-heading">
      <h2 id="inquiries-heading" className="text-lg font-semibold text-gray-900 mb-4">
        Inquiries
      </h2>

      {inquiriesLoading ? (
        <LoadingSpinner className="py-12" />
      ) : inquiriesError ? (
        <ErrorMessage message={inquiriesError} />
      ) : inquiries.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p className="text-sm">No inquiries yet.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {inquiries.map((inquiry) => {
            const isExpanded = expandedInquiry === inquiry.id;
            const preview = inquiry.message.length > 100
              ? inquiry.message.slice(0, 100) + '…'
              : inquiry.message;

            return (
              <li
                key={inquiry.id}
                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleInquiry(inquiry.id)}
                  className="w-full text-left px-5 py-4 hover:bg-gray-50 transition-colors"
                  aria-expanded={isExpanded}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {inquiry.consumer_name ?? `Consumer ${inquiry.consumer_id.slice(0, 8)}`}
                      </p>
                      <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{preview}</p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-xs text-gray-400">{formatDate(inquiry.created_at)}</p>
                      <span className="text-xs text-blue-600 mt-1 block">
                        {isExpanded ? '▲ Collapse' : '▼ Expand'}
                      </span>
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-gray-100 px-5 py-4 space-y-4 bg-gray-50">
                    {/* Original message */}
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        Original Message
                      </p>
                      <p className="text-sm text-gray-800 whitespace-pre-wrap">{inquiry.message}</p>
                    </div>

                    {/* Replies thread */}
                    {inquiry.replies && inquiry.replies.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                          Replies
                        </p>
                        <ul className="space-y-2">
                          {inquiry.replies.map((reply) => (
                            <li
                              key={reply.id}
                              className="bg-white rounded-lg border border-gray-200 px-4 py-3"
                            >
                              <p className="text-xs text-gray-400 mb-1">{formatDate(reply.created_at)}</p>
                              <p className="text-sm text-gray-800 whitespace-pre-wrap">{reply.message}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  // ── Page render ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">My Dashboard</h1>

        {/* Mobile: stacked sections */}
        <div className="md:hidden space-y-10">
          {listingsSection}
          {inquiriesSection}
        </div>

        {/* md+: tabbed layout */}
        <div className="hidden md:block">
          {/* Tab bar */}
          <div className="flex border-b border-gray-200 mb-6" role="tablist">
            {(['listings', 'inquiries'] as ActiveTab[]).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab === 'listings' ? 'My Listings' : 'Inquiries'}
              </button>
            ))}
          </div>

          {/* Tab panels */}
          <div role="tabpanel">
            {activeTab === 'listings' ? listingsSection : inquiriesSection}
          </div>
        </div>
      </div>
    </div>
  );
}

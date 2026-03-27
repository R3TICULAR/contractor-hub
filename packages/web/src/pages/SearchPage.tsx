import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ListingCard from '../components/ListingCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { apiFetch } from '../api/client';

const FEATURE_VERIFICATION = import.meta.env.VITE_FEATURE_VERIFICATION === 'true';

interface Category {
  id: string;
  name: string;
}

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

interface SearchResponse {
  listings: Listing[];
  no_results_message?: string;
}

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
];

const RATING_OPTIONS = [
  { value: '', label: 'Any rating' },
  { value: '1', label: '1+ stars' },
  { value: '2', label: '2+ stars' },
  { value: '3', label: '3+ stars' },
  { value: '4', label: '4+ stars' },
  { value: '5', label: '5 stars' },
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Derive current filter values from URL
  const urlQ = searchParams.get('q') ?? '';
  const urlCategory = searchParams.get('category') ?? '';
  const urlMinPrice = searchParams.get('min_price') ?? '';
  const urlMaxPrice = searchParams.get('max_price') ?? '';
  const urlMinRating = searchParams.get('min_rating') ?? '';
  const urlSort = searchParams.get('sort') ?? 'relevance';
  const urlVerifiedOnly = searchParams.get('verified_only') === 'true';

  // Local form state (uncommitted until Apply is clicked)
  const [draftQ, setDraftQ] = useState(urlQ);
  const [draftCategory, setDraftCategory] = useState(urlCategory);
  const [draftMinPrice, setDraftMinPrice] = useState(urlMinPrice);
  const [draftMaxPrice, setDraftMaxPrice] = useState(urlMaxPrice);
  const [draftMinRating, setDraftMinRating] = useState(urlMinRating);
  const [draftSort, setDraftSort] = useState(urlSort);
  const [draftVerifiedOnly, setDraftVerifiedOnly] = useState(urlVerifiedOnly);

  // Data state
  const [listings, setListings] = useState<Listing[]>([]);
  const [noResultsMessage, setNoResultsMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Categories for the filter dropdown
  const [categories, setCategories] = useState<Category[]>([]);

  // Mobile filter drawer
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Fetch categories once on mount
  useEffect(() => {
    apiFetch<Category[]>('/categories')
      .then(setCategories)
      .catch(() => {/* non-critical, silently ignore */});
  }, []);

  // Fetch search results whenever URL params change
  const fetchResults = useCallback(() => {
    const params = new URLSearchParams();
    if (urlQ) params.set('q', urlQ);
    if (urlCategory) params.set('category', urlCategory);
    if (urlMinPrice) params.set('min_price', urlMinPrice);
    if (urlMaxPrice) params.set('max_price', urlMaxPrice);
    if (urlMinRating) params.set('min_rating', urlMinRating);
    if (urlSort && urlSort !== 'relevance') params.set('sort', urlSort);
    if (FEATURE_VERIFICATION && urlVerifiedOnly) params.set('verified_only', 'true');

    setLoading(true);
    setError(null);

    apiFetch<SearchResponse>(`/search?${params.toString()}`)
      .then((data) => {
        setListings(data.listings ?? []);
        setNoResultsMessage(data.no_results_message ?? null);
      })
      .catch((err: Error) => setError(err.message || 'Search failed'))
      .finally(() => setLoading(false));
  }, [urlQ, urlCategory, urlMinPrice, urlMaxPrice, urlMinRating, urlSort, urlVerifiedOnly]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Sync draft state when URL changes externally (e.g. back/forward navigation)
  useEffect(() => {
    setDraftQ(urlQ);
    setDraftCategory(urlCategory);
    setDraftMinPrice(urlMinPrice);
    setDraftMaxPrice(urlMaxPrice);
    setDraftMinRating(urlMinRating);
    setDraftSort(urlSort);
    setDraftVerifiedOnly(urlVerifiedOnly);
  }, [urlQ, urlCategory, urlMinPrice, urlMaxPrice, urlMinRating, urlSort, urlVerifiedOnly]);

  function applyFilters() {
    const next = new URLSearchParams();
    if (draftQ.trim()) next.set('q', draftQ.trim());
    if (draftCategory) next.set('category', draftCategory);
    if (draftMinPrice) next.set('min_price', draftMinPrice);
    if (draftMaxPrice) next.set('max_price', draftMaxPrice);
    if (draftMinRating) next.set('min_rating', draftMinRating);
    if (draftSort && draftSort !== 'relevance') next.set('sort', draftSort);
    if (FEATURE_VERIFICATION && draftVerifiedOnly) next.set('verified_only', 'true');
    setSearchParams(next);
    setFiltersOpen(false);
  }

  const filterPanel = (
    <div className="space-y-5">
      <h2 className="text-base font-semibold text-gray-900">Filters</h2>

      {/* Keyword */}
      <div>
        <label htmlFor="filter-q" className="block text-sm font-medium text-gray-700 mb-1">
          Keyword
        </label>
        <input
          id="filter-q"
          type="text"
          value={draftQ}
          onChange={(e) => setDraftQ(e.target.value)}
          placeholder="Search listings..."
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Category */}
      <div>
        <label htmlFor="filter-category" className="block text-sm font-medium text-gray-700 mb-1">
          Category
        </label>
        <select
          id="filter-category"
          value={draftCategory}
          onChange={(e) => setDraftCategory(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Price range */}
      <div>
        <span className="block text-sm font-medium text-gray-700 mb-1">Price range</span>
        <div className="flex gap-2">
          <input
            type="number"
            value={draftMinPrice}
            onChange={(e) => setDraftMinPrice(e.target.value)}
            placeholder="Min"
            min={0}
            className="w-1/2 rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Minimum price"
          />
          <input
            type="number"
            value={draftMaxPrice}
            onChange={(e) => setDraftMaxPrice(e.target.value)}
            placeholder="Max"
            min={0}
            className="w-1/2 rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Maximum price"
          />
        </div>
      </div>

      {/* Min rating */}
      <div>
        <label htmlFor="filter-rating" className="block text-sm font-medium text-gray-700 mb-1">
          Minimum rating
        </label>
        <select
          id="filter-rating"
          value={draftMinRating}
          onChange={(e) => setDraftMinRating(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {RATING_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Sort */}
      <div>
        <label htmlFor="filter-sort" className="block text-sm font-medium text-gray-700 mb-1">
          Sort by
        </label>
        <select
          id="filter-sort"
          value={draftSort}
          onChange={(e) => setDraftSort(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Verified only (feature flag) */}
      {FEATURE_VERIFICATION && (
        <div className="flex items-center gap-2">
          <input
            id="filter-verified"
            type="checkbox"
            checked={draftVerifiedOnly}
            onChange={(e) => setDraftVerifiedOnly(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="filter-verified" className="text-sm text-gray-700">
            Verified contractors only
          </label>
        </div>
      )}

      {/* Apply button */}
      <button
        type="button"
        onClick={applyFilters}
        className="w-full bg-blue-600 text-white text-sm font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
      >
        Apply Filters
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Mobile: Filters toggle button */}
        <div className="lg:hidden mb-4">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-md px-4 py-2 bg-white hover:bg-gray-50 transition-colors"
            aria-expanded={filtersOpen}
            aria-controls="mobile-filter-drawer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
            </svg>
            Filters
          </button>

          {/* Mobile drawer */}
          {filtersOpen && (
            <div
              id="mobile-filter-drawer"
              className="mt-3 bg-white rounded-xl border border-gray-200 shadow-md p-5"
            >
              {filterPanel}
            </div>
          )}
        </div>

        <div className="flex gap-8">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 sticky top-6">
              {filterPanel}
            </div>
          </aside>

          {/* Results */}
          <main className="flex-1 min-w-0">
            {loading && <LoadingSpinner className="py-16" />}

            {!loading && error && (
              <ErrorMessage message={error} className="mb-4" />
            )}

            {!loading && !error && listings.length === 0 && (
              <div className="text-center py-16 text-gray-500">
                <p className="text-lg font-medium">
                  {noResultsMessage ?? 'No listings found. Try broadening your search criteria.'}
                </p>
              </div>
            )}

            {!loading && !error && listings.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

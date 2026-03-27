import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { apiFetch } from '../api/client';

interface Category {
  id: string;
  name: string;
}

// Category icons mapping using SVG paths (Heroicons style)
const CATEGORY_ICONS: Record<string, JSX.Element> = {
  default: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z" />
    </svg>
  ),
};

const FEATURED_STATS = [
  { value: '10,000+', label: 'Verified Contractors' },
  { value: '50,000+', label: 'Jobs Completed' },
  { value: '4.9★', label: 'Average Rating' },
  { value: '200+', label: 'Service Categories' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Category[]>('/categories')
      .then(setCategories)
      .catch((err: Error) => setError(err.message || 'Failed to load categories'))
      .finally(() => setLoading(false));
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/search?${params.toString()}`);
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f7f9fb', fontFamily: 'Inter, sans-serif' }}>
      <Navbar />

      {/* Hero Section */}
      <section
        className="relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #001847 0%, #0040a1 50%, #0056d2 100%)',
          minHeight: '560px',
        }}
      >
        {/* Background texture */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 20% 50%, #b2c5ff 0%, transparent 50%), radial-gradient(circle at 80% 20%, #dae2ff 0%, transparent 40%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            {/* Label */}
            <span
              className="inline-block text-xs font-semibold tracking-widest uppercase mb-6 px-3 py-1 rounded-full"
              style={{ color: '#b2c5ff', backgroundColor: 'rgba(178,197,255,0.15)', letterSpacing: '0.1em' }}
            >
              Trusted Contractor Marketplace
            </span>

            {/* Headline */}
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight"
              style={{ fontFamily: 'Manrope, Inter, sans-serif', letterSpacing: '-0.02em' }}
            >
              Find Trusted
              <br />
              <span style={{ color: '#b2c5ff' }}>Contractors</span>
              <br />
              Near You
            </h1>

            <p className="text-lg mb-10" style={{ color: '#dae2ff' }}>
              Browse verified professionals for any job — from plumbing to landscaping.
            </p>

            {/* Glassmorphism Search Bar */}
            <form
              onSubmit={handleSearch}
              className="rounded-2xl p-2 flex flex-col sm:flex-row gap-2"
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                boxShadow: '0 20px 40px rgba(25,28,30,0.2)',
              }}
            >
              {/* Search input */}
              <div className="flex-1 flex items-center gap-3 px-4 py-2 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.9)' }}>
                <svg className="w-5 h-5 shrink-0" style={{ color: '#0040a1' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What service do you need?"
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                  style={{ color: '#191c1e' }}
                  aria-label="Search query"
                />
              </div>

              {/* Location input */}
              <div className="flex items-center gap-3 px-4 py-2 rounded-xl sm:w-48" style={{ backgroundColor: 'rgba(255,255,255,0.9)' }}>
                <svg className="w-5 h-5 shrink-0" style={{ color: '#0040a1' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location"
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                  style={{ color: '#191c1e' }}
                  aria-label="Location"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-3 rounded-xl font-semibold text-sm text-white transition-all hover:opacity-90 cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #0040a1, #0056d2)' }}
              >
                Search
              </button>
            </form>

            {/* Quick links */}
            <div className="mt-5 flex flex-wrap gap-2">
              {['Plumbing', 'Electrical', 'Carpentry', 'Landscaping'].map((term) => (
                <button
                  key={term}
                  onClick={() => navigate(`/search?q=${encodeURIComponent(term)}`)}
                  className="text-xs px-3 py-1.5 rounded-full cursor-pointer transition-colors hover:bg-white/20"
                  style={{ color: '#dae2ff', backgroundColor: 'rgba(255,255,255,0.1)' }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section style={{ backgroundColor: '#ffffff', boxShadow: '0 4px 24px rgba(25,28,30,0.06)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURED_STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-2xl font-bold" style={{ color: '#0040a1', fontFamily: 'Manrope, sans-serif' }}>
                  {stat.value}
                </p>
                <p className="text-xs mt-1" style={{ color: '#424654' }}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#0040a1', letterSpacing: '0.1em' }}>
            Browse Services
          </span>
          <h2
            className="text-3xl font-bold mt-2"
            style={{ color: '#191c1e', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
          >
            What do you need done?
          </h2>
        </div>

        {loading && <div className="py-12 flex justify-center"><LoadingSpinner /></div>}
        {error && <ErrorMessage message={error} />}

        {!loading && !error && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => navigate(`/search?category=${encodeURIComponent(cat.id)}`)}
                className="group flex flex-col items-center gap-3 p-5 rounded-2xl cursor-pointer transition-all hover:-translate-y-1"
                style={{
                  backgroundColor: '#ffffff',
                  boxShadow: '0 4px 16px rgba(25,28,30,0.06)',
                }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors group-hover:bg-blue-600"
                  style={{ backgroundColor: '#dae2ff', color: '#0040a1' }}
                >
                  {CATEGORY_ICONS[cat.name.toLowerCase()] ?? CATEGORY_ICONS.default}
                </div>
                <span className="text-sm font-medium text-center leading-tight" style={{ color: '#191c1e' }}>
                  {cat.name}
                </span>
              </button>
            ))}

            {/* Browse all */}
            <button
              onClick={() => navigate('/search')}
              className="flex flex-col items-center gap-3 p-5 rounded-2xl cursor-pointer transition-all hover:-translate-y-1"
              style={{ backgroundColor: '#f2f4f6' }}
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#e0e3e5', color: '#424654' }}>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 13.5V3.75m0 9.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 3.75V16.5m12-3V3.75m0 9.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 3.75V16.5m-6-9V3.75m0 3.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 9.75V10.5" />
                </svg>
              </div>
              <span className="text-sm font-medium text-center" style={{ color: '#424654' }}>Browse All</span>
            </button>
          </div>
        )}
      </section>

      {/* How it works */}
      <section style={{ backgroundColor: '#f2f4f6' }} className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#0040a1', letterSpacing: '0.1em' }}>
              Simple Process
            </span>
            <h2
              className="text-3xl font-bold mt-2"
              style={{ color: '#191c1e', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
            >
              How ContractorHub works
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Search & Filter',
                desc: 'Browse contractors by service, location, rating, and price range.',
              },
              {
                step: '02',
                title: 'Review Profiles',
                desc: 'Read verified reviews, check portfolios, and compare pricing.',
              },
              {
                step: '03',
                title: 'Send an Inquiry',
                desc: 'Contact contractors directly and get quotes for your project.',
              },
            ].map((item) => (
              <div key={item.step} className="flex gap-5">
                <span
                  className="text-4xl font-bold shrink-0 leading-none"
                  style={{ color: '#dae2ff', fontFamily: 'Manrope, sans-serif' }}
                >
                  {item.step}
                </span>
                <div>
                  <h3 className="font-semibold mb-1" style={{ color: '#191c1e', fontFamily: 'Manrope, sans-serif' }}>
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: '#424654' }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section
        className="py-16"
        style={{ background: 'linear-gradient(135deg, #001847 0%, #0040a1 100%)' }}
      >
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2
            className="text-3xl font-bold text-white mb-4"
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
          >
            Are you a contractor?
          </h2>
          <p className="mb-8" style={{ color: '#dae2ff' }}>
            Join thousands of professionals already growing their business on ContractorHub.
          </p>
          <button
            onClick={() => navigate('/register')}
            className="px-8 py-3 rounded-xl font-semibold text-sm cursor-pointer transition-all hover:opacity-90"
            style={{ backgroundColor: '#ffffff', color: '#0040a1' }}
          >
            List Your Services
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8" style={{ backgroundColor: '#191c1e' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-bold text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            ContractorHub
          </span>
          <p className="text-xs" style={{ color: '#737785' }}>
            © {new Date().getFullYear()} ContractorHub. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

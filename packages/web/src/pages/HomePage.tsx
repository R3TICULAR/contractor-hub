import { useState, useEffect, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Category {
  id: string;
  name: string;
}

const CATEGORY_ICONS: Record<string, JSX.Element> = {
  plumbing: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21a48.309 48.309 0 01-8.135-.687c-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
    </svg>
  ),
  electrical: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
    </svg>
  ),
  carpentry: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z" />
    </svg>
  ),
  painting: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />
    </svg>
  ),
  landscaping: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
    </svg>
  ),
  hvac: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM12 9.75v4.5" />
    </svg>
  ),
  roofing: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  ),
  cleaning: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  default: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0l4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0l-5.571 3-5.571-3" />
    </svg>
  ),
};

const FEATURED_STATS = [
  { value: '10,000+', label: 'Verified Contractors' },
  { value: '50,000+', label: 'Jobs Completed' },
  { value: '4.9★', label: 'Average Rating' },
  { value: '200+', label: 'Service Categories' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Search & Filter', desc: 'Browse contractors by service, location, rating, and price range.' },
  { step: '02', title: 'Review Profiles', desc: 'Read verified reviews, check portfolios, and compare pricing.' },
  { step: '03', title: 'Send an Inquiry', desc: 'Contact contractors directly and get quotes for your project.' },
];

// Wrench/tool SVG logo mark
function LogoMark() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="8" fill="#0040a1"/>
      <path d="M22.5 9.5C21.1 8.1 19.1 7.5 17.2 7.9L20 10.7L19.3 13.3L16.7 14L13.9 11.2C13.5 13.1 14.1 15.1 15.5 16.5C16.9 17.9 18.9 18.5 20.8 18.1L24.8 22.1C25.4 22.7 25.4 23.7 24.8 24.3C24.2 24.9 23.2 24.9 22.6 24.3L18.6 20.3C16.7 20.7 14.7 20.1 13.3 18.7C11.9 17.3 11.3 15.3 11.7 13.4L8 9.7L10.5 7.2L14.2 10.9L15.5 10.5L15.9 9.2L12.2 5.5C14.1 5.1 16.1 5.7 17.5 7.1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

      {/* ── NAVBAR ── */}
      <header
        className="sticky top-0 z-50 w-full"
        style={{ backgroundColor: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #e0e3e5' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <LogoMark />
              <span className="text-lg font-bold" style={{ color: '#191c1e', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}>
                ContractorHub
              </span>
            </Link>

            {/* Desktop nav links */}
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/search" className="font-manrope font-bold tracking-tight text-blue-700 dark:text-blue-400 border-b-2 border-blue-700 dark:border-blue-400 pb-1" style={{ color: '#424654' }}>
                Find Pros
              </Link>
              <Link to="/search?sort=rating" className="font-manrope font-bold tracking-tight text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-300 transition-colors" style={{ color: '#424654' }}>
                Top Rated
              </Link>
              <Link to="/search?verified_only=true" className="font-manrope font-bold tracking-tight text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-300 transition-colors" style={{ color: '#424654' }}>
                Verified Pros
              </Link>
              {user?.role === 'contractor' && (
                <>
                  <Link to="/dashboard" className="text-sm font-medium transition-colors hover:text-blue-600" style={{ color: '#424654' }}>
                    Dashboard
                  </Link>
                  <Link to="/inquiries" className="text-sm font-medium transition-colors hover:text-blue-600" style={{ color: '#424654' }}>
                    Inquiries
                  </Link>
                </>
              )}
              {user?.role === 'consumer' && (
                <Link to="/inquiries" className="text-sm font-medium transition-colors hover:text-blue-600" style={{ color: '#424654' }}>
                  My Inquiries
                </Link>
              )}
            </nav>

            {/* Desktop auth */}
            <div className="hidden md:flex items-center gap-3">
              {user ? (
                <>
                  <span className="text-sm" style={{ color: '#424654' }}>{user.email}</span>
                  <button
                    onClick={logout}
                    className="text-sm font-medium px-4 py-2 rounded-lg transition-colors hover:bg-gray-100 cursor-pointer"
                    style={{ color: '#424654' }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="text-sm font-medium px-4 py-2 rounded-lg transition-colors hover:bg-gray-100"
                    style={{ color: '#424654' }}
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="text-sm font-semibold px-4 py-2 rounded-lg text-white transition-opacity hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg, #0040a1, #0056d2)' }}
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 rounded-lg"
              style={{ color: '#424654' }}
              onClick={() => setMobileMenuOpen(o => !o)}
              aria-label="Toggle menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {mobileMenuOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                }
              </svg>
            </button>
          </div>

          {/* Mobile menu */}
          {mobileMenuOpen && (
            <div className="md:hidden py-3 border-t space-y-1" style={{ borderColor: '#e0e3e5' }}>
              <Link to="/search" className="block px-3 py-2 text-sm rounded-lg hover:bg-gray-50" style={{ color: '#424654' }} onClick={() => setMobileMenuOpen(false)}>Browse Services</Link>
              <Link to="/search?sort=rating" className="block px-3 py-2 text-sm rounded-lg hover:bg-gray-50" style={{ color: '#424654' }} onClick={() => setMobileMenuOpen(false)}>Top Rated</Link>
              <Link to="/search?verified_only=true" className="block px-3 py-2 text-sm rounded-lg hover:bg-gray-50" style={{ color: '#424654' }} onClick={() => setMobileMenuOpen(false)}>Verified Pros</Link>
              {user ? (
                <>
                  {user.role === 'contractor' && <Link to="/dashboard" className="block px-3 py-2 text-sm rounded-lg hover:bg-gray-50" style={{ color: '#424654' }} onClick={() => setMobileMenuOpen(false)}>Dashboard</Link>}
                  <Link to="/inquiries" className="block px-3 py-2 text-sm rounded-lg hover:bg-gray-50" style={{ color: '#424654' }} onClick={() => setMobileMenuOpen(false)}>Inquiries</Link>
                  <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-gray-50 text-red-600">Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="block px-3 py-2 text-sm rounded-lg hover:bg-gray-50" style={{ color: '#424654' }} onClick={() => setMobileMenuOpen(false)}>Log in</Link>
                  <Link to="/register" className="block px-3 py-2 text-sm font-semibold rounded-lg hover:bg-gray-50" style={{ color: '#0040a1' }} onClick={() => setMobileMenuOpen(false)}>Get Started</Link>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* ── HERO ── */}
      <section
        className="relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #001847 0%, #0040a1 55%, #0056d2 100%)', minHeight: '520px' }}
      >
        {/* Decorative blobs */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: 'radial-gradient(ellipse at 70% 40%, rgba(178,197,255,0.15) 0%, transparent 55%), radial-gradient(ellipse at 10% 80%, rgba(218,226,255,0.1) 0%, transparent 45%)',
        }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-12 items-center">

            {/* Left: copy + search */}
            <div>
              <span
                className="inline-block text-xs font-semibold tracking-widest uppercase mb-5 px-3 py-1 rounded-full"
                style={{ color: '#b2c5ff', backgroundColor: 'rgba(178,197,255,0.15)', letterSpacing: '0.1em' }}
              >
                Trusted Contractor Marketplace
              </span>

              <h1
                className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-5 leading-tight"
                style={{ fontFamily: 'Manrope, Inter, sans-serif', letterSpacing: '-0.02em' }}
              >
                Find Trusted<br />
                <span style={{ color: '#b2c5ff' }}>Contractors</span><br />
                Near You
              </h1>

              <p className="text-lg mb-8" style={{ color: '#dae2ff' }}>
                Browse verified professionals for any job — from plumbing to landscaping.
              </p>

              {/* Search bar */}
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
                <div className="flex-1 flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.95)' }}>
                  <svg className="w-4 h-4 shrink-0" style={{ color: '#0040a1' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                  <input
                    type="text"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="What service do you need?"
                    className="flex-1 bg-transparent text-sm focus:outline-none"
                    style={{ color: '#191c1e' }}
                    aria-label="Search query"
                  />
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl sm:w-44" style={{ backgroundColor: 'rgba(255,255,255,0.95)' }}>
                  <svg className="w-4 h-4 shrink-0" style={{ color: '#0040a1' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                  </svg>
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder="Location"
                    className="flex-1 bg-transparent text-sm focus:outline-none"
                    style={{ color: '#191c1e' }}
                    aria-label="Location"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl font-semibold text-sm text-white cursor-pointer transition-opacity hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #0040a1, #0056d2)' }}
                >
                  Search
                </button>
              </form>

              {/* Quick search tags */}
              <div className="mt-4 flex flex-wrap gap-2">
                {['Plumbing', 'Electrical', 'Carpentry', 'Landscaping', 'HVAC'].map(term => (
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

            {/* Right: stats card */}
            <div className="hidden lg:block">
              <div
                className="rounded-2xl p-8 grid grid-cols-2 gap-6"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(16px)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                {FEATURED_STATS.map(stat => (
                  <div key={stat.label} className="text-center p-4 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}>
                    <p className="text-3xl font-bold text-white mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
                      {stat.value}
                    </p>
                    <p className="text-xs" style={{ color: '#b2c5ff' }}>{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS BAR (mobile only) ── */}
      <section className="lg:hidden" style={{ backgroundColor: '#ffffff', boxShadow: '0 4px 24px rgba(25,28,30,0.06)' }}>
        <div className="max-w-7xl mx-auto px-4 py-5 grid grid-cols-2 gap-4">
          {FEATURED_STATS.map(stat => (
            <div key={stat.label} className="text-center">
              <p className="text-xl font-bold" style={{ color: '#0040a1', fontFamily: 'Manrope, sans-serif' }}>{stat.value}</p>
              <p className="text-xs mt-0.5" style={{ color: '#424654' }}>{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-10">
          <div>
            <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#0040a1', letterSpacing: '0.1em' }}>
              Browse Services
            </span>
            <h2 className="text-3xl font-bold mt-1" style={{ color: '#191c1e', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}>
              What do you need done?
            </h2>
          </div>
          <button
            onClick={() => navigate('/search')}
            className="hidden sm:flex items-center gap-1 text-sm font-medium cursor-pointer hover:underline"
            style={{ color: '#0040a1' }}
          >
            View all
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </button>
        </div>

        {loading && <div className="py-12 flex justify-center"><LoadingSpinner /></div>}
        {error && <ErrorMessage message={error} />}

        {!loading && !error && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => navigate(`/search?category=${encodeURIComponent(cat.id)}`)}
                className="group flex flex-col items-center gap-3 p-5 rounded-2xl cursor-pointer transition-all duration-200 hover:-translate-y-1"
                style={{ backgroundColor: '#ffffff', boxShadow: '0 4px 16px rgba(25,28,30,0.06)' }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-200 group-hover:bg-blue-600"
                  style={{ backgroundColor: '#dae2ff', color: '#0040a1' }}
                >
                  <span className="group-hover:[&_svg]:stroke-white">
                    {CATEGORY_ICONS[cat.name.toLowerCase()] ?? CATEGORY_ICONS.default}
                  </span>
                </div>
                <span className="text-sm font-medium text-center leading-tight" style={{ color: '#191c1e' }}>
                  {cat.name}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ── HOW IT WORKS ── */}
      <section style={{ backgroundColor: '#f2f4f6' }} className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#0040a1', letterSpacing: '0.1em' }}>
              Simple Process
            </span>
            <h2 className="text-3xl font-bold mt-2" style={{ color: '#191c1e', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}>
              How ContractorHub works
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 lg:gap-12">
            {HOW_IT_WORKS.map(item => (
              <div key={item.step} className="flex gap-5">
                <span className="text-5xl font-bold shrink-0 leading-none" style={{ color: '#dae2ff', fontFamily: 'Manrope, sans-serif' }}>
                  {item.step}
                </span>
                <div>
                  <h3 className="font-semibold mb-1" style={{ color: '#191c1e', fontFamily: 'Manrope, sans-serif' }}>{item.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: '#424654' }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="py-16" style={{ background: 'linear-gradient(135deg, #001847 0%, #0040a1 100%)' }}>
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4" style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}>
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

      {/* ── FOOTER ── */}
      <footer className="py-8" style={{ backgroundColor: '#191c1e' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <LogoMark />
            <span className="font-bold text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>ContractorHub</span>
          </div>
          <p className="text-xs" style={{ color: '#737785' }}>
            © {new Date().getFullYear()} ContractorHub. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

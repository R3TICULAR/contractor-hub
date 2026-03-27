import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const roleBadgeColors: Record<string, string> = {
  contractor: 'bg-green-100 text-green-800',
  consumer: 'bg-blue-100 text-blue-800',
  admin: 'bg-purple-100 text-purple-800',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <Link to="/" className="text-xl font-bold text-blue-600 hover:text-blue-700">
            ContractorHub
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <>
                {user.role === 'contractor' && (
                  <>
                    <Link to="/dashboard" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                      Dashboard
                    </Link>
                    <Link to="/inquiries" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                      Inquiries
                    </Link>
                  </>
                )}
                {user.role === 'consumer' && (
                  <Link to="/inquiries" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                    My Inquiries
                  </Link>
                )}
                <span className="text-sm text-gray-700">{user.email}</span>
                <span
                  className={`text-xs font-medium px-2 py-1 rounded-full ${roleBadgeColors[user.role] ?? 'bg-gray-100 text-gray-700'}`}
                >
                  {user.role}
                </span>
                <button
                  onClick={logout}
                  className="text-sm text-gray-600 hover:text-red-600 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                  Login
                </Link>
                <Link
                  to="/register"
                  className="text-sm bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Hamburger — mobile only */}
          <button
            className="md:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="text-xl leading-none">☰</span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-200 px-4 py-3 space-y-2 bg-white">
          {user ? (
            <>
              <p className="text-sm text-gray-700">{user.email}</p>
              <span
                className={`inline-block text-xs font-medium px-2 py-1 rounded-full ${roleBadgeColors[user.role] ?? 'bg-gray-100 text-gray-700'}`}
              >
                {user.role}
              </span>
              {user.role === 'contractor' && (
                <>
                  <Link to="/dashboard" className="block text-sm text-gray-700 hover:text-blue-600 py-1" onClick={() => setMenuOpen(false)}>
                    Dashboard
                  </Link>
                  <Link to="/inquiries" className="block text-sm text-gray-700 hover:text-blue-600 py-1" onClick={() => setMenuOpen(false)}>
                    Inquiries
                  </Link>
                </>
              )}
              {user.role === 'consumer' && (
                <Link to="/inquiries" className="block text-sm text-gray-700 hover:text-blue-600 py-1" onClick={() => setMenuOpen(false)}>
                  My Inquiries
                </Link>
              )}
              <button
                onClick={() => { logout(); setMenuOpen(false); }}
                className="block w-full text-left text-sm text-red-600 hover:text-red-700 py-1"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="block text-sm text-gray-700 hover:text-blue-600 py-1"
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="block text-sm text-gray-700 hover:text-blue-600 py-1"
                onClick={() => setMenuOpen(false)}
              >
                Register
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}

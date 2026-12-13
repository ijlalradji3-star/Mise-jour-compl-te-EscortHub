import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGrid, LogOut, Menu, Search, Shield, User, X, Plus } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

const NAV = [
  { to: '/', label: 'Accueil', icon: null },
  { to: '/catalogue', label: 'Catalogue', icon: LayoutGrid },
  { to: '/poster', label: 'Poster', icon: Plus },
  { to: '/contact', label: 'Contact', icon: null },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, signOut } = useAuth();
  const { push } = useToast();

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue');
  };

  const handleSignOut = async () => {
    await signOut();
    push('Vous êtes déconnecté.', 'success');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-[100] border-b border-line bg-black/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="shrink-0" aria-label="EscortHub - accueil">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition hover:text-accent ${
                  isActive ? 'text-accent' : 'text-muted'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition hover:border-accent/60 hover:text-accent"
            aria-label="Rechercher"
          >
            <Search size={16} />
          </button>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              {profile?.role === 'admin' ? (
                <Link to="/admin" className="btn-ghost border-accent/40 text-accent">
                  <Shield size={13} /> Admin
                </Link>
              ) : null}
              <span className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-muted">
                <User size={13} className="text-accent" />
                {profile?.username || profile?.email || 'Membre'}
              </span>
              <button type="button" onClick={handleSignOut} className="btn-ghost">
                <LogOut size={13} /> Sortir
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/connexion" className="btn-ghost">
                Connexion
              </Link>
              <Link to="/inscription" className="btn-secondary">
                Inscription
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition hover:border-accent/60 hover:text-accent lg:hidden"
            aria-label="Menu"
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-line bg-panel/95">
          <form onSubmit={submitSearch} className="mx-auto flex max-w-[1280px] items-center gap-3 px-4 py-3 sm:px-6">
            <Search size={16} className="text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un profil, une ville, une catégorie..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
            />
            <button type="submit" className="btn-primary px-4 py-2 text-sm">
              Chercher
            </button>
          </form>
        </div>
      ) : null}

      {menuOpen ? (
        <div className="border-t border-line bg-panel/95 px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive ? 'bg-accent/10 text-accent' : 'text-muted hover:text-body'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {profile?.role === 'admin' ? (
              <NavLink to="/admin" className="rounded-lg px-3 py-2.5 text-sm font-medium text-accent">
                Administration
              </NavLink>
            ) : null}
          </nav>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
            {user ? (
              <button type="button" onClick={handleSignOut} className="btn-ghost">
                <LogOut size={13} /> Déconnexion
              </button>
            ) : (
              <>
                <Link to="/connexion" className="btn-ghost">
                  Connexion
                </Link>
                <Link to="/inscription" className="btn-secondary">
                  Inscription
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

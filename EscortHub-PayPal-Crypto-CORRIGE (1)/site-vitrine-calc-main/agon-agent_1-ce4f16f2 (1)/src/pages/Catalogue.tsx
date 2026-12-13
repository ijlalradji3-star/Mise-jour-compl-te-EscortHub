import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { ErrorState, GridSkeleton } from '../components/Loading';
import { apiFetch } from '../lib/api';
import type { Product, Settings } from '../lib/types';
import { CATEGORIES } from '../lib/data';

export default function Catalogue() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [country, setCountry] = useState('all');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<Product | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productData, settingsData] = await Promise.all([
        apiFetch<Product[]>('/api/products'),
        apiFetch<Settings>('/api/settings'),
      ]);
      setProducts(productData || []);
      setSettings(settingsData || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger le catalogue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
  }, [searchParams]);

  const countries = useMemo(
    () => Array.from(new Set(products.map((p) => p.pays).filter(Boolean))).sort() as string[],
    [products],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((product) => {
      if (country !== 'all' && product.pays !== country) return false;
      if (category !== 'all' && product.categorie !== category) return false;
      if (!needle) return true;
      return [product.nom, product.lieu, product.pays, product.categorie, product.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [products, query, country, category]);

  const contact = settings.telegram_url || 'https://t.me/Polarish87';
  const hasFilters = query.trim() !== '' || country !== 'all' || category !== 'all';

  const reset = () => {
    setQuery('');
    setCountry('all');
    setCategory('all');
  };

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="section-title flex items-center gap-2">
            <LayoutGrid size={22} className="text-accent" /> Catalogue complet
          </h1>
          <p className="mt-1 text-sm text-muted">
            {loading ? 'Chargement des profils...' : `${filtered.length} profil(s) disponible(s)`}
          </p>
        </div>
      </div>

      <div className="card mb-8 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un nom, une ville, une catégorie..."
              className="input pl-10"
            />
          </div>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="input lg:w-56"
            aria-label="Filtrer par pays"
          >
            <option value="all">Tous les pays</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input lg:w-60"
            aria-label="Filtrer par catégorie"
          >
            <option value="all">Toutes les catégories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>
          {hasFilters ? (
            <button type="button" onClick={reset} className="btn-secondary">
              <X size={15} /> Effacer
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            <SlidersHorizontal size={12} /> Catégories
          </span>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(category === c.id ? 'all' : c.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                category === c.id
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-line-2 text-muted hover:border-accent/60 hover:text-accent'
              }`}
            >
              {c.id}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={12} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {filtered.map((product, i) => (
            <div key={product.id} className="animate-fade-up" style={{ animationDelay: `${(i % 12) * 35}ms` }}>
              <ProductCard product={product} onSelect={setSelected} />
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <p className="text-muted">Aucun profil ne correspond à votre recherche.</p>
          {hasFilters ? (
            <button type="button" onClick={reset} className="btn-secondary mt-4">
              Réinitialiser les filtres
            </button>
          ) : null}
        </div>
      )}

      <ProductModal product={selected} onClose={() => setSelected(null)} fallbackContact={contact} />
    </section>
  );
}

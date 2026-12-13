import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LayoutGrid, MessageCircle, Sparkles } from 'lucide-react';
import Hero from '../components/Hero';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { ErrorState, GridSkeleton } from '../components/Loading';
import { apiFetch } from '../lib/api';
import type { Product, Settings } from '../lib/types';

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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

  const popular = products.slice(0, 8);
  const contact = settings.telegram_url || 'https://t.me/Polarish87';

  return (
    <>
      <Hero profileCount={products.length} />

      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16">
        {settings.site_notice ? (
          <div className="mb-10 flex flex-wrap items-center gap-3 rounded-2xl border border-accent/25 bg-accent/5 px-5 py-4">
            <Sparkles size={16} className="text-accent" />
            <p className="flex-1 text-sm text-body">{settings.site_notice}</p>
          </div>
        ) : null}

        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <Sparkles size={22} className="text-accent" /> Profils populaires
            </h2>
            <p className="mt-1 text-sm text-muted">
              Les profils les plus consultés cette semaine sur l’annuaire.
            </p>
          </div>
          <Link to="/catalogue" className="btn-secondary">
            <LayoutGrid size={15} /> Tout afficher
          </Link>
        </div>

        {loading ? (
          <GridSkeleton count={8} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : popular.length ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {popular.map((product, i) => (
              <div key={product.id} className="animate-fade-up" style={{ animationDelay: `${i * 45}ms` }}>
                <ProductCard product={product} onSelect={setSelected} />
              </div>
            ))}
          </div>
        ) : (
          <p className="card p-10 text-center text-muted">
            Aucun profil publié pour le moment. Revenez très vite.
          </p>
        )}
      </section>

      <section className="border-y border-line bg-panel/50">
        <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          {[
            {
              icon: LayoutGrid,
              title: 'Annuaire complet',
              text: 'Parcourez tous les profils par ville, pays ou catégorie, et filtrez instantly selon vos envies.',
            },
            {
              icon: MessageCircle,
              title: 'Contact direct',
              text: 'Aucun intermédiaire : vous discussez directement avec le profil via son canal de contact.',
            },
            {
              icon: Sparkles,
              title: 'Annonces vérifiées',
              text: 'Chaque annonce passe par une validation manuelle avant d’apparaître en bannière.',
            },
          ].map((item) => (
            <div key={item.title} className="card p-6">
              <item.icon size={22} className="text-accent" />
              <h3 className="mt-3 text-lg font-bold">{item.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="card relative overflow-hidden p-8 sm:p-12">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="section-title">Vous souhaitez être visible ?</h2>
              <p className="mt-2 max-w-xl text-sm text-muted">
                Publiez votre annonce en quelques minutes : localisation, catégorie, description et
                média. Elle est publiée dès validation par l’équipe EscortHub.
              </p>
            </div>
            <Link to="/poster" className="btn-primary">
              Poster une annonce <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <ProductModal product={selected} onClose={() => setSelected(null)} fallbackContact={contact} />
    </>
  );
}

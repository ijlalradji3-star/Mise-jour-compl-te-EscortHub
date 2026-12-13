import { CakeSlice, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import type { Product } from '../lib/types';

export default function ProductCard({ product, onSelect }: { product: Product; onSelect: (p: Product) => void }) {
  const isNew = product.created_at
    ? Date.now() - new Date(product.created_at).getTime() < 2 * 24 * 60 * 60 * 1000
    : false;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-panel-soft transition duration-300 hover:-translate-y-1 hover:border-accent/60">
      <div className="relative aspect-[4/5] overflow-hidden bg-panel">
        {product.image ? (
          <img
            src={product.image}
            alt={product.nom}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-3xl font-black text-line-2">
            {product.nom?.slice(0, 1)}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

        {isNew ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-black">
            <Sparkles size={11} /> Nouveau
          </span>
        ) : null}

        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-body backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-success" /> En ligne
        </span>

        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-accent backdrop-blur">
          <MessageCircle size={11} /> Contact direct
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate text-lg font-bold">{product.nom}</h3>
          {product.age ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
              <CakeSlice size={12} /> {product.age} ans
            </span>
          ) : null}
        </div>

        <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-muted">
          <MapPin size={13} className="text-accent" /> {product.lieu}
          {product.pays ? `, ${product.pays}` : ''}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {product.categorie ? <span className="badge border-accent/30 text-accent">{product.categorie}</span> : null}
          {product.disponibilite ? <span className="badge">{product.disponibilite}</span> : null}
        </div>

        <button type="button" className="btn-primary mt-4 w-full" onClick={() => onSelect(product)}>
          <MessageCircle size={15} /> Contacter
        </button>
      </div>
    </article>
  );
}

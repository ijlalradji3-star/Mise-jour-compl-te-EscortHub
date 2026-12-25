import { useEffect } from 'react';
import { CakeSlice, ExternalLink, Languages, MapPin, MessageCircle, Phone, X, Clock } from 'lucide-react';
import type { Product } from '../lib/types';

export default function ProductModal({
  product,
  onClose,
  fallbackContact,
}: {
  product: Product | null;
  onClose: () => void;
  fallbackContact: string;
}) {
  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  const contact = product.contact || fallbackContact;
  const isTelegram = contact.includes('t.me');

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="animate-fade-up relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-line bg-panel sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-muted transition hover:text-body"
          aria-label="Fermer"
        >
          <X size={16} />
        </button>

        <div className="grid sm:grid-cols-[42%_58%]">
          <div className="relative aspect-[4/5] overflow-hidden bg-panel sm:aspect-auto sm:min-h-[420px]">
            {product.image ? (
              <img src={product.image} alt={product.nom} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center text-5xl font-black text-line-2">
                {product.nom?.slice(0, 1)}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>

          <div className="p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              {product.categorie ? <span className="badge border-accent/30 text-accent">{product.categorie}</span> : null}
              {product.disponibilite ? <span className="badge">{product.disponibilite}</span> : null}
            </div>

            <h2 className="mt-3 text-2xl font-black">{product.nom}</h2>

            <ul className="mt-3 space-y-1.5 text-sm text-muted">
              {product.age ? (
                <li className="flex items-center gap-2">
                  <CakeSlice size={14} className="text-accent" /> {product.age} ans
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <MapPin size={14} className="text-accent" /> {product.lieu}
                {product.pays ? `, ${product.pays}` : ''}
              </li>
              {product.langues ? (
                <li className="flex items-center gap-2">
                  <Languages size={14} className="text-accent" /> {product.langues}
                </li>
              ) : null}
              {product.disponibilite ? (
                <li className="flex items-center gap-2">
                  <Clock size={14} className="text-accent" /> {product.disponibilite}
                </li>
              ) : null}
            </ul>

            {product.description ? (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted">
                {product.description}
              </p>
            ) : null}

            <div className="mt-6 flex flex-col gap-2">
              <a
                href={contact}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-primary w-full"
              >
                {isTelegram ? <MessageCircle size={15} /> : <Phone size={15} />}
                {isTelegram ? 'Contacter sur Telegram' : 'Contacter'}
                <ExternalLink size={13} className="opacity-70" />
              </a>
              <p className="text-center text-[11px] text-muted">
                Mise en relation directe et confidentielle. EscortHub n’intervient pas dans l’échange.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

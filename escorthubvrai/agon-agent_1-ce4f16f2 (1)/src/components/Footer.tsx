import { Link } from 'react-router-dom';
import { Flame, Shield, Zap, Globe } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-panel/60">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo compact />
          <p className="mt-3 max-w-sm text-sm text-muted">
            Annuaire premium international. Consultation libre, contact direct et confidentiel, sans
            intermédiaire ni commission sur site.
          </p>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">Navigation</p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="text-muted transition hover:text-accent">
                Accueil
              </Link>
            </li>
            <li>
              <Link to="/catalogue" className="text-muted transition hover:text-accent">
                Catalogue complet
              </Link>
            </li>
            <li>
              <Link to="/poster" className="text-muted transition hover:text-accent">
                Poster une annonce
              </Link>
            </li>
            <li>
              <Link to="/contact" className="text-muted transition hover:text-accent">
                Contact & support
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">Engagements</p>
          <ul className="space-y-2 text-sm text-muted">
            <li className="flex items-center gap-2">
              <Shield size={14} className="text-accent" /> Connexion sécurisée
            </li>
            <li className="flex items-center gap-2">
              <Zap size={14} className="text-accent" /> Annonces validées par l'équipe
            </li>
            <li className="flex items-center gap-2">
              <Globe size={14} className="text-accent" /> 195 pays couverts
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted sm:flex-row sm:px-6">
          <span className="inline-flex items-center gap-2">
            <Flame size={12} className="text-accent" /> Since 2013 — Tous droits réservés
          </span>
          <span>Consultation et contact gratuits sur l’ensemble du site.</span>
        </div>
      </div>
    </footer>
  );
}

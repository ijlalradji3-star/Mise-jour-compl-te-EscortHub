import { Link } from 'react-router-dom';
import { MapPinned } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <span className="mx-auto grid h-24 w-24 place-items-center rounded-3xl bg-accent/10 text-accent">
        <MapPinned size={40} />
      </span>
      <h1 className="mt-6 text-6xl font-black">404</h1>
      <p className="mt-3 text-muted">Cette page n’existe pas ou a été déplacée.</p>
      <Link to="/" className="btn-primary mt-7">
        Retour à l’accueil
      </Link>
    </section>
  );
}

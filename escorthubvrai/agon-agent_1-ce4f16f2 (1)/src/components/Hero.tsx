import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Compass, Globe, Shield, Sparkles } from 'lucide-react';
import { HERO_IMAGES } from '../lib/data';

const HOUR = 60 * 60 * 1000;

function pickInitialIndex(): number {
  try {
    const stored = Number(localStorage.getItem('escorthub-hero-idx'));
    const ts = Number(localStorage.getItem('escorthub-hero-ts'));
    if (!Number.isNaN(stored) && stored >= 0 && stored < HERO_IMAGES.length && Date.now() - ts < HOUR) {
      return stored;
    }
  } catch {
    /* ignore */
  }
  return Math.floor(Math.random() * HERO_IMAGES.length);
}

export default function Hero({ profileCount }: { profileCount: number }) {
  const [index, setIndex] = useState(pickInitialIndex);

  useEffect(() => {
    try {
      localStorage.setItem('escorthub-hero-idx', String(index));
      localStorage.setItem('escorthub-hero-ts', String(Date.now()));
    } catch {
      /* ignore */
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => {
        if (HERO_IMAGES.length < 2) return prev;
        let next = prev;
        let attempts = 0;
        while (next === prev && attempts < 10) {
          next = Math.floor(Math.random() * HERO_IMAGES.length);
          attempts += 1;
        }
        return next;
      });
    }, HOUR);
    return () => window.clearInterval(timer);
  }, [index]);

  const background = useMemo(() => HERO_IMAGES[index] ?? HERO_IMAGES[0], [index]);

  const stats = [
    { icon: Sparkles, value: String(profileCount), label: 'Profils' },
    { icon: Globe, value: '195', label: 'Pays' },
    { icon: Clock, value: '24/7', label: 'Disponible' },
    { icon: Shield, value: '100%', label: 'Confidentiel' },
  ];

  return (
    <section className="relative isolate overflow-hidden border-b border-line">
      <div
        key={background}
        className="absolute inset-0 -z-10 animate-fade-in bg-cover bg-center"
        style={{ backgroundImage: `url("${background}")` }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/80 to-black/30" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-black to-transparent" />

      <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 sm:py-28">
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
            EscortHub • Premium • Depuis 2013
          </p>
          <h1 className="text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Découvre des profils <span className="text-accent">rapides</span>,{' '}
            <span className="text-accent">discrets</span> et vérifiés.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
            Consultation libre de l’annuaire international. Choisis un profil, consulte ses
            informations et contacte-le directement — sans inscription ni commission sur site.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/catalogue" className="btn-primary">
              <Compass size={16} /> Voir le catalogue
            </Link>
            <Link to="/poster" className="btn-secondary">
              Poster une annonce
            </Link>
          </div>

          <dl className="mt-12 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-black/70 px-4 py-4 backdrop-blur">
                <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted">
                  <stat.icon size={13} className="text-accent" /> {stat.label}
                </dt>
                <dd className="mt-1 text-2xl font-black">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

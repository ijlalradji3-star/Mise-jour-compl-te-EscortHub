import { useEffect, useState } from 'react';
import { Clock, Mail, MessageCircle, Shield, Zap } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Settings } from '../lib/types';

export default function Contact() {
  const [settings, setSettings] = useState<Settings>({});

  useEffect(() => {
    apiFetch<Settings>('/api/settings')
      .then((data) => setSettings(data || {}))
      .catch(() => setSettings({}));
  }, []);

  const telegram = settings.telegram_url || 'https://t.me/Polarish87';
  const email = settings.contact_email || 'contact@escorthub.com';

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent/15 text-accent">
          <MessageCircle size={28} />
        </span>
        <h1 className="mt-5 text-3xl font-black sm:text-4xl">Discussion & support</h1>
        <p className="mt-3 text-sm text-muted">
          Une fois votre profil choisi, la discussion se fait directement sur Telegram, dans un
          espace privé. EscortHub ne s’interpose pas et ne prélève aucune commission.
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl gap-5 md:grid-cols-2">
        <div className="card p-7">
          <h2 className="text-lg font-bold">Ouvrir la discussion</h2>
          <p className="mt-2 text-sm text-muted">
            Rejoignez le canal officiel EscortHub pour échanger avec les profils et l’équipe.
          </p>
          <a href={telegram} target="_blank" rel="noreferrer noopener" className="btn-primary mt-5 w-full">
            <MessageCircle size={15} /> Ouvrir Telegram
          </a>
          <a href={`mailto:${email}`} className="btn-secondary mt-3 w-full">
            <Mail size={15} /> {email}
          </a>
        </div>

        <div className="card p-7">
          <h2 className="text-lg font-bold">Ce qui est garanti</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li className="flex items-start gap-2">
              <Shield size={15} className="mt-0.5 shrink-0 text-accent" />
              Échanges confidentiels, aucun historique public de vos discussions.
            </li>
            <li className="flex items-start gap-2">
              <Zap size={15} className="mt-0.5 shrink-0 text-accent" />
              Annonces examinées par l’équipe avant publication.
            </li>
            <li className="flex items-start gap-2">
              <Clock size={15} className="mt-0.5 shrink-0 text-accent" />
              Support disponible 7j/7, réponse rapide en quelques heures.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

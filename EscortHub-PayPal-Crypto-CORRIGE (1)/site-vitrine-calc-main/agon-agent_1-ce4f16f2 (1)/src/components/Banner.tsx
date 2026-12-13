import { useEffect, useState } from 'react';
import { Crown, Image as ImageIcon, Video } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Ad } from '../lib/types';

export default function Banner() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<Ad[]>('/api/ads?scope=active')
      .then((data) => {
        if (active) setAds(data || []);
      })
      .catch(() => {
        if (active) setAds([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading || !ads.length) return null;

  return (
    <section className="border-b border-line bg-[#050505]">
      <div className="mx-auto grid max-w-[1280px] gap-4 px-4 py-4 sm:px-6 lg:grid-cols-2">
        {ads.slice(0, 2).map((ad) => (
          <article
            key={ad.id}
            className="animate-fade-up flex items-center gap-4 rounded-2xl border border-line bg-panel-soft p-3"
          >
            <div className="relative h-[74px] w-[120px] shrink-0 overflow-hidden rounded-xl bg-panel">
              {ad.media_type === 'image' && ad.media_url ? (
                <img src={ad.media_url} alt={ad.title} className="h-full w-full object-cover" loading="lazy" />
              ) : ad.media_type === 'video' && ad.media_url ? (
                <video src={ad.media_url} className="h-full w-full object-cover" muted />
              ) : (
                <div className="grid h-full w-full place-items-center text-accent">
                  <ImageIcon size={20} />
                </div>
              )}
              <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-black">
                <Crown size={9} /> Sponsor
              </span>
              {ad.media_type === 'video' ? (
                <span className="absolute bottom-1.5 right-1.5 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-accent">
                  <Video size={11} />
                </span>
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
                Annonce sponsorisée
              </p>
              <h3 className="truncate text-sm font-bold text-body">{ad.title}</h3>
              <p className="line-clamp-2 text-xs text-muted">{ad.text || 'Annonce sponsorisée'}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

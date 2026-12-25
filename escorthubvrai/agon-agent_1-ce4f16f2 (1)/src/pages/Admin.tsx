import { useCallback, useEffect, useState } from 'react';
import {
  CircleCheck,
  LayoutGrid,
  Megaphone,
  Pencil,
  Save,
  Settings as SettingsIcon,
  Trash2,
  TriangleAlert,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { apiBody, apiFetch, fileToBase64 } from '../lib/api';
import type { Ad, Product, Profile, Settings } from '../lib/types';
import { AVAILABILITIES, CATEGORIES, LANGUAGES } from '../lib/data';
import { useToast } from '../contexts/ToastContext';

type Tab = 'profils' | 'annonces' | 'utilisateurs' | 'parametres';

const TABS: { id: Tab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'profils', label: 'Profils', icon: LayoutGrid },
  { id: 'annonces', label: 'Annonces', icon: Megaphone },
  { id: 'utilisateurs', label: 'Utilisateurs', icon: Users },
  { id: 'parametres', label: 'Paramètres', icon: SettingsIcon },
];

interface ProductDraft {
  id?: string;
  nom: string;
  age: string;
  lieu: string;
  pays: string;
  categorie: string;
  description: string;
  langues: string;
  disponibilite: string;
  contact: string;
  image: string;
  status: string;
}

const EMPTY_DRAFT: ProductDraft = {
  nom: '',
  age: '',
  lieu: '',
  pays: '',
  categorie: CATEGORIES[0].id,
  description: '',
  langues: '',
  disponibilite: AVAILABILITIES[0],
  contact: '',
  image: '',
  status: 'active',
};

export default function Admin() {
  const { push } = useToast();
  const [tab, setTab] = useState<Tab>('profils');
  const [products, setProducts] = useState<Product[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [draftError, setDraftError] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productData, adData, userData, settingsData] = await Promise.all([
        apiFetch<Product[]>('/api/products?scope=all'),
        apiFetch<Ad[]>('/api/ads?scope=all'),
        apiFetch<Profile[]>('/api/users'),
        apiFetch<Settings>('/api/settings'),
      ]);
      setProducts(productData || []);
      setAds(adData || []);
      setUsers(userData || []);
      setSettings(settingsData || {});
    } catch (err) {
      push(err instanceof Error ? err.message : 'Chargement impossible', 'error');
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    load();
  }, [load]);

  const openDraft = (product?: Product) => {
    setDraftError('');
    setPendingFile(null);
    setDraft(
      product
        ? {
            id: product.id,
            nom: product.nom || '',
            age: product.age ? String(product.age) : '',
            lieu: product.lieu || '',
            pays: product.pays || '',
            categorie: product.categorie || CATEGORIES[0].id,
            description: product.description || '',
            langues: product.langues || '',
            disponibilite: product.disponibilite || AVAILABILITIES[0],
            contact: product.contact || '',
            image: product.image || '',
            status: product.status || 'active',
          }
        : { ...EMPTY_DRAFT },
    );
  };

  const handleDraftImage = (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      push('Image trop lourde (2 Mo maximum).', 'error');
      return;
    }
    setPendingFile(file);
  };

  const saveProduct = async () => {
    if (!draft) return;
    setDraftError('');
    if (!draft.nom.trim()) {
      setDraftError('Le nom du profil est obligatoire.');
      return;
    }
    if (!draft.lieu.trim()) {
      setDraftError('La localisation est obligatoire.');
      return;
    }
    setBusy(true);
    try {
      let image = draft.image.trim();
      if (pendingFile) {
        const base64 = await fileToBase64(pendingFile);
        const uploaded = await apiFetch<{ url: string }>('/api/upload', {
          ...apiBody({
            fileName: pendingFile.name,
            fileBase64: base64,
            contentType: pendingFile.type,
            folder: 'profiles',
          }),
        });
        image = uploaded.url;
      }
      const payload = {
        id: draft.id,
        nom: draft.nom.trim(),
        age: draft.age ? Number(draft.age) : null,
        lieu: draft.lieu.trim(),
        pays: draft.pays.trim(),
        categorie: draft.categorie,
        description: draft.description.trim(),
        langues: draft.langues.trim(),
        disponibilite: draft.disponibilite,
        contact: draft.contact.trim(),
        image,
        status: draft.status,
      };
      if (draft.id) {
        await apiFetch('/api/products', { method: 'PUT', body: JSON.stringify(payload) });
        push('Profil mis à jour.', 'success');
      } else {
        await apiFetch('/api/products', { ...apiBody(payload) });
        push('Profil ajouté au catalogue.', 'success');
      }
      setDraft(null);
      await load();
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : 'Enregistrement impossible');
    } finally {
      setBusy(false);
    }
  };

  const removeProduct = async (id: string) => {
    if (!window.confirm('Supprimer ce profil du catalogue ?')) return;
    try {
      await apiFetch('/api/products', { method: 'DELETE', body: JSON.stringify({ id }) });
      push('Profil supprimé.', 'success');
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Suppression impossible', 'error');
    }
  };

  const updateAd = async (id: string, status: string) => {
    try {
      await apiFetch('/api/ads', { method: 'PUT', body: JSON.stringify({ id, status }) });
      push(status === 'active' ? 'Annonce activée.' : 'Annonce refusée.', 'success');
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Mise à jour impossible', 'error');
    }
  };

  const removeAd = async (id: string) => {
    if (!window.confirm('Supprimer cette annonce ?')) return;
    try {
      await apiFetch('/api/ads', { method: 'DELETE', body: JSON.stringify({ id }) });
      push('Annonce supprimée.', 'success');
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Suppression impossible', 'error');
    }
  };

  const updateRole = async (id: string, role: string) => {
    try {
      await apiFetch('/api/users', { method: 'PUT', body: JSON.stringify({ id, role }) });
      push('Rôle mis à jour.', 'success');
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Mise à jour impossible', 'error');
    }
  };

  const saveSettings = async () => {
    setBusy(true);
    try {
      const payload = {
        telegram_url: settings.telegram_url || '',
        contact_email: settings.contact_email || '',
        site_notice: settings.site_notice || '',
      };
      await apiFetch('/api/settings', { method: 'PUT', body: JSON.stringify({ settings: payload }) });
      push('Paramètres enregistrés.', 'success');
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Enregistrement impossible', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="section-title">Administration</h1>
          <p className="mt-1 text-sm text-muted">
            Gestion des profils, modération des annonces, membres et paramètres du site.
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              tab === item.id
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-line-2 text-muted hover:border-accent/60 hover:text-accent'
            }`}
          >
            <item.icon size={15} /> {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-muted">Chargement...</div>
      ) : null}

      {!loading && tab === 'profils' ? (
        <div>
          <div className="mb-4 flex justify-end">
            <button type="button" onClick={() => openDraft()} className="btn-primary">
              <LayoutGrid size={15} /> Ajouter un profil
            </button>
          </div>
          {products.length ? (
            <div className="grid gap-3">
              {products.map((product) => (
                <article key={product.id} className="card flex flex-wrap items-center gap-4 p-4">
                  <img
                    src={product.image || ''}
                    alt={product.nom}
                    className="h-16 w-14 rounded-lg object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                    }}
                  />
                  <div className="min-w-[180px] flex-1">
                    <h3 className="font-bold">{product.nom}</h3>
                    <p className="text-xs text-muted">
                      {product.lieu}
                      {product.pays ? `, ${product.pays}` : ''}
                      {product.categorie ? ` • ${product.categorie}` : ''}
                      {product.age ? ` • ${product.age} ans` : ''}
                    </p>
                  </div>
                  <span
                    className={`badge ${
                      product.status === 'active'
                        ? 'border-success/40 text-success'
                        : 'border-line-2 text-muted'
                    }`}
                  >
                    {product.status === 'active' ? 'En ligne' : 'Masqué'}
                  </span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => openDraft(product)} className="btn-ghost">
                      <Pencil size={13} /> Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => removeProduct(product.id)}
                      className="btn-ghost border-danger/40 text-danger"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="card p-10 text-center text-muted">Aucun profil enregistré.</p>
          )}
        </div>
      ) : null}

      {!loading && tab === 'annonces' ? (
        <div className="grid gap-3">
          {ads.length ? (
            ads.map((ad) => (
              <article key={ad.id} className="card flex flex-wrap items-start gap-4 p-4">
                {ad.media_url ? (
                  <img src={ad.media_url} alt={ad.title} className="h-20 w-28 rounded-lg object-cover" />
                ) : (
                  <div className="grid h-20 w-28 place-items-center rounded-lg bg-panel text-line-2">
                    <Megaphone size={20} />
                  </div>
                )}
                <div className="min-w-[200px] flex-1">
                  <h3 className="font-bold">{ad.title}</h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted">{ad.text}</p>
                  <p className="mt-1 text-[11px] text-muted">
                    {ad.lieu || '—'}
                    {ad.categorie ? ` • ${ad.categorie}` : ''} •{' '}
                    {new Date(ad.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <span
                  className={`badge ${
                    ad.status === 'active'
                      ? 'border-success/40 text-success'
                      : ad.status === 'declined'
                        ? 'border-danger/40 text-danger'
                        : 'border-accent/40 text-accent'
                  }`}
                >
                  {ad.status === 'active' ? 'En ligne' : ad.status === 'declined' ? 'Refusée' : 'En attente'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {ad.status !== 'active' ? (
                    <button
                      type="button"
                      onClick={() => updateAd(ad.id, 'active')}
                      className="btn-ghost border-success/40 text-success"
                    >
                      <CircleCheck size={13} /> Activer
                    </button>
                  ) : null}
                  {ad.status !== 'declined' ? (
                    <button
                      type="button"
                      onClick={() => updateAd(ad.id, 'declined')}
                      className="btn-ghost border-accent/40 text-accent"
                    >
                      <TriangleAlert size={13} /> Refuser
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => removeAd(ad.id)}
                    className="btn-ghost border-danger/40 text-danger"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="card p-10 text-center text-muted">Aucune annonce envoyée.</p>
          )}
        </div>
      ) : null}

      {!loading && tab === 'utilisateurs' ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="border-b border-line text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-bold">Membre</th>
                <th className="px-4 py-3 font-bold">E-mail</th>
                <th className="px-4 py-3 font-bold">Inscription</th>
                <th className="px-4 py-3 font-bold">Rôle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{u.full_name || 'Membre'}</p>
                    <p className="text-xs text-muted">@{u.username}</p>
                  </td>
                  <td className="px-4 py-3 text-muted">{u.email}</td>
                  <td className="px-4 py-3 text-muted">
                    {new Date(u.created_at).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateRole(u.id, e.target.value)}
                      className="input max-w-[140px] py-1.5 text-xs"
                    >
                      <option value="user">Membre</option>
                      <option value="admin">Administrateur</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!users.length ? <p className="p-10 text-center text-muted">Aucun membre inscrit.</p> : null}
        </div>
      ) : null}

      {!loading && tab === 'parametres' ? (
        <div className="card max-w-2xl p-6">
          <label className="block">
            <span className="field-label">Contact Telegram (lien de discussion)</span>
            <input
              value={settings.telegram_url || ''}
              onChange={(e) => setSettings((s) => ({ ...s, telegram_url: e.target.value }))}
              className="input"
              placeholder="https://t.me/..."
            />
          </label>
          <label className="mt-4 block">
            <span className="field-label">E-mail de contact</span>
            <input
              value={settings.contact_email || ''}
              onChange={(e) => setSettings((s) => ({ ...s, contact_email: e.target.value }))}
              className="input"
              placeholder="contact@escorthub.com"
            />
          </label>
          <label className="mt-4 block">
            <span className="field-label">Bandeau d’annonce (page d’accueil)</span>
            <textarea
              value={settings.site_notice || ''}
              onChange={(e) => setSettings((s) => ({ ...s, site_notice: e.target.value }))}
              rows={3}
              className="input"
              placeholder="Message affiché en haut de l’accueil"
            />
          </label>
          <button type="button" onClick={saveSettings} disabled={busy} className="btn-primary mt-5">
            <Save size={15} /> {busy ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      ) : null}

      {draft ? (
        <div
          className="fixed inset-0 z-[110] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setDraft(null)}
        >
          <div
            className="animate-fade-up max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-line bg-panel p-6 sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-black">{draft.id ? 'Modifier le profil' : 'Nouveau profil'}</h2>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted hover:text-body"
              >
                <X size={15} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="field-label">Nom *</span>
                <input
                  value={draft.nom}
                  onChange={(e) => setDraft({ ...draft, nom: e.target.value })}
                  className="input"
                />
              </label>
              <label>
                <span className="field-label">Âge</span>
                <input
                  type="number"
                  min={18}
                  max={99}
                  value={draft.age}
                  onChange={(e) => setDraft({ ...draft, age: e.target.value })}
                  className="input"
                />
              </label>
              <label>
                <span className="field-label">Ville *</span>
                <input
                  value={draft.lieu}
                  onChange={(e) => setDraft({ ...draft, lieu: e.target.value })}
                  className="input"
                />
              </label>
              <label>
                <span className="field-label">Pays</span>
                <input
                  value={draft.pays}
                  onChange={(e) => setDraft({ ...draft, pays: e.target.value })}
                  className="input"
                />
              </label>
              <label>
                <span className="field-label">Catégorie</span>
                <select
                  value={draft.categorie}
                  onChange={(e) => setDraft({ ...draft, categorie: e.target.value })}
                  className="input"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="field-label">Disponibilité</span>
                <select
                  value={draft.disponibilite}
                  onChange={(e) => setDraft({ ...draft, disponibilite: e.target.value })}
                  className="input"
                >
                  {AVAILABILITIES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="field-label">Langues</span>
                <input
                  value={draft.langues}
                  onChange={(e) => setDraft({ ...draft, langues: e.target.value })}
                  placeholder={LANGUAGES.slice(0, 3).join(', ')}
                  className="input"
                />
              </label>
              <label>
                <span className="field-label">Contact (Telegram / WhatsApp)</span>
                <input
                  value={draft.contact}
                  onChange={(e) => setDraft({ ...draft, contact: e.target.value })}
                  className="input"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="field-label">Description</span>
                <textarea
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="input"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="field-label">Image (URL ou fichier)</span>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    value={draft.image}
                    onChange={(e) => {
                      setDraft({ ...draft, image: e.target.value });
                      setPendingFile(null);
                    }}
                    placeholder="https://..."
                    className="input flex-1"
                  />
                  <label className="btn-secondary cursor-pointer">
                    <Upload size={15} /> Fichier
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleDraftImage(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
                {pendingFile ? <p className="mt-2 text-xs text-success">Image prête : {pendingFile.name}</p> : null}
              </label>
              <label>
                <span className="field-label">Visibilité</span>
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                  className="input"
                >
                  <option value="active">En ligne</option>
                  <option value="hidden">Masqué</option>
                </select>
              </label>
            </div>

            {draftError ? (
              <p className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
                {draftError}
              </p>
            ) : null}

            <div className="mt-6 flex justify-end gap-2 border-t border-line pt-5">
              <button type="button" onClick={() => setDraft(null)} className="btn-secondary">
                Annuler
              </button>
              <button type="button" onClick={saveProduct} disabled={busy} className="btn-primary">
                <Save size={15} /> {busy ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

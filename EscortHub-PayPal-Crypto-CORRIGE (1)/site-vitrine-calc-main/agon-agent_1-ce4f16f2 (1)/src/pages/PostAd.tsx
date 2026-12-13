import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  MapPin,
  Send,
  Upload,
  User,
} from 'lucide-react';
import { apiBody, apiFetch, fileToBase64 } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { AVAILABILITIES, CATEGORIES, CITIES, LANGUAGES, REGIONS } from '../lib/data';
import type { Ad } from '../lib/types';

const STEPS = ['Localisation', 'Catégorie', 'Détails', 'Publication'];

export default function PostAd() {
  const { user } = useAuth();
  const { push } = useToast();

  const [step, setStep] = useState(0);
  const [region, setRegion] = useState(REGIONS[0].id);
  const [citySearch, setCitySearch] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [age, setAge] = useState('');
  const [description, setDescription] = useState('');
  const [languages, setLanguages] = useState('');
  const [availability, setAvailability] = useState(AVAILABILITIES[0]);
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<Ad | null>(null);
  const [fieldError, setFieldError] = useState('');

  const cityOptions = useMemo(() => {
    const needle = citySearch.trim().toLowerCase();
    return CITIES.filter(
      (c) =>
        c.region === region &&
        (!needle || c.city.toLowerCase().includes(needle) || c.country.toLowerCase().includes(needle)),
    );
  }, [region, citySearch]);

  const handleFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      push('Image trop lourde (2 Mo maximum).', 'error');
      return;
    }
    setPendingFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const goNext = () => {
    setFieldError('');
    if (step === 0) {
      const chosen = city || customCity.trim();
      if (!chosen) {
        setFieldError('Sélectionnez une ville ou saisissez une localisation.');
        return;
      }
      setCountry(country);
    }
    if (step === 1 && !category) {
      setFieldError('Choisissez une catégorie.');
      return;
    }
    if (step === 2) {
      if (title.trim().length < 5) {
        setFieldError('Le titre doit contenir au moins 5 caractères.');
        return;
      }
      if (description.trim().length < 20) {
        setFieldError('La description doit contenir au moins 20 caractères.');
        return;
      }
      if (!contact.trim()) {
        setFieldError('Indiquez un contact (Telegram, WhatsApp ou téléphone).');
        return;
      }
      if (age && (Number(age) < 18 || Number(age) > 99)) {
        setFieldError('L’âge indiqué doit être compris entre 18 et 99 ans.');
        return;
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goBack = () => {
    setFieldError('');
    setStep((s) => Math.max(s - 1, 0));
  };

  const publish = async () => {
    if (!user) {
      push('Connectez-vous pour publier votre annonce.', 'error');
      return;
    }
    setSubmitting(true);
    setFieldError('');
    try {
      let mediaUrl = imageUrl.trim();
      if (pendingFile) {
        setUploading(true);
        const base64 = await fileToBase64(pendingFile);
        const uploaded = await apiFetch<{ url: string }>('/api/upload', {
          ...apiBody({
            fileName: pendingFile.name,
            fileBase64: base64,
            contentType: pendingFile.type,
            folder: 'annonces',
          }),
        });
        mediaUrl = uploaded.url;
        setUploading(false);
      }

      const ad = await apiFetch<Ad>('/api/ads', {
        ...apiBody({
          title: title.trim(),
          text: description.trim(),
          media_type: mediaUrl ? 'image' : 'text',
          media_url: mediaUrl || null,
          categorie: category,
          lieu: [city || customCity.trim(), country].filter(Boolean).join(', '),
          contact: contact.trim(),
        }),
      });
      setSubmitted(ad);
      push('Annonce envoyée — elle apparaîtra après validation.', 'success');
    } catch (err) {
      push(err instanceof Error ? err.message : 'Publication impossible', 'error');
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="card p-10">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-success/15 text-success">
            <CircleCheck size={30} />
          </span>
          <h1 className="mt-5 text-2xl font-black">Annonce transmise !</h1>
          <p className="mt-2 text-sm text-muted">
            Votre annonce « {submitted.title} » est en ligne de validation. Elle sera visible dans
            la bannière sponsor et dans l’annuaire dès qu’elle sera activée par l’équipe.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/catalogue" className="btn-primary">
              Voir le catalogue
            </Link>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setSubmitted(null);
                setStep(0);
                setTitle('');
                setDescription('');
                setContact('');
                setPendingFile(null);
                setImagePreview('');
                setImageUrl('');
              }}
            >
              Publier une autre annonce
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <h1 className="section-title">Publiez votre annonce</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          Quatre étapes simples : localisation, catégorie, détails puis publication. Votre annonce
          est examinée par l’équipe avant d’apparaître publiquement.
        </p>
      </div>

      <ol className="mx-auto mb-8 flex max-w-3xl items-center justify-center gap-2 sm:gap-4">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition ${
                i === step
                  ? 'text-accent'
                  : i < step
                    ? 'text-body'
                    : 'text-muted/60'
              }`}
            >
              <span
                className={`grid h-7 w-7 place-items-center rounded-full border text-[11px] ${
                  i === step
                    ? 'border-accent bg-accent text-black'
                    : i < step
                      ? 'border-accent/50 bg-accent/10 text-accent'
                      : 'border-line-2 text-muted'
                }`}
              >
                {i < step ? <Check size={13} /> : i + 1}
              </span>
              <span className="hidden sm:inline">{label}</span>
            </button>
            {i < STEPS.length - 1 ? <span className="h-px w-6 bg-line-2 sm:w-10" /> : null}
          </li>
        ))}
      </ol>

      <div className="card mx-auto max-w-3xl p-5 sm:p-7">
        {step === 0 ? (
          <div>
            <h2 className="text-lg font-bold">
              <MapPin size={16} className="mr-2 inline text-accent" /> Choisissez votre localisation
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {REGIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRegion(r.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    region === r.id
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-line-2 text-muted hover:border-accent/60 hover:text-accent'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <input
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="Rechercher une ville ou un pays..."
              className="input mt-4"
            />
            <div className="mt-4 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {cityOptions.map((c) => (
                <button
                  key={`${c.city}-${c.country}`}
                  type="button"
                  onClick={() => {
                    setCity(c.city);
                    setCountry(c.country);
                    setCustomCity('');
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                    city === c.city && country === c.country
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line-2 text-muted hover:border-accent/50 hover:text-body'
                  }`}
                >
                  <span className="block font-semibold">{c.city}</span>
                  <span className="block text-[11px] opacity-70">{c.country}</span>
                </button>
              ))}
              {!cityOptions.length ? (
                <p className="col-span-full py-4 text-center text-sm text-muted">
                  Aucune ville trouvée. Saisissez-la ci-dessous.
                </p>
              ) : null}
            </div>
            <label className="mt-4 block">
              <span className="field-label">Autre ville (optionnel)</span>
              <input
                value={customCity}
                onChange={(e) => {
                  setCustomCity(e.target.value);
                  setCity('');
                }}
                placeholder="Saisissez votre ville"
                className="input"
              />
            </label>
            {(city || customCity) && country ? (
              <p className="mt-3 text-sm text-success">
                Sélection : {city || customCity}, {country}
              </p>
            ) : null}
          </div>
        ) : null}

        {step === 1 ? (
          <div>
            <h2 className="text-lg font-bold">
              <User size={16} className="mr-2 inline text-accent" /> Choisissez une catégorie
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    category === c.id
                      ? 'border-accent bg-accent/10'
                      : 'border-line-2 hover:border-accent/50'
                  }`}
                >
                  <p className={`font-bold ${category === c.id ? 'text-accent' : ''}`}>{c.id}</p>
                  <p className="mt-1 text-xs text-muted">{c.description}</p>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <h2 className="text-lg font-bold sm:col-span-2">
              <Send size={16} className="mr-2 inline text-accent" /> Détails de votre annonce
            </h2>
            <label className="sm:col-span-2">
              <span className="field-label">Titre *</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="Ex: Profil disponible ce soir, contact direct"
                className="input"
              />
            </label>
            <label>
              <span className="field-label">Âge</span>
              <input
                value={age}
                onChange={(e) => setAge(e.target.value)}
                type="number"
                min={18}
                max={99}
                placeholder="25"
                className="input"
              />
            </label>
            <label>
              <span className="field-label">Disponibilité</span>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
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
              <span className="field-label">Langues parlées</span>
              <input
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                placeholder="Français, Anglais"
                className="input"
              />
            </label>
            <label>
              <span className="field-label">Contact (Telegram / WhatsApp / téléphone) *</span>
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="https://t.me/votre_pseudo"
                className="input"
              />
            </label>
            <label className="sm:col-span-2">
              <span className="field-label">Description *</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                placeholder="Décrivez votre activité, vos disponibilités, votre localisation précise..."
                className="input"
              />
            </label>
            <label>
              <span className="field-label">Email (optionnel)</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="vous@exemple.com"
                className="input"
              />
            </label>
            <div className="sm:col-span-2">
              <span className="field-label">Média</span>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="btn-secondary cursor-pointer">
                  <Upload size={15} /> Choisir une image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files?.[0] || null)}
                  />
                </label>
                <label className="flex-1">
                  <span className="sr-only">URL de l’image</span>
                  <input
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setPendingFile(null);
                      setImagePreview('');
                    }}
                    placeholder="https://... (ou upload ci-dessus)"
                    className="input"
                  />
                </label>
              </div>
              {imagePreview ? (
                <div className="mt-3 w-fit overflow-hidden rounded-xl border border-line-2">
                  <img src={imagePreview} alt="Aperçu" className="h-32 w-32 object-cover" />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div>
            <h2 className="text-lg font-bold">
              <Check size={16} className="mr-2 inline text-accent" /> Vérifiez et publiez
            </h2>
            <dl className="mt-4 divide-y divide-line rounded-xl border border-line">
              {[
                ['Localisation', [city || customCity, country].filter(Boolean).join(', ')],
                ['Catégorie', category],
                ['Titre', title],
                ['Âge', age ? `${age} ans` : '—'],
                ['Disponibilité', availability],
                ['Langues', languages || '—'],
                ['Description', description],
                ['Contact', contact],
                ['Média', imageUrl || (pendingFile ? pendingFile.name : 'Aucun')],
              ].map(([label, value]) => (
                <div key={label as string} className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr]">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    {label}
                  </dt>
                  <dd className="break-words text-sm">{value || '—'}</dd>
                </div>
              ))}
            </dl>

            {!user ? (
              <div className="mt-5 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
                <p className="text-body">
                  <strong>Connexion requise.</strong> Créez votre compte pour soumettre votre annonce.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to="/inscription" className="btn-primary">
                    Créer un compte
                  </Link>
                  <Link to="/connexion" className="btn-secondary">
                    J’ai déjà un compte
                  </Link>
                </div>
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted">
                En publiant, votre annonce est immédiatement transmise à l’équipe EscortHub pour
                validation puis mise en ligne.
              </p>
            )}
          </div>
        ) : null}

        {fieldError ? (
          <p className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {fieldError}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0}
            className="btn-secondary disabled:opacity-40"
          >
            <ArrowLeft size={15} /> Retour
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={goNext} className="btn-primary">
              Continuer <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={publish}
              disabled={submitting || uploading}
              className="btn-primary"
            >
              {uploading ? 'Envoi du média...' : submitting ? 'Publication...' : 'Publier mon annonce'}
              {!submitting && !uploading ? <Send size={15} /> : null}
            </button>
          )}
        </div>
      </div>

      <p className="mx-auto mt-6 max-w-3xl text-center text-xs text-muted">
        Publication et consultation gratuites sur EscortHub — aucune commission, aucun frais caché.
      </p>

    </section>
  );
}

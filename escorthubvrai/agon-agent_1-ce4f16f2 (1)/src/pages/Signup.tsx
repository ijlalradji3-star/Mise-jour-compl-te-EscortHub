import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Rocket, UserPlus } from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export default function Signup() {
  const { user, loading } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) return <Navigate to="/" replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setError('Tous les champs sont obligatoires.');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim(), username: username.trim() } },
      });
      if (signUpError) throw signUpError;

      if (!data.session) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          push('Compte créé. Connectez-vous pour continuer.', 'success');
          navigate('/connexion');
          return;
        }
      }
      push('Compte créé — bienvenue sur EscortHub !', 'success');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inscription impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="card animate-fade-up p-7">
        <div className="mb-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-accent to-accent-2 text-black">
            <UserPlus size={22} />
          </span>
          <h1 className="mt-4 text-2xl font-black">Inscription</h1>
          <p className="mt-1 text-sm text-muted">
            Créez votre compte en 30 secondes et publiez vos annonces.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="field-label">Nom complet</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Votre nom"
              className="input"
            />
          </label>
          <label className="block">
            <span className="field-label">Nom d’utilisateur</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="votre_pseudo"
              className="input"
            />
          </label>
          <label className="block">
            <span className="field-label">Adresse e-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              autoComplete="email"
              className="input"
            />
          </label>
          <label className="block">
            <span className="field-label">Mot de passe</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6 caractères minimum"
              autoComplete="new-password"
              className="input"
            />
          </label>

          {error ? (
            <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? 'Création...' : 'Créer mon compte'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-widest text-muted">
          <span className="h-px flex-1 bg-line" />
          ou
          <span className="h-px flex-1 bg-line" />
        </div>

        <button type="button" onClick={() => signInWithGoogle('EscortHub')} className="btn-secondary w-full">
          <Rocket size={15} /> S’inscrire avec Google
        </button>

        <p className="mt-5 text-center text-sm text-muted">
          Déjà inscrit ?{' '}
          <Link to="/connexion" className="font-semibold text-accent hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </section>
  );
}

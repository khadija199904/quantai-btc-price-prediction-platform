import { useState, type FormEvent } from 'react';
import { Lock, LogIn, LogOut, UserCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type AuthMode = 'login' | 'register';

export function AuthSidebar() {
  const { isAuthenticated, username, login, register, logout } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [inputUsername, setInputUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!inputUsername.trim() || !password.trim()) {
      setError("Veuillez renseigner un nom d'utilisateur et un mot de passe.");
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login({ username: inputUsername.trim(), password });
        setPassword('');
      } else {
        const msg = await register({ username: inputUsername.trim(), password });
        setSuccess(msg);
        setMode('login');
        setPassword('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion au serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="w-full lg:w-76 shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/60 p-6 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold text-xl">
          ₿
        </div>
        <div>
          <h2 className="text-base font-semibold text-zinc-100 leading-tight">QuantAI BTC</h2>
          <p className="text-xs text-zinc-400">Espace utilisateur</p>
        </div>
      </div>

      {isAuthenticated ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3">
            <UserCheck className="h-5 w-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wider text-emerald-300/80 font-medium">
                Connecté
              </p>
              <p className="text-sm font-semibold text-zinc-100 truncate">
                {username ?? 'Utilisateur'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-700 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Déconnexion
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 rounded-lg bg-zinc-950 p-1 border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccess(null);
              }}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccess(null);
              }}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Inscription
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="username" className="text-xs font-medium text-zinc-300">
                Nom d&apos;utilisateur
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                value={inputUsername}
                onChange={(e) => setInputUsername(e.target.value)}
                placeholder="ex: trader01"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-xs font-medium text-zinc-300">
                Mot de passe
              </label>
              <input
                id="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {loading
                ? 'Traitement...'
                : mode === 'login'
                  ? 'Se connecter'
                  : 'Créer un compte'}
            </button>
          </form>
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-zinc-800/80 flex items-center gap-2 text-xs text-zinc-500">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        <span>Authentification JWT FastAPI</span>
      </div>
    </aside>
  );
}


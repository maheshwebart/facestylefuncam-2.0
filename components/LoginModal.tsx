import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { GoogleIcon, FacebookIcon } from './icons';

interface LoginModalProps {
  onClose: () => void;
  onSwitchToRegister: () => void;
}

const HIGHLIGHTS = [
  { title: '10 starter credits', detail: 'Preview up to 10 AI looks the moment you join.' },
  { title: 'Secure uploads', detail: 'Selfies auto-delete after the session ends.' },
  { title: '1-click experiments', detail: 'Layer hair, beards, makeup, and accessories.' },
];

const LoginModal: React.FC<LoginModalProps> = ({ onClose, onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isOauthLoading, setIsOauthLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);
  const { login, loading, loginWithGoogle, loginWithFacebook } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
      onClose();
    } catch (err) {
      if (err instanceof Error && (err as any).code) {
        switch ((err as any).code) {
          case 'auth/invalid-credential':
          case 'auth/user-not-found':
          case 'auth/wrong-password':
            setError('Invalid email or password. Please try again.');
            break;
          default:
            setError(err.message);
            break;
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred.');
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsOauthLoading(true);
    try {
      await loginWithGoogle();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue with Google right now. Please try again.');
    } finally {
      setIsOauthLoading(false);
    }
  };

  const handleFacebookSignIn = async () => {
    setError(null);
    setIsFacebookLoading(true);
    try {
      await loginWithFacebook();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue with Facebook right now. Please try again.');
    } finally {
      setIsFacebookLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg md:max-w-4xl rounded-2xl md:rounded-3xl border border-slate-800 bg-slate-900/95 shadow-[0_30px_100px_rgba(15,118,189,0.35)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-5">
          <div className="block md:hidden bg-gradient-to-r from-cyan-500/30 via-blue-600/30 to-violet-700/40 p-4 text-white space-y-2">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-white/70">
              <span>FaceStyle.fun</span>
              <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">&times;</button>
            </div>
            <p className="text-[11px] font-semibold tracking-[0.3em] text-white/80">WELCOME BACK</p>
            <h2 className="text-2xl font-extrabold leading-tight">Sign in</h2>
            <p className="text-xs text-white/80">Sync history and unlock premium presets.</p>
          </div>

          <div className="hidden md:block md:col-span-2 bg-gradient-to-br from-cyan-500/30 via-blue-600/30 to-violet-700/40 p-6 sm:p-8 text-white space-y-6">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-white/70">
              <span>FaceStyle.fun</span>
              <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">&times;</button>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.35em] text-white/70">WELCOME BACK</p>
              <h2 className="mt-2 text-3xl font-extrabold leading-tight">Sign in to keep styling</h2>
              <p className="mt-3 text-sm text-white/80">
                Jump back into your saved looks, sync history, and unlock premium presets.
              </p>
            </div>
            <ul className="space-y-3 text-sm">
              {HIGHLIGHTS.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-slate-900">
                    ★
                  </span>
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-white/70">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-white/60">
              Need help? Email <a className="underline" href="mailto:facestylefun@gmail.com">facestylefun@gmail.com</a>
            </p>
          </div>

          <div className="md:col-span-3 p-5 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cyan-400/70">Login</p>
              <h3 className="text-2xl font-bold text-white mt-1">Access your workspace</h3>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-[0.3em] text-slate-400">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-[0.3em] text-slate-400">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  required
                />
              </div>
              {error && <p className="text-rose-300 text-sm">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500 py-3 text-sm font-semibold text-slate-900 shadow-[0_12px_35px_rgba(14,165,233,0.35)] transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Logging in...' : 'Login'}
              </button>
            </form>
            <div className="flex items-center gap-3 text-xs text-slate-500 uppercase tracking-[0.3em]">
              <span className="flex-1 h-px bg-slate-800" />
              or
              <span className="flex-1 h-px bg-slate-800" />
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isOauthLoading}
                className="flex items-center justify-center gap-3 rounded-xl border border-slate-700 bg-slate-900/40 px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <GoogleIcon className="w-5 h-5" />
                {isOauthLoading ? 'Connecting...' : 'Continue with Google'}
              </button>
              <button
                type="button"
                onClick={handleFacebookSignIn}
                disabled={isFacebookLoading}
                className="flex items-center justify-center gap-3 rounded-xl border border-slate-700 bg-slate-900/40 px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-sky-400 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FacebookIcon className="w-5 h-5" />
                {isFacebookLoading ? 'Connecting...' : 'Continue with Facebook'}
              </button>
            </div>
            <p className="text-sm text-slate-400 text-center">
              Don't have an account?{' '}
              <button onClick={onSwitchToRegister} className="font-semibold text-cyan-400 hover:underline">
                Create one
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;

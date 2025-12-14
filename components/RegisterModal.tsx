import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useAppState } from '../hooks/useAppState';
import { GoogleIcon, FacebookIcon } from './icons';

interface RegisterModalProps {
  onClose: () => void;
  onSwitchToLogin: () => void;
}

const REGISTER_HIGHLIGHTS = [
  { title: 'Preview before you book', detail: 'Layer 40+ curated presets to test cuts, beards, and accessories.' },
  { title: 'Private & secure', detail: 'Uploads auto-expire at the end of your styling session.' },
  { title: 'Share-ready assets', detail: 'Download, compare, and send looks in a tap.' },
];

const RegisterModal: React.FC<RegisterModalProps> = ({ onClose, onSwitchToLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isOauthLoading, setIsOauthLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);

  const { register, loginWithGoogle, loginWithFacebook } = useAuth();
  const { setNotification } = useAppState();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    setError(null);
    setIsRegistering(true);
    try {
      await register(email, password);
      setNotification({ message: 'Registration successful! Please check your email to verify your account.', type: 'success' });
      onClose(); // Close modal immediately on success
    } catch (err) {
      let message = 'An unknown error occurred during registration.';
      if (err instanceof Error) {
        const code = (err as any).code;
        if (code === 'auth/email-already-in-use') {
          message = 'An account with this email already exists. Please login instead.';
        } else if (code === 'unavailable') {
            message = 'Could not connect to the server. Please check your internet connection.';
        } else if (code === 'auth/weak-password') {
            message = 'Password is too weak. Please choose a stronger one.';
        } else {
          message = err.message;
        }
      }
      setError(message);
    } finally {
      setIsRegistering(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsOauthLoading(true);
    try {
      await loginWithGoogle();
      setNotification({ message: 'Google sign-in successful!', type: 'success' });
      onClose();
    } catch (err) {
      let message = 'Unable to continue with Google right now. Please try again.';
      if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
    } finally {
      setIsOauthLoading(false);
    }
  };

  const handleFacebookSignIn = async () => {
    setError(null);
    setIsFacebookLoading(true);
    try {
      await loginWithFacebook();
      setNotification({ message: 'Facebook sign-in successful!', type: 'success' });
      onClose();
    } catch (err) {
      let message = 'Unable to continue with Facebook right now. Please try again.';
      if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
    } finally {
      setIsFacebookLoading(false);
    }
  };


  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-4xl rounded-3xl border border-slate-800 bg-slate-900/95 shadow-[0_35px_120px_rgba(14,118,189,0.35)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-5">
          <div className="md:col-span-2 bg-gradient-to-br from-pink-500/30 via-cyan-500/20 to-indigo-600/40 p-6 sm:p-8 text-white space-y-6">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-white/70">
              <span>FaceStyle.fun</span>
              <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">&times;</button>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.35em] text-white/70">CREATE ACCOUNT</p>
              <h2 className="mt-2 text-3xl font-extrabold leading-tight">Start styling in minutes</h2>
              <p className="mt-3 text-sm text-white/80">
                Get instant credits, save history, and unlock higher quality exports.
              </p>
            </div>
            <ul className="space-y-3 text-sm">
              {REGISTER_HIGHLIGHTS.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-slate-900">
                    ✓
                  </span>
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-white/70">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-white/60">
              Need a team plan or support? Email <a href="mailto:facestylefun@gmail.com" className="underline">facestylefun@gmail.com</a>
            </p>
          </div>
          <div className="md:col-span-3 p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cyan-400/70">Register</p>
              <h3 className="text-2xl font-bold text-white mt-1">Claim your FaceStyle workspace</h3>
              <p className="text-sm text-slate-400 mt-1">No credit card needed. Just an email to secure your spot.</p>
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
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-[0.3em] text-slate-400">Confirm password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  required
                />
              </div>
              {error && <p className="text-rose-300 text-sm">{error}</p>}
              <button
                type="submit"
                disabled={isRegistering}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500 py-3 text-sm font-semibold text-slate-900 shadow-[0_12px_35px_rgba(14,165,233,0.35)] transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRegistering ? 'Creating account...' : 'Create account'}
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
              Already have an account?{' '}
              <button onClick={onSwitchToLogin} className="font-semibold text-cyan-400 hover:underline">
                Login
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterModal;

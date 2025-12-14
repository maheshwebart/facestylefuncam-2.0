import React, { useState } from 'react';
import firebase from 'firebase/compat/app';
import { db } from '../firebase';
import { useAppState } from '../hooks/useAppState';

interface BetaInviteModalProps {
  open: boolean;
  onClose: () => void;
}

const limitedStyles = [
  'Cinematic filters with richer color grading',
  'Next-gen makeup presets tuned for darker & brighter skin tones',
  'Adaptive lighting controls for reels and portraits',
];

const WAITLIST_STORAGE_KEY = 'facestyle_beta_v2_waitlist';

const BetaInviteModal: React.FC<BetaInviteModalProps> = ({ open, onClose }) => {
  const { setNotification } = useAppState();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'success'>('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return null;
  }

  const handleClose = () => {
    setEmail('');
    setStatus('idle');
    setError(null);
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setError('Add a valid email address so we can send your invite.');
      return;
    }
    setIsSubmitting(true);

    try {
      const existingRaw = localStorage.getItem(WAITLIST_STORAGE_KEY);
      const parsed = existingRaw ? JSON.parse(existingRaw) : [];
      const entry = { email: trimmed, joinedAt: Date.now() };
      localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify([entry, ...parsed]));
    } catch (err) {
      console.warn('Unable to store beta invite locally', err);
    }

    try {
      await db.collection('beta_invites').add({
        email: trimmed,
        source: 'v2-beta',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        previewCredits: 5,
        previewWindowHours: 48,
        status: 'pending',
      });
    } catch (err) {
      console.error('Failed to write beta invite to Firestore', err);
      setError('We could not save your email right now. Please try again in a moment.');
      setIsSubmitting(false);
      return;
    }

    setStatus('success');
    setError(null);
    setNotification({ message: 'Beta invite reserved! Watch your inbox for the drop.', type: 'success' });
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 px-3 pb-4 sm:px-4 sm:py-6" onClick={handleClose}>
      <div
        className="relative w-full max-w-lg sm:max-w-2xl rounded-t-3xl sm:rounded-[32px] border border-cyan-500/40 bg-gradient-to-br from-slate-900 via-slate-900/85 to-cyan-950/70 shadow-[0_20px_80px_rgba(15,23,42,0.85)] p-6 sm:p-8 space-y-5 sm:space-y-6 max-h-[85vh] sm:max-h-[90vh] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-2 flex justify-center sm:hidden">
          <span className="h-1 w-14 rounded-full bg-slate-600/70"></span>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white text-2xl font-bold leading-none"
          aria-label="Close beta announcement"
        >
          ×
        </button>
        <p className="text-xs font-semibold uppercase tracking-[0.4em] text-cyan-200">Beta drop</p>
        <h2 className="text-3xl sm:text-4xl font-black text-white">FaceStyle.fun v2 is landing today</h2>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          FaceStyle.fun Version 2 BETA is rolling out now. Enter your email to unlock a private preview link with 48-hour
          access and <span className="font-semibold text-cyan-200">5 complimentary credits</span>. Credits refresh only once per day—if you spend all 5 within a day,
          you’ll wait for the public launch to continue styling.
        </p>
        <div className="bg-slate-900/60 border border-slate-700 rounded-2xl p-4 sm:p-5 space-y-3 text-sm sm:text-base">
          <p className="text-sm font-semibold text-white">What’s inside the 2-day preview?</p>
          <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
            {limitedStyles.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-200">Email address</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-2xl border border-slate-600 bg-slate-800/70 px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            disabled={status === 'success' || isSubmitting}
            required
          />
          {error && <p className="text-sm text-rose-300">{error}</p>}
          {status === 'success' ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              Thank you! Expect the v2 beta email with download details shortly.
            </div>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-500 py-3 text-base font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 hover:drop-shadow-xl disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Saving your spot…' : 'Save my spot'}
            </button>
          )}
        </form>
        <p className="text-[11px] text-slate-500 text-center">
          We’ll store your email securely in Firebase to send the beta invite, 2-day style credits, future updates, and limited offers. Unsubscribe anytime.
        </p>
      </div>
    </div>
  );
};

export default BetaInviteModal;

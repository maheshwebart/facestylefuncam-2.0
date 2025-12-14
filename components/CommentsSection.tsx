import React, { useEffect, useMemo, useState } from 'react';
import { db, storage } from '../firebase';
import { useAuth } from '../hooks/useAuth';

type CommentStatus = 'pending' | 'approved' | 'rejected';

type CommentRecord = {
  id: string;
  userId: string;
  historyItemId?: string;
  text: string;
  status: CommentStatus;
  flags: number;
  createdAt: number;
  updatedAt: number;
  imagePath?: string;
  thumbPath?: string;
  rejectionReason?: string;
  userLabel?: string;
};

type CommentWithUrls = CommentRecord & { imageUrl?: string };

const DEFAULT_THREAD_ID = 'public-feed';
const MAX_TEXT = 800;

const CommentsSection: React.FC = () => {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentWithUrls[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);

  const sortedComments = useMemo(
    () => [...comments].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
    [comments],
  );

  useEffect(() => {
    const ref = db
      .collection('comments')
      .where('status', '==', 'approved')
      .orderBy('createdAt', 'desc')
      .limit(20);

    const toMillis = (value: unknown): number => {
      if (typeof value === 'number') {
        return value;
      }
      if (typeof value === 'object' && value && 'toMillis' in value && typeof (value as any).toMillis === 'function') {
        return (value as any).toMillis();
      }
      return Date.now();
    };

    const unsubscribe = ref.onSnapshot(async (snapshot) => {
      try {
        const base = snapshot.docs.map((doc) => {
          const raw = doc.data() as CommentRecord;
          return {
            ...raw,
            id: doc.id,
            createdAt: toMillis(raw.createdAt),
            updatedAt: toMillis(raw.updatedAt),
          };
        });

        const withUrls = await Promise.all(
          base.map(async (item) => {
            if (!item.imagePath) {
              return item;
            }
            try {
              const url = await storage.ref(item.imagePath).getDownloadURL();
              return { ...item, imageUrl: url };
            } catch (err) {
              console.warn('Could not load comment image', err);
              return item;
            }
          }),
        );
        setComments(withUrls);
        setLoading(false);
      } catch (err) {
        console.error('Comments listener error', err);
        setError('Unable to load comments right now.');
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const openLogin = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('facestyle:open-login', { detail: { source: 'comments' } }));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      openLogin();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please add a short note before posting.');
      return;
    }
    if (trimmed.length > MAX_TEXT) {
      setError('Comment is too long. Keep it under 800 characters.');
      return;
    }

    setPosting(true);
    setError(null);

    const docRef = db.collection('comments').doc();
    const timestamp = Date.now();
    const payload: Partial<CommentRecord> = {
      userId: user.uid,
      historyItemId: DEFAULT_THREAD_ID,
      text: trimmed,
      status: 'pending',
      flags: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      userLabel: user.email ?? 'Anonymous user',
    };

    try {
      await docRef.set(payload);

      setText('');
      setError(null);
    } catch (err) {
      console.error('Failed to post comment', err);
      const message = err instanceof Error ? err.message.toLowerCase() : '';
      if (message.includes('permission')) {
        setError('Permission denied. Please sign in again and retry.');
        openLogin();
      } else {
        setError('Could not post right now. Please try again.');
      }
    } finally {
      setPosting(false);
    }
  };

  return (
    <section className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Community comments</p>
          <h3 className="text-2xl font-bold text-white">Share your transformation tips</h3>
          <p className="text-xs text-slate-400">Posts go live after a quick safety review. Keep it kind and on-topic.</p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={openLogin}
            className="inline-flex items-center justify-center rounded-full border border-cyan-400/60 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/10"
          >
            Sign in to comment
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_TEXT}
          placeholder="What tweak made your look pop? (800 chars max)"
          className="w-full rounded-xl bg-slate-800/80 border border-slate-700 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
        <div className="flex items-center justify-between">
          <p className="text-[11px] text-slate-500">Posting as {user?.email ?? 'guest (sign in to post)'} - text-only comments for now.</p>
          <button
            type="submit"
            disabled={posting || !user}
            className="rounded-full bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2 text-sm font-semibold text-slate-900 disabled:opacity-50"
          >
            {posting ? 'Posting...' : 'Post comment'}
          </button>
        </div>
        {error && <p className="text-sm text-red-300">{error}</p>}
      </form>

      <div className="space-y-3">
        {loading && <p className="text-sm text-slate-400">Loading comments…</p>}
        {!loading && sortedComments.length === 0 && (
          <p className="text-sm text-slate-400">No comments yet. Be the first to share your transformation story.</p>
        )}
        {sortedComments.map((comment) => (
          <div
            key={comment.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2 shadow-inner shadow-slate-950/30"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{new Date(comment.createdAt).toLocaleString()}</span>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-200">
                Approved
              </span>
            </div>
            <p className="text-xs font-semibold text-cyan-200">{comment.userLabel ?? 'Anonymous user'}</p>
            <p className="text-sm text-slate-100 whitespace-pre-line">{comment.text}</p>
            {comment.imageUrl && (
              <div className="overflow-hidden rounded-xl border border-slate-800">
                <img src={comment.imageUrl} alt="Shared transformation" className="w-full h-auto object-cover" />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default CommentsSection;

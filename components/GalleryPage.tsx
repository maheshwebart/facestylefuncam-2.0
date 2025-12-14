import React, { useMemo, useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import { GalleryGender, GalleryItem, galleryCategories, galleryItems } from '../data/gallery';
import { useAppState } from '../hooks/useAppState';

interface GalleryPageProps {
  onNavigate: (path: string) => void;
}

const SparkIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 2.5l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
    <path d="M18.5 14l.7 1.7 1.8.8-1.8.8-.7 1.7-.7-1.7-1.8-.8 1.8-.8z" />
  </svg>
);

const FocusIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="3.5" />
    <path d="M4 12h2M18 12h2M12 4v2M12 18v2" />
    <rect x="3" y="3" width="18" height="18" rx="4" ry="4" />
  </svg>
);

const PaletteIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.6 1.5-1.5s-.7-1.5-1.5-1.5h-1a2 2 0 0 1-2-2V9a3 3 0 0 1 3-3h4" />
    <circle cx="7.5" cy="10.5" r="1" />
    <circle cx="9.5" cy="6.5" r="1" />
    <circle cx="14.5" cy="6.5" r="1" />
    <circle cx="16.5" cy="10.5" r="1" />
  </svg>
);

const GalleryPage: React.FC<GalleryPageProps> = ({ onNavigate }) => {
  const { setPresetPrompt, setPresetReferenceImage, setPresetGender, setNotification } = useAppState();
  const [genderFilter, setGenderFilter] = useState<'all' | GalleryGender>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const categories = useMemo(() => ['All', ...galleryCategories], []);

  const filteredLooks = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return galleryItems.filter((item) => {
      const matchesGender = genderFilter === 'all' || item.gender === genderFilter;
      const matchesCategory =
        categoryFilter === 'All' || item.category.toLowerCase() === categoryFilter.toLowerCase();
      const matchesTerm =
        !term ||
        item.title.toLowerCase().includes(term) ||
        item.prompt.toLowerCase().includes(term) ||
        item.category.toLowerCase().includes(term);
      return matchesGender && matchesCategory && matchesTerm;
    });
  }, [categoryFilter, genderFilter, searchTerm]);

  const heroLooks = useMemo(() => filteredLooks.slice(0, 3), [filteredLooks]);

  const fetchImageAsDataUrl = async (imageUrl: string): Promise<string> => {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error('Unable to load reference image.');
    }
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read reference image.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read reference image.'));
      reader.readAsDataURL(blob);
    });
  };

  const handleLoadLook = async (look: GalleryItem) => {
    if (!look.imageUrl) {
      setNotification({ message: 'Preview missing for this look. Try another.', type: 'error' });
      return;
    }
    if (loadingId) {
      return;
    }
    setLoadingId(look.id);
    try {
      const dataUrl = await fetchImageAsDataUrl(look.imageUrl);
      setPresetReferenceImage(dataUrl);
      setPresetPrompt(look.prompt);
      setPresetGender(look.gender === 'men' ? 'male' : 'female');
      setNotification({ message: 'Loaded reference—upload or select selfie to run', type: 'success' });
      onNavigate('/');
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('facestyle:highlight-upload'));
      }, 200);
    } catch (error) {
      console.error('Gallery look load failed:', error);
      setNotification({ message: 'Could not load that look right now.', type: 'error' });
    } finally {
      setLoadingId(null);
    }
  };

  const renderBadge = (label: string, tone: 'emerald' | 'cyan' | 'amber') => {
    const palette: Record<'emerald' | 'cyan' | 'amber', string> = {
      emerald: 'from-emerald-500/30 to-emerald-400/30 text-emerald-50 border-emerald-300/50',
      cyan: 'from-cyan-500/30 to-sky-400/30 text-cyan-50 border-cyan-300/40',
      amber: 'from-amber-400/30 to-orange-400/30 text-amber-50 border-amber-300/50',
    } as const;
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wide bg-gradient-to-r ${palette[tone]}`}>
        {label}
      </span>
    );
  };

  const filterChipClass = (active: boolean) =>
    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
      active
        ? 'bg-cyan-400 text-slate-900 shadow-lg shadow-cyan-500/40'
        : 'bg-slate-800/70 text-slate-200 hover:bg-slate-700/80 border border-slate-700/70'
    }`;

  const renderCard = (look: GalleryItem) => {
    const isLoading = loadingId === look.id;
    return (
      <article
        key={look.id}
        className="group relative overflow-hidden rounded-3xl border border-slate-800/70 bg-slate-900/70 shadow-xl shadow-slate-950/30 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/60 hover:shadow-cyan-500/20"
      >
        <div className="relative h-64 overflow-hidden">
          {look.imageUrl ? (
            <img
              src={look.imageUrl}
              alt={look.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 text-slate-300">
              Preview coming soon
            </div>
          )}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between px-4 py-3">
            {renderBadge(look.gender === 'men' ? 'Men' : 'Women', look.gender === 'men' ? 'cyan' : 'amber')}
            {renderBadge(look.category, 'emerald')}
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-900/60 to-transparent p-4 space-y-2">
            <h3 className="text-lg font-semibold text-white drop-shadow">{look.title}</h3>
            <p className="text-xs text-cyan-100/90">{look.tier ? look.tier.toUpperCase() : 'FREE'}</p>
          </div>
        </div>
        <div className="space-y-4 p-5">
          <p
            className="text-sm text-slate-300 leading-relaxed"
            style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          >
            {look.prompt}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-300">
              {renderBadge('Dress • Hair • Background', 'cyan')}
              {renderBadge('One-tap prompt', 'amber')}
            </div>
            <button
              type="button"
              onClick={() => handleLoadLook(look)}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? 'Loading...' : 'Load look'}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
      <main className="relative overflow-hidden pb-16">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl"></div>
          <div className="absolute right-10 top-24 h-64 w-64 rounded-full bg-fuchsia-500/10 blur-3xl"></div>
          <div className="absolute -right-32 bottom-10 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl"></div>
        </div>
        <section className="relative container mx-auto px-6 py-10 lg:py-14 space-y-10">
          <div className="relative overflow-hidden rounded-[32px] border border-cyan-500/30 bg-gradient-to-r from-slate-900 via-slate-900/70 to-slate-900 shadow-[0_25px_60px_rgba(8,47,73,0.45)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.12),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(236,72,153,0.1),transparent_30%)]"></div>
            <div className="relative grid gap-8 px-6 py-10 md:grid-cols-[1.1fr_0.9fr] md:px-10 lg:px-14 lg:py-14">
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.35em] text-cyan-200">
                  Gallery • Men & Women
                </div>
              <h1 className="text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                Beam a curated look into the studio with one tap.
              </h1>
              <p className="text-base text-slate-200/90 md:text-lg">
                Browse ultra-detailed outfits and scenes. Tap a card to auto-fill the prompt and reference image so the AI mimics the hairstyle, dress, and background.
              </p>
              <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 px-4 py-3 text-xs text-amber-50 shadow-inner shadow-amber-500/10">
                AI matches the category vibe (formal, athleisure, fantasy, everyday) rather than cloning every garment. Tops and bottoms may adapt to your photo while staying on-theme.
              </div>
              <div className="flex flex-wrap gap-3 text-sm text-slate-200">
                <span className="inline-flex items-center gap-2 rounded-full bg-slate-800/70 px-4 py-2">
                  <SparkIcon className="h-4 w-4 text-cyan-300" />
                  80+ editorial-grade looks
                </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-slate-800/70 px-4 py-2">
                    <PaletteIcon className="h-4 w-4 text-amber-200" />
                    Fashion, hair, and scenery bundled
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-slate-800/70 px-4 py-2">
                    <FocusIcon className="h-4 w-4 text-emerald-200" />
                    Built for instant processing
                  </span>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setGenderFilter('women')}
                    className="rounded-full bg-amber-400/90 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/30 transition hover:bg-amber-300"
                  >
                    See women looks
                  </button>
                  <button
                    type="button"
                    onClick={() => setGenderFilter('men')}
                    className="rounded-full bg-cyan-400/90 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-300"
                  >
                    See men looks
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="rounded-full border border-slate-700/70 px-5 py-3 text-sm font-bold text-white transition hover:border-cyan-400/60 hover:text-cyan-200"
                  >
                    Back to studio
                  </button>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {heroLooks.map((look) => (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => handleLoadLook(look)}
                    className="group relative overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900/70 text-left shadow-lg shadow-cyan-500/10 transition hover:-translate-y-1 hover:border-cyan-400/60"
                  >
                    <div className="relative h-40 overflow-hidden">
                      {look.imageUrl ? (
                        <img
                          src={look.imageUrl}
                          alt={look.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-800 text-slate-300">
                          Preview missing
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/50 to-transparent" />
                      <div className="absolute left-3 top-3 flex items-center gap-2">
                        {renderBadge(look.gender === 'men' ? 'Men' : 'Women', 'cyan')}
                        {renderBadge(look.category, 'emerald')}
                      </div>
                      <div className="absolute bottom-3 left-3 right-3">
                        <p className="text-sm font-semibold text-white drop-shadow">{look.title}</p>
                        <p className="text-[11px] text-cyan-100/90">Tap to load prompt + reference</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-xl shadow-slate-950/40 backdrop-blur">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'women', 'men'] as const).map((gender) => (
                  <button
                    key={gender}
                    type="button"
                    onClick={() => setGenderFilter(gender)}
                    className={filterChipClass(genderFilter === gender)}
                  >
                    {gender === 'all' ? 'All' : gender === 'women' ? 'Women' : 'Men'}
                  </button>
                ))}
              </div>
              <div className="h-8 w-px bg-slate-800 hidden sm:block"></div>
              <div className="flex flex-wrap items-center gap-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setCategoryFilter(category)}
                    className={filterChipClass(categoryFilter === category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-300">
                Click any preview to auto-fill the prompt and reference image. The AI will mirror the clothing, hairstyle, and background from the card.
              </p>
              <div className="relative w-full sm:w-72">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search outfits, moods, vibes..."
                  className="w-full rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredLooks.map(renderCard)}
            {filteredLooks.length === 0 && (
              <div className="col-span-full rounded-3xl border border-dashed border-slate-700/80 bg-slate-900/60 p-8 text-center text-slate-300">
                Nothing matches that filter yet. Clear search or switch the gender tab to explore more looks.
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
    </div>
  );
};

export default GalleryPage;

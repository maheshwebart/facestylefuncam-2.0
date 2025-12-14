import React, { useMemo, useState } from 'react';
import { useAppState } from '../hooks/useAppState';
import { useAuth } from '../hooks/useAuth';
import presetCsv from '../Hair-styles/CSV/Hair-styles_with_filenames.csv?raw';
import { parsePresetCsv, PresetDefinition, PresetGender } from '../utils/presets';

type GenderFilter = 'All' | PresetGender;

const SparklesIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M9 3l1.8 4.2L15 9l-4.2 1.8L9 15l-1.8-4.2L3 9l4.2-1.8L9 3zM19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14z" />
  </svg>
);

const FemaleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M12 12v9m-3-3h6" />
  </svg>
);

const MaleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="9" cy="15" r="4" />
    <path d="M13 5h6v6M19 5l-6 6" />
  </svg>
);

const SearchIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="11" cy="11" r="6" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

const AllIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="8" cy="8" r="3" />
    <circle cx="16" cy="8" r="3" />
    <circle cx="12" cy="16" r="3" />
  </svg>
);

const UploadIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 20v-9" />
    <path d="M8 11l4-4 4 4" />
    <path d="M20 20H4" />
  </svg>
);

const TuneIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 14v7" />
    <path d="M4 3v5" />
    <path d="M12 9v12" />
    <path d="M12 3v2" />
    <path d="M20 17v4" />
    <path d="M20 3v8" />
    <circle cx="4" cy="12" r="2" />
    <circle cx="12" cy="7" r="2" />
    <circle cx="20" cy="15" r="2" />
  </svg>
);

const SparkIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" />
    <path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z" />
    <path d="M6 16l.6 1.4L8 20l-1.4.6L6 22l-.6-1.4L4 19l1.4-.6L6 16z" />
  </svg>
);

const presetImageModules = import.meta.glob('../Hair-styles/**/*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const normalizeAssetKey = (path: string): string => {
  return path.replace(/^\.\.\/+/, '').replace(/^\.\//, '').replace(/\?url$/, '').replace(/\\/g, '/');
};

const presetImageCatalogue: Record<string, string> = Object.fromEntries(
  Object.entries(presetImageModules).map(([path, url]) => [normalizeAssetKey(path), url])
);

type PresetWithImage = PresetDefinition & { imageUrl: string | null };

const MAX_GUEST_PRESETS = 6;
const MAX_GUEST_LOCKED_PREVIEWS = 4;

const PresetGallery: React.FC = () => {
  const { setPresetReferenceImage, setPresetPrompt, setNotification } = useAppState();
  const { user } = useAuth();
  const isPremiumUser = Boolean(user);
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [applyingPresetId, setApplyingPresetId] = useState<string | null>(null);

  const presets = useMemo(() => parsePresetCsv(presetCsv), []);

  const resolvedPresets = useMemo<PresetWithImage[]>(() => {
    return presets.map((preset) => {
      const imageUrl = presetImageCatalogue[preset.imagePath] ?? null;
      if (!imageUrl) {
        console.warn(`Preset image missing for path: ${preset.imagePath}`);
      }
      return { ...preset, imageUrl };
    });
  }, [presets]);

  const filteredPresets = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return resolvedPresets.filter((preset) => {
      const matchesGender = genderFilter === 'All' || preset.gender === genderFilter;
      const matchesQuery = !query || preset.name.toLowerCase().includes(query) || preset.prompt.toLowerCase().includes(query);
      return matchesGender && matchesQuery;
    });
  }, [genderFilter, searchTerm, resolvedPresets]);

  const accessiblePresets = useMemo(() => {
    if (isPremiumUser) {
      return filteredPresets;
    }

    if (genderFilter === 'All') {
      const femalePresets = filteredPresets.filter((preset) => preset.gender === 'Female');
      const malePresets = filteredPresets.filter((preset) => preset.gender === 'Male');
      const selection: PresetWithImage[] = [];
      const usedIds = new Set<string>();
      let femaleIndex = 0;
      let maleIndex = 0;

      while (
        selection.length < MAX_GUEST_PRESETS &&
        (femaleIndex < femalePresets.length || maleIndex < malePresets.length)
      ) {
        if (femaleIndex < femalePresets.length) {
          const preset = femalePresets[femaleIndex++];
          selection.push(preset);
          usedIds.add(preset.id);
        }
        if (selection.length >= MAX_GUEST_PRESETS) {
          break;
        }
        if (maleIndex < malePresets.length) {
          const preset = malePresets[maleIndex++];
          selection.push(preset);
          usedIds.add(preset.id);
        }
      }

      if (selection.length < MAX_GUEST_PRESETS) {
        for (const preset of filteredPresets) {
          if (selection.length >= MAX_GUEST_PRESETS) {
            break;
          }
          if (!usedIds.has(preset.id)) {
            selection.push(preset);
            usedIds.add(preset.id);
          }
        }
      }

      return selection;
    }

    return filteredPresets.slice(0, MAX_GUEST_PRESETS);
  }, [filteredPresets, genderFilter, isPremiumUser]);

  const accessiblePresetIds = useMemo(() => {
    return new Set(accessiblePresets.map((preset) => preset.id));
  }, [accessiblePresets]);

  const lockedPresets = useMemo(() => {
    if (isPremiumUser || genderFilter !== 'All') {
      return [];
    }
    return filteredPresets
      .filter((preset) => !accessiblePresetIds.has(preset.id))
      .slice(0, MAX_GUEST_LOCKED_PREVIEWS);
  }, [accessiblePresetIds, filteredPresets, genderFilter, isPremiumUser]);

  const displayedPresets = useMemo(() => {
    if (isPremiumUser) {
      return filteredPresets;
    }
    return [...accessiblePresets, ...lockedPresets];
  }, [accessiblePresets, filteredPresets, isPremiumUser, lockedPresets]);

  const guestPresetLimitReached = !isPremiumUser && filteredPresets.length > accessiblePresets.length;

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

  const triggerAuthModal = (mode: 'login' | 'register') => {
    if (typeof window === 'undefined') {
      return;
    }
    const eventName = mode === 'login' ? 'facestyle:open-login' : 'facestyle:open-register';
    window.dispatchEvent(new CustomEvent(eventName, { detail: { source: 'preset-gallery' } }));
  };

  const handlePresetClick = async (preset: PresetWithImage) => {
    if (applyingPresetId) {
      return;
    }
    if (!preset.imageUrl) {
      setNotification({ message: 'Preview image missing for this preset.', type: 'error' });
      return;
    }

    const previousActiveId = activePresetId;
    setActivePresetId(preset.id);
    setApplyingPresetId(preset.id);
    try {
      const dataUrl = await fetchImageAsDataUrl(preset.imageUrl);
      setPresetReferenceImage(dataUrl);
      setPresetPrompt(preset.prompt);
      setNotification({ message: `Loaded "${preset.name}" as reference image`, type: 'success' });
    } catch (error) {
      console.error('Preset reference load failed:', error);
      setNotification({ message: 'Could not load that preset right now. Please try another.', type: 'error' });
      setActivePresetId(previousActiveId);
    } finally {
      setApplyingPresetId(null);
    }
  };

  const renderFilterButton = (filter: GenderFilter, label: string, Icon: React.FC<React.SVGProps<SVGSVGElement>>) => {
    const isActive = genderFilter === filter;
    return (
      <button
        key={filter}
        onClick={() => setGenderFilter(filter)}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
          isActive ? 'bg-cyan-500 text-slate-900 shadow shadow-cyan-500/30' : 'bg-slate-700/70 text-slate-200 hover:bg-slate-600/70'
        }`}
        type="button"
        aria-pressed={isActive}
      >
        <Icon className="h-4 w-4" />
        {label}
      </button>
    );
  };

  const renderPresetCard = (preset: PresetWithImage, extraClasses = '', keySuffix = '', locked = false) => {
    const isActive = activePresetId === preset.id;
    const isProcessing = applyingPresetId === preset.id;
    const disableInteractions = Boolean(applyingPresetId) && !locked;

    let cardStateClasses =
      'border-slate-700/40 hover:border-cyan-400/60 hover:shadow-lg hover:shadow-cyan-500/10';
    if (locked) {
      cardStateClasses = 'border-cyan-500/40 bg-slate-900/60 hover:border-cyan-400/70';
    } else if (isActive) {
      cardStateClasses = 'border-cyan-500/70 shadow-lg shadow-cyan-500/20 ring-2 ring-cyan-400/60';
    }

    const handleCardClick = () => {
      if (locked) {
        triggerAuthModal('register');
        setNotification({
          message:
            'Create a free account or subscribe to unlock premium presets plus extra sunglasses and backgrounds.',
          type: 'info',
        });
        return;
      }
      void handlePresetClick(preset);
    };

    return (
      <button
        key={`${preset.id}${keySuffix}`}
        type="button"
        onClick={handleCardClick}
        disabled={disableInteractions}
        aria-disabled={locked}
        aria-label={locked ? `Unlock premium preset ${preset.name}` : `Load preset ${preset.name}`}
        className={`group relative w-full overflow-hidden rounded-xl border text-left transition-all disabled:cursor-not-allowed disabled:opacity-60 sm:rounded-2xl ${cardStateClasses} ${locked ? 'backdrop-blur-sm' : ''} ${extraClasses}`}
      >
        <div className="relative h-44 w-full overflow-hidden sm:aspect-square sm:h-auto">
          {preset.imageUrl ? (
            <img
              src={preset.imageUrl}
              alt={preset.name}
              className={`h-full w-full object-cover transition-transform duration-300 ${
                locked ? 'scale-105 blur-sm brightness-[0.75]' : 'group-hover:scale-105'
              }`}
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-center px-2 bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 text-xs text-slate-300">
              Preview unavailable
            </div>
          )}
          {preset.imageUrl && !locked && (
            <div className="absolute top-3 left-3 rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-cyan-200 shadow-lg">
              Hair Only
            </div>
          )}
          {locked && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/75 px-4 text-center">
              <p className="text-sm font-semibold uppercase tracking-wide text-white">Premium preset</p>
              <span className="rounded-full bg-cyan-500 px-3 py-1 text-xs font-semibold text-slate-900 shadow shadow-cyan-500/40">
                Subscribe to unlock
              </span>
              <p className="text-[11px] text-cyan-200/90">
                Free account unlocks extra sunglasses & backgrounds.
              </p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-transparent px-3 py-2">
            <p className="text-sm font-semibold text-white">{preset.name}</p>
            <span className="text-xs text-slate-300">{preset.gender}</span>
          </div>
          {isActive && !locked && (
            <div className="absolute top-3 right-3 rounded-full bg-cyan-500 px-2 py-1 text-xs font-semibold text-slate-900">
              In use
            </div>
          )}
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-slate-400 leading-relaxed">
            {preset.prompt.length > 140 ? `${preset.prompt.slice(0, 137)}...` : preset.prompt}
          </p>
        </div>
        {isProcessing && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm text-xs font-semibold text-cyan-200">
            Loading...
          </div>
        )}
      </button>
    );
  };

  return (
    <section className="rounded-3xl border border-slate-700/70 bg-slate-900/80 shadow-xl shadow-slate-950/20 overflow-hidden">
      <div className="flex flex-col gap-6 px-6 py-6 sm:px-8 sm:py-8">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="inline-flex rounded-2xl bg-cyan-500/15 p-3 text-cyan-300">
              <SparklesIcon className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-2xl font-semibold text-white">Preset Studio</h2>
              <p className="mt-1 text-sm text-slate-400">
                Explore hairstyles curated from your library. Select one to cue the hairstyle type for the AI-results stay close to the reference but may vary per face.
              </p>
              {!isPremiumUser && (
                <div className="mt-2 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">
                    Sign in to unlock the full preset catalog.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <span>Free account unlocks extra sunglasses &amp; backgrounds.</span>
                    <button
                      type="button"
                      onClick={() => triggerAuthModal('register')}
                      className="rounded-full bg-cyan-500/15 px-3 py-1 font-semibold text-cyan-200 transition hover:bg-cyan-500/25 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                    >
                      Get free access
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerAuthModal('login')}
                      className="font-semibold text-cyan-300 underline underline-offset-2 hover:text-cyan-200 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 rounded"
                    >
                      Login
                    </button>
                  </div>
                </div>
              )}
              <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-300">
                <span className="h-2 w-2 rounded-full bg-cyan-300"></span>Hair only &mdash; your face and makeup stay untouched
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {renderFilterButton('All', 'All', AllIcon)}
            {renderFilterButton('Female', 'Female', FemaleIcon)}
            {renderFilterButton('Male', 'Male', MaleIcon)}
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="rounded-2xl border border-slate-700/60 bg-slate-800/60 p-4">
            <label htmlFor="preset-search" className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Quick Search
            </label>
            <div className="mt-2 relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-slate-500 pointer-events-none">
                <SearchIcon className="h-4 w-4" />
              </span>
              <input
                id="preset-search"
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="e.g. pixie, braid, fade"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2.5 pl-10 pr-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <p className="mt-3 text-xs text-slate-500 leading-relaxed">
              Load reference images without typing. Layer on curated styles or custom tweaks in the editor for tailor-made results.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-4">
            {displayedPresets.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-600 py-10 text-center text-slate-400">
                <SparklesIcon className="h-6 w-6 text-slate-500" />
                <p className="text-sm">No presets match your filters yet.</p>
                <p className="text-xs text-slate-500">Adjust gender or search terms to see more options.</p>
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:hidden">
                  {displayedPresets.map((preset) =>
                    renderPresetCard(preset, '', '-mobile', !accessiblePresetIds.has(preset.id))
                  )}
                </div>
                <div className="hidden sm:grid gap-4 sm:grid-cols-2 xl:grid-cols-3 max-h-[28rem] overflow-y-auto pr-1">
                  {displayedPresets.map((preset) =>
                    renderPresetCard(preset, '', '', !accessiblePresetIds.has(preset.id))
                  )}
                </div>
                {guestPresetLimitReached && (
                  <p className="mt-4 text-xs text-slate-400 text-center sm:text-left">
                    Create a free account to unlock {filteredPresets.length - accessiblePresets.length} more preset
                    references plus bonus sunglasses and backgrounds.
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-700/60 bg-slate-800/50 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-cyan-500/15 p-2 text-cyan-300">
                <SparklesIcon className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold text-white">Presets instantly load a reference look.</p>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Pick a card and its hairstyle becomes the reference image so the AI can match it closely.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-700/60 bg-slate-800/50 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-emerald-500/15 p-2 text-emerald-300">
                <TuneIcon className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold text-white">Layer presets with your own tweaks.</p>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Add additional styles, switch gender filters, or write custom notes for finishing touches.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-700/60 bg-slate-800/50 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-pink-500/15 p-2 text-pink-300">
                <SparkIcon className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold text-white">Save favourites from the history.</p>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Generated looks drop into the creation history so you can re-run or share the style whenever you like.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-dashed border-cyan-500/50 bg-cyan-500/5 p-5 sm:p-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-cyan-300">Reference accuracy</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="rounded-full bg-cyan-500 text-slate-900 p-2">
                <UploadIcon className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-white uppercase tracking-wide">How to use presets</h3>
                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                  <li>1. Filter by gender or search for a specific vibe.</li>
                  <li>2. Tap a card to set its hairstyle as the active reference image.</li>
                  <li>3. Optional: layer curated styles or add custom adjustments in the editor.</li>
                  <li>4. Apply and review the result in the history panel.</li>
                  <li>5. Remember: only the hairstyle updates &mdash; your face stays the same, and the output will be a near match rather than a pixel-perfect clone of the reference.</li>
                </ul>
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/70 px-4 py-3 text-xs text-slate-300 shadow-inner shadow-slate-950/40">
              Tip: combine two presets by loading one as the reference image and adding custom prompts for finishing touches.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PresetGallery;




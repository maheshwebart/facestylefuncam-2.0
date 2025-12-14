import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AppStateProvider } from './context/AppStateContext';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ImageProcessor from './components/ImageProcessor';
import CreationHistory from './components/CreationHistory';
import Notification from './components/Notification';
import Footer from './components/Footer';
import HomepageSections from './components/HomepageSections';
import PresetGallery from './components/PresetGallery';
import QuickActionRail from './components/QuickActionRail';
import CommentsSection from './components/CommentsSection';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import ContactPrompt from './components/ContactPrompt';
import ThankYouPage from './components/ThankYouPage';
import GalleryPage from './components/GalleryPage';
import PackagesPage from './components/PackagesPage';
import PhotoToVideoPage from './components/PhotoToVideoPage';
import BattleModePage from './components/BattleModePage';
import BlogPage from './components/BlogPage';
import FaceCardPage from './components/FaceCardPage';
import { Style, PricingTier } from './types';
import { STYLES_CONFIG } from './styles';
import { isApiKeySet } from './services/geminiService';
import ApiKeyModal from './components/ApiKeyModal';
import LegalPage from './components/LegalPage';
import { LEGAL_PAGES, LegalPageConfig } from './pages/legalContent';
import { useAppState } from './hooks/useAppState';
import { hasAccessToTier, getMaxStyleLayersForTier } from './utils/tierAccess';
import { NAVIGATION_EVENT_NAME } from './utils/navigation';

const TRY_NOW_CATEGORIES: Array<keyof typeof STYLES_CONFIG> = ['hairstyles', 'dresses', 'sunglasses', 'necklaces'];

// Normalize navigation paths and strip any configured base path (helps when hosted under a subfolder).
const BASE_PATH =
  ((import.meta as any).env?.BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

const normalizePath = (path: string): string => {
  const withoutBase =
    BASE_PATH && path.startsWith(BASE_PATH) ? path.slice(BASE_PATH.length) || '/' : path;
  if (withoutBase === '/') {
    return withoutBase;
  }
  const trimmed = withoutBase.replace(/\/+$/, '');
  return trimmed.length === 0 ? '/' : trimmed;
};

const buildStyleLimitMessage = (tier: PricingTier, limit: number): string => {
  const tierName = tier.charAt(0).toUpperCase() + tier.slice(1);
  if (!Number.isFinite(limit)) {
    return '';
  }
  if (tier === 'starter') {
    return `Starter accounts can layer up to ${limit} styles per apply. Upgrade to Pro for unlimited layering.`;
  }
  return `${tierName} accounts can layer up to ${limit} styles per apply.`;
};

interface MainAppProps {
  onNavigate: (path: string) => void;
}

const MainApp: React.FC<MainAppProps> = ({ onNavigate }) => {
  const {
    presetPrompt,
    setPresetPrompt,
    presetReferenceImage,
    setPresetReferenceImage,
    presetGender,
    setPresetGender,
    membershipTier,
    historyReplayItem,
    consumeHistoryReplay,
    setNotification,
    hasUnlimitedStyleLayers,
  } = useAppState();
  const [selectedStyles, setSelectedStyles] = useState<Style[]>([]);
  const [selectedSticker, setSelectedSticker] = useState<Style | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [referenceStyleImage, setReferenceStyleImage] = useState<string | null>(null);
  const [openUploadDialog, setOpenUploadDialog] = useState<(() => void) | null>(null);
  const [applyStylesTrigger, setApplyStylesTrigger] = useState<(() => void) | null>(null);
  const [presetOriginalImage, setPresetOriginalImage] = useState<string | null>(null);
  const [historyAutoRunPending, setHistoryAutoRunPending] = useState(false);
  const [pendingLuckyAutoApply, setPendingLuckyAutoApply] = useState(false);

  const maxLayerCapacity = useMemo(
    () => (hasUnlimitedStyleLayers ? Number.POSITIVE_INFINITY : getMaxStyleLayersForTier(membershipTier)),
    [hasUnlimitedStyleLayers, membershipTier],
  );

  const styleMap = useMemo(() => {
    const map = new Map<string, Style>();
    Object.values(STYLES_CONFIG).forEach((category) => {
      category.styles.forEach((style) => {
        map.set(style.id, style);
      });
    });
    return map;
  }, []);

  const shuffleArray = <T,>(items: T[]): T[] => [...items].sort(() => Math.random() - 0.5);

  const filterEligibleTryNowStyles = useCallback(
    (targetGender: 'female' | 'male') =>
      TRY_NOW_CATEGORIES.map<{ key: string; title: string; styles: Style[] }>((key: string) => {
        const category = STYLES_CONFIG[key];
        const styles =
          category?.styles.filter(
            (style) =>
              (!style.gender || style.gender === targetGender || style.gender === 'unisex') &&
              hasAccessToTier(membershipTier, style.tier),
          ) ?? [];
        return { key, title: category?.title ?? key, styles };
      }).filter((entry) => entry.styles.length > 0),
    [membershipTier],
  );

  const pickLuckyStyles = useCallback(
    (targetGender: 'female' | 'male') => {
      const eligible: { key: string; title: string; styles: Style[] }[] = filterEligibleTryNowStyles(targetGender);
      if (eligible.length === 0) {
        return [];
      }

      const primaryPicks: Style[] = [];
      shuffleArray(eligible).forEach((entry) => {
        if (primaryPicks.length >= 2) {
          return;
        }
        const [first] = shuffleArray(entry.styles);
        if (first) {
          primaryPicks.push(first);
        }
      });

      if (primaryPicks.length < 2) {
        const overflowPool = shuffleArray(eligible.flatMap((entry) => entry.styles));
        for (const style of overflowPool) {
          if (!primaryPicks.some((picked) => picked.id === style.id)) {
            primaryPicks.push(style);
          }
          if (primaryPicks.length >= 2) {
            break;
          }
        }
      }

      const allowedLayerCount = Number.isFinite(maxLayerCapacity) ? Math.min(2, maxLayerCapacity) : 2;
      return primaryPicks.slice(0, allowedLayerCount);
    },
    [filterEligibleTryNowStyles, maxLayerCapacity],
  );

  if (!isApiKeySet) {
    return <ApiKeyModal />;
  }

  const handleGenderChange = useCallback((newGender: 'female' | 'male') => {
    setGender(newGender);
    setSelectedStyles(prev => prev.filter(style => {
      const styleDef = STYLES_CONFIG[style.category]?.styles.find(s => s.id === style.id);
      if (styleDef?.isSticker) {
        return true;
      }
      return !styleDef?.gender || styleDef.gender === newGender || styleDef.gender === 'unisex';
    }));
  }, []);

  const handleStickerSelect = (style: Style) => {
    if (!style.isSticker) {
      return;
    }
    setSelectedSticker(prev => (prev?.id === style.id ? null : style));
  };

  const handleStyleSelect = (style: Style) => {
    if (style.isSticker) {
      handleStickerSelect(style);
      return;
    }
    const maxLayersForTier = maxLayerCapacity;
    let blockedMessage: string | null = null;

    setSelectedStyles(prev => {
      const isAlreadySelected = prev.some(s => s.id === style.id);

      if (isAlreadySelected) {
        return prev.filter(s => s.id !== style.id);
      }

      const otherStyles = prev.filter(s => s.category !== style.category);
      const nextSelection = [...otherStyles, style];

      if (Number.isFinite(maxLayersForTier) && nextSelection.length > maxLayersForTier) {
        blockedMessage = buildStyleLimitMessage(membershipTier, maxLayersForTier);
        return prev;
      }

      return nextSelection;
    });

    if (blockedMessage) {
      setNotification({ message: blockedMessage, type: 'error' });
    }
  };

  const handleReferenceStyleUpload = (dataUrl: string | null) => {
    setReferenceStyleImage(dataUrl);
  };

  const handleRegisterUploadTrigger = useCallback((openFn: () => void) => {
    setOpenUploadDialog(() => openFn);
  }, []);

  const handleRegisterApplyTrigger = useCallback((applyFn: () => void) => {
    setApplyStylesTrigger(() => applyFn);
  }, []);

  const handleSidebarApply = useCallback(() => {
    if (applyStylesTrigger) {
      applyStylesTrigger();
    }
  }, [applyStylesTrigger]);

  const handlePresetOriginalConsumed = useCallback(() => {
    setPresetOriginalImage(null);
    if (historyAutoRunPending && applyStylesTrigger) {
      applyStylesTrigger();
      setHistoryAutoRunPending(false);
    }
  }, [historyAutoRunPending, applyStylesTrigger]);

  const handleTryNow = useCallback(() => {
    if (openUploadDialog) {
      openUploadDialog();
    }
    const workspace = document.getElementById('styling-workspace');
    if (workspace) {
      workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [openUploadDialog]);

  const handleApplySuggestedStyles = useCallback(
    (styles: Style[], targetGender: 'female' | 'male') => {
      if (!styles || styles.length === 0) {
        setNotification({ message: 'No quick styles to load right now. Try switching the gender or shuffling picks.', type: 'error' });
        return;
      }
      const allowed = styles.filter((style) => hasAccessToTier(membershipTier, style.tier));
      if (allowed.length === 0) {
        setNotification({ message: 'These picks need a higher tier. Try another shuffle or switch gender.', type: 'error' });
        return;
      }

      const allowedCount = Number.isFinite(maxLayerCapacity) ? Math.min(allowed.length, maxLayerCapacity) : allowed.length;
      const trimmed = allowed.slice(0, Math.max(1, Math.min(2, allowedCount)));

      setGender(targetGender);
      setSelectedStyles(trimmed);
      setReferenceStyleImage(null);
      setCustomPrompt('');
      setNotification({ message: `Loaded ${trimmed.length} quick style${trimmed.length > 1 ? 's' : ''} for you.`, type: 'success' });
      handleTryNow();
    },
    [handleTryNow, maxLayerCapacity, membershipTier, setNotification],
  );

  const handleLuckyStyles = useCallback(
    ({ hasOriginal }: { hasOriginal: boolean }) => {
      const picks = pickLuckyStyles(gender);
      if (picks.length === 0) {
        setNotification({ message: 'No quick picks available for this subject yet. Try switching the gender.', type: 'error' });
        return;
      }

      setSelectedStyles(picks);
      setReferenceStyleImage(null);
      setCustomPrompt('');
      handleTryNow();

      if (hasOriginal) {
        setPendingLuckyAutoApply(true);
      } else {
        setPendingLuckyAutoApply(false);
        setNotification({ message: 'Upload a selfie to auto-run these lucky picks.', type: 'info' });
      }
    },
    [gender, handleTryNow, pickLuckyStyles, setNotification],
  );

  useEffect(() => {
    if (!presetPrompt) {
      return;
    }
    setCustomPrompt(presetPrompt);
    const workspace = document.getElementById('styling-workspace');
    if (workspace) {
      workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setPresetPrompt(null);
  }, [presetPrompt, setPresetPrompt]);

  useEffect(() => {
    if (!presetReferenceImage) {
      return;
    }
    setReferenceStyleImage(presetReferenceImage);
    const workspace = document.getElementById('styling-workspace');
    if (workspace) {
      workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setPresetReferenceImage(null);
  }, [presetReferenceImage, setPresetReferenceImage]);

  useEffect(() => {
    if (!presetGender) {
      return;
    }
    handleGenderChange(presetGender);
    setPresetGender(null);
  }, [presetGender, handleGenderChange, setPresetGender]);

  useEffect(() => {
    if (!historyReplayItem) {
      return;
    }
    const payload = historyReplayItem;
    consumeHistoryReplay();
    if (!payload.styleIds || payload.styleIds.length === 0) {
      setNotification({ message: 'This history item cannot be replayed yet.', type: 'error' });
      return;
    }
    const resolvedStyles = payload.styleIds
      .map((id) => styleMap.get(id))
      .filter((style): style is Style => Boolean(style));
    if (resolvedStyles.length === 0) {
      setNotification({ message: 'Styles from this look are no longer available.', type: 'error' });
      return;
    }
    const accessibleStyles = resolvedStyles.filter((style) => hasAccessToTier(membershipTier, style.tier));
    if (accessibleStyles.length === 0) {
      setNotification({ message: 'Upgrade to Elite to replay this look.', type: 'error' });
      return;
    }
    if (!payload.originalImage) {
      setNotification({ message: 'Original photo missing. Upload a new selfie to recreate this look.', type: 'error' });
      return;
    }
    const stickerFromReplay = accessibleStyles.find((style) => style.isSticker) ?? null;
    const presetStyles = accessibleStyles.filter((style) => !style.isSticker);
    setSelectedStyles(presetStyles);
    setSelectedSticker(stickerFromReplay);
    setGender(payload.gender ?? 'female');
    setCustomPrompt(payload.customPrompt ?? '');
    setReferenceStyleImage(payload.referenceStyleImage ?? null);
    setPresetOriginalImage(payload.originalImage);
    setHistoryAutoRunPending(true);
    handleTryNow();
  }, [historyReplayItem, consumeHistoryReplay, styleMap, membershipTier, handleTryNow, setNotification]);

  useEffect(() => {
    setSelectedStyles((prev) => prev.filter((style) => hasAccessToTier(membershipTier, style.tier)));
    setSelectedSticker((prev) => (prev && !hasAccessToTier(membershipTier, prev.tier) ? null : prev));
  }, [membershipTier]);

  useEffect(() => {
    const maxLayers = maxLayerCapacity;
    const presetStyles = selectedStyles.filter(style => !style.isSticker);
    if (!Number.isFinite(maxLayers) || presetStyles.length <= maxLayers) {
      return;
    }
    setSelectedStyles(() => presetStyles.slice(0, maxLayers));
    const message = buildStyleLimitMessage(membershipTier, maxLayers);
    if (message) {
      setNotification({ message, type: 'error' });
    }
  }, [membershipTier, selectedStyles, setNotification, maxLayerCapacity]);

  useEffect(() => {
    if (!pendingLuckyAutoApply || !applyStylesTrigger) {
      return;
    }
    applyStylesTrigger();
    setPendingLuckyAutoApply(false);
  }, [applyStylesTrigger, pendingLuckyAutoApply]);

  return (
    <div className="bg-slate-900 text-slate-200 min-h-screen font-sans flex flex-col">
      <Header onNavigate={onNavigate} onTryNow={handleTryNow} />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow">
        <div className="space-y-12">
          <HomepageSections
            onNavigate={onNavigate}
            onTryNow={handleTryNow}
            gender={gender}
            onGenderChange={handleGenderChange}
            onApplySuggestions={handleApplySuggestedStyles}
          />
          <PresetGallery />
          <section className="relative isolate mt-6 sm:mt-10">
            <div className="pointer-events-none absolute inset-0 -z-10">
              <div className="absolute -inset-6 rounded-[42px] bg-gradient-to-br from-cyan-500/40 via-fuchsia-500/10 to-sky-400/30 blur-3xl opacity-60"></div>
            </div>
            <div className="relative rounded-[36px] border border-cyan-500/30 bg-slate-900/70 shadow-2xl shadow-cyan-500/20 px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-14 space-y-10">
              <div className="text-center space-y-3">
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Facestyle Playground</h2>
                <p className="text-sm sm:text-base text-cyan-100/70 max-w-2xl mx-auto">
                  Experiment with hairstyles, sunglasses, and backgrounds, then preview your AI makeover in real time.
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="order-2 lg:order-1 lg:col-span-1">
                  <Sidebar
                    selectedStyles={selectedStyles}
                    selectedSticker={selectedSticker}
                    onStyleSelect={handleStyleSelect}
                    onStickerSelect={handleStickerSelect}
                    customPrompt={customPrompt}
                    onCustomPromptChange={setCustomPrompt}
                    gender={gender}
                    onGenderChange={handleGenderChange}
                    referenceStyleImage={referenceStyleImage}
                    onReferenceStyleUpload={handleReferenceStyleUpload}
                    onApplyStyles={handleSidebarApply}
                  />
                </div>
                <div id="styling-workspace" className="order-1 lg:order-2 lg:col-span-2 space-y-8">
                  <ImageProcessor
                    selectedStyles={selectedStyles}
                    customPrompt={customPrompt}
                    gender={gender}
                    referenceStyleImage={referenceStyleImage}
                    selectedSticker={selectedSticker}
                    onRegisterUploadTrigger={handleRegisterUploadTrigger}
                    onRegisterApplyTrigger={handleRegisterApplyTrigger}
                    onLuckyStyles={handleLuckyStyles}
                    presetOriginalImage={presetOriginalImage}
                    onPresetOriginalConsumed={handlePresetOriginalConsumed}
                  />
                </div>
              </div>
            </div>
          </section>
          <CreationHistory />
          <CommentsSection />
        </div>
      </main>
      <Notification />
      <Footer onNavigate={onNavigate} onTryNow={handleTryNow} />
      <QuickActionRail onUpload={handleTryNow} />
      <PWAInstallPrompt />
    </div>
  );
};

const App: React.FC = () => {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const handlePopstate = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopstate);
    return () => window.removeEventListener('popstate', handlePopstate);
  }, []);

  const navigate = useCallback((target: string, state?: any) => {
    const destination = normalizePath(target);
    if (destination === path && !state) {
      return;
    }
    window.history.pushState(state || {}, '', destination);
    setPath(destination);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [path]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handleExternalNavigate: EventListener = (event: Event) => {
      const customEvent = event as CustomEvent<{ path?: string; state?: any }>;
      const targetPath = customEvent.detail?.path;
      const targetState = customEvent.detail?.state;
      if (targetPath) {
        navigate(targetPath, targetState);
      }
    };
    window.addEventListener(NAVIGATION_EVENT_NAME, handleExternalNavigate);
    return () => window.removeEventListener(NAVIGATION_EVENT_NAME, handleExternalNavigate);
  }, [navigate]);

  const legalPage: LegalPageConfig | undefined = useMemo(() => LEGAL_PAGES[path], [path]);
  const isThankYouPage = path === '/thank-you';
  const isGalleryPage = path === '/gallery';
  const isPackagesPage = path === '/packages';
  const isPhotoToVideoPage = path === '/photo-to-video';
  const isBlogPage = path === '/blog';
  const isFaceCardPage = path === '/face-card';
  const isBattleModePage = path === '/battle-mode';

  return (
    <AuthProvider>
      <AppStateProvider>
        <>
          {legalPage ? (
            <LegalPage page={legalPage} onNavigate={navigate} />
          ) : isThankYouPage ? (
            <ThankYouPage onNavigate={navigate} />
          ) : isBlogPage ? (
            <BlogPage onNavigate={navigate} />
          ) : isFaceCardPage ? (
            <FaceCardPage onNavigate={navigate} />
          ) : isGalleryPage ? (
            <GalleryPage onNavigate={navigate} />
          ) : isPhotoToVideoPage ? (
            <PhotoToVideoPage onNavigate={navigate} />
          ) : isPackagesPage ? (
            <PackagesPage onNavigate={navigate} />
          ) : isBattleModePage ? (
            <BattleModePage onNavigate={navigate} />
          ) : (
            <MainApp onNavigate={navigate} />
          )}
          <ContactPrompt />
        </>
      </AppStateProvider>
    </AuthProvider>
  );
};

export default App;

// Fix: Use Firebase v8 compat imports (by removing v9 ones)
import React, { createContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { auth, db } from '../firebase';
import firebase from 'firebase/compat/app';
import { AppState, HistoryItem, Notification, Coupon, PaymentSettings, SiteSettings, GuestCreditSettings, TierPricing, PricingTier, User, FaceCardSource } from '../types';
import { normalizePricingTier } from '../utils/tierAccess';

export const AppStateContext = createContext<AppState | undefined>(undefined);

const GUEST_REFILL_INTERVAL_MS = 24 * 60 * 60 * 1000; // 1 day
const GUEST_IP_DAILY_CAP = 2;
const GUEST_HISTORY_LIMIT = 40;
const STARTER_DAILY_FREE_CREDITS = 2;

const clampCreditNumber = (value: unknown, fallback: number): number => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.max(0, Math.min(999, Math.floor(numeric)));
};

const clampPriceNumber = (value: unknown, fallback: number): number => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.max(0, Math.min(99999, Math.round(numeric)));
};

const DEFAULT_GUEST_CREDIT_SETTINGS: GuestCreditSettings = {
  initialCredits: 2,
  maxCredits: 2,
  dailyRefill: 2,
};

const normalizeGuestCreditSettings = (raw?: Partial<GuestCreditSettings> | null): GuestCreditSettings => {
  if (!raw) {
    return { ...DEFAULT_GUEST_CREDIT_SETTINGS };
  }
  const initialCredits = clampCreditNumber(raw.initialCredits, DEFAULT_GUEST_CREDIT_SETTINGS.initialCredits);
  const maxCreditsCandidate = clampCreditNumber(raw.maxCredits, DEFAULT_GUEST_CREDIT_SETTINGS.maxCredits);
  const maxCredits = Math.max(initialCredits, maxCreditsCandidate);
  const dailyRefill = clampCreditNumber(raw.dailyRefill, DEFAULT_GUEST_CREDIT_SETTINGS.dailyRefill);

  return {
    initialCredits,
    maxCredits,
    dailyRefill,
  };
};

const DEFAULT_TIER_PRICING: TierPricing = {
  starter: 0,
  pro: 299,
  elite: 699,
};

const normalizeTierPricing = (raw?: Partial<TierPricing> | (Partial<Record<'tier1' | 'tier2' | 'tier3', number>>) | null): TierPricing => {
  const fallback = raw ?? {};
  return {
    starter: clampPriceNumber(
      'starter' in fallback ? (fallback as Partial<TierPricing>).starter : (fallback as Partial<Record<'tier1', number>>).tier1,
      DEFAULT_TIER_PRICING.starter,
    ),
    pro: clampPriceNumber(
      'pro' in fallback ? (fallback as Partial<TierPricing>).pro : (fallback as Partial<Record<'tier2', number>>).tier2,
      DEFAULT_TIER_PRICING.pro,
    ),
    elite: clampPriceNumber(
      'elite' in fallback ? (fallback as Partial<TierPricing>).elite : (fallback as Partial<Record<'tier3', number>>).tier3,
      DEFAULT_TIER_PRICING.elite,
    ),
  };
};

const computeGuestFingerprint = async (): Promise<string> => {
  if (typeof window === 'undefined') {
    return `ssr-${Date.now().toString(36)}`;
  }

  const { navigator, screen, crypto } = window;
  const parts = [
    navigator?.userAgent ?? 'ua',
    navigator?.language ?? 'lang',
    navigator?.platform ?? 'platform',
    String(navigator?.hardwareConcurrency ?? 'hc'),
    screen ? `${screen.width}x${screen.height}x${screen.colorDepth}` : 'screen',
    Intl?.DateTimeFormat?.().resolvedOptions?.().timeZone ?? 'tz',
  ];
  const rawFingerprint = parts.join('|');

  if (crypto?.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(rawFingerprint);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (error) {
      console.warn('Fingerprint hashing failed, falling back to base64.', error);
    }
  }

  try {
    return btoa(rawFingerprint).replace(/[^a-z0-9]/gi, '').substring(0, 32);
  } catch {
    return `fallback-${Date.now().toString(36)}`;
  }
};

const fetchPublicIp = async (): Promise<string | null> => {
  if (typeof fetch === 'undefined') {
    return null;
  }
  try {
    const supportsAbort = typeof AbortController !== 'undefined';
    const controller = supportsAbort ? new AbortController() : undefined;
    const timeout = supportsAbort ? setTimeout(() => controller?.abort(), 4000) : undefined;
    const response = await fetch('https://api.ipify.org?format=json', {
      signal: controller?.signal,
    });
    if (timeout) {
      clearTimeout(timeout);
    }
    if (!response.ok) {
      return null;
    }
    const data = await response.json();
    return typeof data.ip === 'string' ? data.ip : null;
  } catch (error) {
    console.warn('Public IP lookup failed.', error);
    return null;
  }
};

const isSuspiciousEnvironment = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }
  const nav = window.navigator as Navigator & { hardwareConcurrency?: number; webdriver?: boolean };
  const ua = nav.userAgent?.toLowerCase() ?? '';
  if (nav.webdriver) {
    return true;
  }
  if (ua.includes('headless') || ua.includes('phantomjs') || ua.includes('selenium') || ua.includes('puppeteer')) {
    return true;
  }
  if (ua.includes('nodejs') || ua.includes('curl') || ua.includes('python')) {
    return true;
  }
  return false;
};

type GuestMetaSnapshot = {
  lastRefillAt: number | null;
  lastIp: string | null;
  ipCreditSpentToday: number;
  ipUsageResetAt: number | null;
  flaggedUntil?: number | null;
};

type GuestUsageUpdate = {
  credits?: number;
  history?: HistoryItem[];
  lastRefillAt?: number | null;
  lastIp?: string | null;
  ipCreditSpentToday?: number;
  ipUsageResetAt?: number | null;
  flaggedUntil?: number | null;
};

export const AppStateProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const suspiciousEnvironmentBaseline = typeof window !== 'undefined' && isSuspiciousEnvironment();
  const initialFlaggedUntil = suspiciousEnvironmentBaseline ? Date.now() + 7 * GUEST_REFILL_INTERVAL_MS : null;
  const [guestCreditSettings, setGuestCreditSettings] = useState<GuestCreditSettings>(DEFAULT_GUEST_CREDIT_SETTINGS);
  const guestCreditSettingsRef = useRef<GuestCreditSettings>(DEFAULT_GUEST_CREDIT_SETTINGS);
  const [credits, setCredits] = useState(DEFAULT_GUEST_CREDIT_SETTINGS.initialCredits);
  const lastCreditsRef = useRef<number>(DEFAULT_GUEST_CREDIT_SETTINGS.initialCredits);
  const creditUpsellArmedRef = useRef(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [redeemedCoupons, setRedeemedCoupons] = useState<string[]>([]);
  const [notification, setNotification] = useState<Notification | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>({
    paypalEnabled: true,
    razorpayEnabled: true,
    environment: 'test',
    razorpayTestKeyId: '',
    razorpayLiveKeyId: '',
  });
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    siteMode: 'live',
    guestCredits: DEFAULT_GUEST_CREDIT_SETTINGS,
  });
  const [tierPricing, setTierPricing] = useState<TierPricing>(DEFAULT_TIER_PRICING);
  const [membershipTier, setMembershipTier] = useState<PricingTier>('starter');
  const starterRefillRef = useRef<number | null>(null);
  const [hasUnlimitedStyleLayers, setHasUnlimitedStyleLayers] = useState(false);
  const [presetPrompt, setPresetPromptState] = useState<string | null>(null);
  const [presetReferenceImage, setPresetReferenceImageState] = useState<string | null>(null);
  const [presetGender, setPresetGenderState] = useState<'female' | 'male' | null>(null);
  const [faceCardSource, setFaceCardSourceState] = useState<FaceCardSource | null>(null);
  const [historyReplayItem, setHistoryReplayItem] = useState<HistoryItem | null>(null);
  const [guestId, setGuestId] = useState<string | null>(null);
  const [guestMeta, setGuestMeta] = useState<GuestMetaSnapshot>({
    lastRefillAt: null,
    lastIp: null,
    ipCreditSpentToday: 0,
    ipUsageResetAt: null,
    flaggedUntil: initialFlaggedUntil,
  });
  const guestStorageFallback = useRef(false);
  const guestSnapshotUnsubscribe = useRef<(() => void) | null>(null);
  const guestDocRef = useRef<firebase.firestore.DocumentReference | null>(null);
  const guestPendingUpdates = useRef<GuestUsageUpdate[]>([]);
  const guestSyncErrorNotified = useRef(false);
  const guestMetaRef = useRef<GuestMetaSnapshot>({
    lastRefillAt: null,
    lastIp: null,
    ipCreditSpentToday: 0,
    ipUsageResetAt: null,
    flaggedUntil: initialFlaggedUntil,
  });
  const suspiciousEnvironmentRef = useRef<boolean>(suspiciousEnvironmentBaseline);
  const previousUserRef = useRef<User | null>(null);
  const guestReturnSnapshotRef = useRef<{ credits: number; history: HistoryItem[]; meta: GuestMetaSnapshot } | null>(null);

  useEffect(() => {
    guestCreditSettingsRef.current = guestCreditSettings;
  }, [guestCreditSettings]);

  const loadGuestSnapshot = useCallback(() => {
    const defaultMeta: GuestMetaSnapshot = {
      lastRefillAt: null,
      lastIp: null,
      ipCreditSpentToday: 0,
      ipUsageResetAt: null,
      flaggedUntil: initialFlaggedUntil,
    };

    if (typeof window === 'undefined') {
      return {
        credits: guestCreditSettingsRef.current.initialCredits,
        history: [] as HistoryItem[],
        meta: defaultMeta,
      };
    }

    let creditsValue = guestCreditSettingsRef.current.initialCredits;
    let historyValue: HistoryItem[] = [];
    let metaValue: GuestMetaSnapshot = defaultMeta;

    const creditsRaw = window.localStorage.getItem('guest_credits');
    if (creditsRaw) {
      try {
        const parsed = JSON.parse(creditsRaw);
        if (typeof parsed === 'number' && Number.isFinite(parsed)) {
          creditsValue = Math.min(guestCreditSettingsRef.current.maxCredits, Math.max(0, parsed));
        }
      } catch (error) {
        console.warn('Failed to parse guest_credits from localStorage.', error);
      }
    }

    const historyRaw = window.localStorage.getItem('guest_history');
    if (historyRaw) {
      try {
        const parsed = JSON.parse(historyRaw);
        if (Array.isArray(parsed)) {
          historyValue = parsed.filter((item): item is HistoryItem => {
            return typeof item === 'object' && item !== null && typeof item.id === 'string';
          });
        }
      } catch (error) {
        console.warn('Failed to parse guest_history from localStorage.', error);
      }
    }

    const metaRaw = window.localStorage.getItem('guest_meta');
    if (metaRaw) {
      try {
        const parsed = JSON.parse(metaRaw) ?? {};
        metaValue = {
          lastRefillAt: Number.isFinite(parsed.lastRefillAt) ? parsed.lastRefillAt : null,
          lastIp: typeof parsed.lastIp === 'string' ? parsed.lastIp : null,
          ipCreditSpentToday: Number.isFinite(parsed.ipCreditSpentToday) ? parsed.ipCreditSpentToday : 0,
          ipUsageResetAt: Number.isFinite(parsed.ipUsageResetAt) ? parsed.ipUsageResetAt : null,
          flaggedUntil: Number.isFinite(parsed.flaggedUntil) ? parsed.flaggedUntil : initialFlaggedUntil,
        };
      } catch (error) {
        console.warn('Failed to parse guest_meta from localStorage.', error);
        metaValue = defaultMeta;
      }
    }

    const now = Date.now();
    if (metaValue.ipUsageResetAt && now >= metaValue.ipUsageResetAt) {
      metaValue = {
        ...metaValue,
        ipCreditSpentToday: 0,
        ipUsageResetAt: now + GUEST_REFILL_INTERVAL_MS,
      };
    }

    if (metaValue.flaggedUntil && metaValue.flaggedUntil <= now) {
      metaValue = {
        ...metaValue,
        flaggedUntil: null,
      };
    }

    return {
      credits: Math.min(guestCreditSettingsRef.current.maxCredits, Math.max(0, creditsValue)),
      history: historyValue.slice(0, GUEST_HISTORY_LIMIT),
      meta: metaValue,
    };
  }, []);

  const persistGuestCreditsLocal = useCallback((value: number) => {
    if (typeof window === 'undefined') {
      return;
    }
    const sanitized = Math.min(guestCreditSettingsRef.current.maxCredits, Math.max(0, Math.round(value)));
    try {
      window.localStorage.setItem('guest_credits', JSON.stringify(sanitized));
    } catch (error) {
      console.warn('LocalStorage error (guest_credits):', error);
    }
  }, []);

  const persistGuestHistoryLocal = useCallback((items: HistoryItem[]) => {
    if (typeof window === 'undefined') {
      return items;
    }
    const trimmed = items.slice(0, GUEST_HISTORY_LIMIT);
    try {
      window.localStorage.setItem('guest_history', JSON.stringify(trimmed));
    } catch (error) {
      console.warn('LocalStorage error (guest_history):', error);
    }
    return trimmed;
  }, []);

  const persistGuestMetaLocal = useCallback((meta: GuestMetaSnapshot) => {
    if (typeof window === 'undefined') {
      return meta;
    }
    try {
      window.localStorage.setItem('guest_meta', JSON.stringify(meta));
    } catch (error) {
      console.warn('LocalStorage error (guest_meta):', error);
    }
    return meta;
  }, []);

  useEffect(() => {
    if (user) {
      return;
    }
    setCredits(prevCredits => {
      const clampedCredits = Math.min(guestCreditSettings.maxCredits, Math.max(0, prevCredits));
      if (clampedCredits !== prevCredits) {
        persistGuestCreditsLocal(clampedCredits);
      }
      lastCreditsRef.current = clampedCredits;
      return clampedCredits;
    });
  }, [guestCreditSettings, user, persistGuestCreditsLocal]);

  const updateGuestMeta = useCallback(
    (updater: (current: GuestMetaSnapshot) => GuestMetaSnapshot) => {
      setGuestMeta((prev) => {
        const base = prev ?? guestMetaRef.current;
        const next = updater(base);
        guestMetaRef.current = next;
        persistGuestMetaLocal(next);
        return next;
      });
    },
    [persistGuestMetaLocal]
  );

  const applyGuestUpdateLocally = useCallback((update: GuestUsageUpdate) => {
    if (update.credits !== undefined) {
      persistGuestCreditsLocal(update.credits);
    }
    if (update.history !== undefined) {
      persistGuestHistoryLocal(update.history);
    }
    if (
      update.lastRefillAt !== undefined ||
      update.lastIp !== undefined ||
      update.ipCreditSpentToday !== undefined ||
      update.ipUsageResetAt !== undefined ||
      update.flaggedUntil !== undefined
    ) {
      const current = guestMetaRef.current;
      const nextMeta: GuestMetaSnapshot = {
        lastRefillAt: update.lastRefillAt !== undefined ? update.lastRefillAt : current.lastRefillAt,
        lastIp: update.lastIp !== undefined ? update.lastIp : current.lastIp,
        ipCreditSpentToday:
          update.ipCreditSpentToday !== undefined
            ? Math.max(0, Math.round(update.ipCreditSpentToday))
            : current.ipCreditSpentToday,
        ipUsageResetAt: update.ipUsageResetAt !== undefined ? update.ipUsageResetAt : current.ipUsageResetAt,
        flaggedUntil: update.flaggedUntil !== undefined ? update.flaggedUntil : current.flaggedUntil,
      };
      updateGuestMeta(() => nextMeta);
    }
  }, [persistGuestCreditsLocal, persistGuestHistoryLocal, updateGuestMeta]);

  useEffect(() => {
    if (!previousUserRef.current && user) {
      guestReturnSnapshotRef.current = loadGuestSnapshot();
    }
    if (previousUserRef.current && !user && guestReturnSnapshotRef.current) {
      persistGuestCreditsLocal(guestReturnSnapshotRef.current.credits);
      persistGuestHistoryLocal(guestReturnSnapshotRef.current.history);
      persistGuestMetaLocal(guestReturnSnapshotRef.current.meta);
    }
    previousUserRef.current = user;
  }, [user, loadGuestSnapshot, persistGuestCreditsLocal, persistGuestHistoryLocal, persistGuestMetaLocal]);

  const activateGuestLocalFallback = useCallback((reason?: unknown) => {
    if (guestStorageFallback.current) {
      return;
    }

    guestStorageFallback.current = true;
    console.warn('Falling back to local-only guest storage.', reason);

    guestSnapshotUnsubscribe.current?.();
    guestSnapshotUnsubscribe.current = null;
    guestDocRef.current = null;

    if (guestPendingUpdates.current.length) {
      guestPendingUpdates.current.forEach(applyGuestUpdateLocally);
      guestPendingUpdates.current = [];
    }

    const localSnapshot = loadGuestSnapshot();
    setCredits(localSnapshot.credits);
    setHistory(localSnapshot.history);
    guestMetaRef.current = localSnapshot.meta;
    setGuestMeta(localSnapshot.meta);
  }, [applyGuestUpdateLocally, loadGuestSnapshot]);
  
  const setNotificationWithTimeout = useCallback((notif: Notification | null) => {
    setNotification(notif);
    if (notif) {
        setTimeout(() => setNotification(null), 3000);
    }
  }, []);

  const openCreditUpsell = useCallback((origin: 'default' | 'depleted' | 'guest') => {
    if (typeof window === 'undefined') {
      return;
    }
    window.dispatchEvent(new CustomEvent('facestyle:open-credit-modal', { detail: { origin } }));
  }, []);

  const setPresetPrompt = useCallback((prompt: string | null) => {
    setPresetPromptState(prompt);
  }, []);

  const setPresetReferenceImage = useCallback((dataUrl: string | null) => {
    setPresetReferenceImageState(dataUrl);
  }, []);

  const setPresetGender = useCallback((gender: 'female' | 'male' | null) => {
    setPresetGenderState(gender);
  }, []);

  const setFaceCardSource = useCallback((payload: FaceCardSource | null) => {
    setFaceCardSourceState(payload);
  }, []);

  const requestHistoryReplay = useCallback((item: HistoryItem) => {
    setHistoryReplayItem(item);
  }, []);

  const consumeHistoryReplay = useCallback(() => {
    setHistoryReplayItem(null);
  }, []);

  useEffect(() => {
    if (!user) {
      const snapshot = loadGuestSnapshot();
      setCredits(snapshot.credits);
      setHistory(snapshot.history);
      guestMetaRef.current = snapshot.meta;
      setGuestMeta(snapshot.meta);
    }
  }, [user, loadGuestSnapshot]);

  useEffect(() => {
    if (!creditUpsellArmedRef.current) {
      lastCreditsRef.current = credits;
      return;
    }
    if (credits === 0 && lastCreditsRef.current > credits) {
      openCreditUpsell('depleted');
      creditUpsellArmedRef.current = false;
    }
    lastCreditsRef.current = credits;
  }, [credits, openCreditUpsell]);

  const flushGuestUpdates = useCallback(async () => {
    if (guestStorageFallback.current) {
      if (guestPendingUpdates.current.length) {
        guestPendingUpdates.current.forEach(applyGuestUpdateLocally);
        guestPendingUpdates.current = [];
      }
      return;
    }

    if (!guestDocRef.current || guestPendingUpdates.current.length === 0) {
      return;
    }

    const pendingUpdates = [...guestPendingUpdates.current];
    guestPendingUpdates.current = [];

    for (const update of pendingUpdates) {
      try {
        const sanitizedUpdate = Object.fromEntries(
          Object.entries(update).filter(([, value]) => value !== undefined)
        ) as GuestUsageUpdate;
        await guestDocRef.current.set(
          { ...sanitizedUpdate, updatedAt: Date.now() },
          { merge: true }
        );
        guestSyncErrorNotified.current = false;
        applyGuestUpdateLocally(sanitizedUpdate);
      } catch (error) {
        console.error('Firestore error (guest usage flush):', error);
        guestPendingUpdates.current.unshift(update);
        activateGuestLocalFallback(error);
        break;
      }
    }
  }, [applyGuestUpdateLocally, activateGuestLocalFallback]);

  const queueGuestUpdate = useCallback(async (update: GuestUsageUpdate) => {
    const hasUsefulField = update && Object.entries(update).some(([key, value]) => {
      if (value === undefined || value === null) {
        return false;
      }
      return [
        'credits',
        'history',
        'lastRefillAt',
        'lastIp',
        'ipCreditSpentToday',
        'ipUsageResetAt',
        'flaggedUntil',
      ].includes(key);
    });

    if (!update || !hasUsefulField) {
      return;
    }

    if (guestStorageFallback.current) {
      applyGuestUpdateLocally(update);
      return;
    }

    if (!guestDocRef.current) {
      guestPendingUpdates.current.push(update);
      return;
    }

    try {
      const sanitizedUpdate = Object.fromEntries(
        Object.entries(update).filter(([, value]) => value !== undefined)
      ) as GuestUsageUpdate;

      await guestDocRef.current.set(
        { ...sanitizedUpdate, updatedAt: Date.now() },
        { merge: true }
      );
      guestSyncErrorNotified.current = false;
      applyGuestUpdateLocally(sanitizedUpdate);
      await flushGuestUpdates();
    } catch (error) {
      console.error('Firestore error (guest usage update):', error);
      guestPendingUpdates.current.push(update);
      activateGuestLocalFallback(error);
    }
  }, [applyGuestUpdateLocally, flushGuestUpdates, activateGuestLocalFallback]);

  const updateFirestore = useCallback(async (data: object) => {
    if (user) {
      // Fix: Use Firebase v8 compat syntax for doc() and setDoc()
      const userDocRef = db.collection('users').doc(user.uid);
      await userDocRef.set(data, { merge: true });
    }
  }, [user]);

  const maybeRefillGuestCredits = useCallback(() => {
    if (user) {
      return;
    }

    const now = Date.now();
    const meta = guestMetaRef.current;

    if (meta.flaggedUntil && meta.flaggedUntil > now) {
      return;
    }

    let ipUsageResetAt = meta.ipUsageResetAt;
    let ipCreditSpentToday = meta.ipCreditSpentToday;
    const updatePayload: GuestUsageUpdate = {};

    if (!ipUsageResetAt || now >= ipUsageResetAt) {
      ipUsageResetAt = now + GUEST_REFILL_INTERVAL_MS;
      ipCreditSpentToday = 0;
      updatePayload.ipUsageResetAt = ipUsageResetAt;
      updatePayload.ipCreditSpentToday = ipCreditSpentToday;
    }

    let lastRefillAt = meta.lastRefillAt;
    if (!lastRefillAt) {
      lastRefillAt = now;
      updatePayload.lastRefillAt = lastRefillAt;
    }

    let newCreditsValue: number | null = null;
    const { maxCredits, dailyRefill } = guestCreditSettingsRef.current;
    if (lastRefillAt && credits < maxCredits) {
      const elapsed = now - lastRefillAt;
      const cycles = Math.floor(elapsed / GUEST_REFILL_INTERVAL_MS);
      if (cycles > 0) {
        const refillAmount = Math.min(maxCredits - credits, cycles * dailyRefill);
        if (refillAmount > 0) {
          newCreditsValue = Math.min(maxCredits, credits + refillAmount);
          setCredits(newCreditsValue);
          const newLastRefillAt = lastRefillAt + cycles * GUEST_REFILL_INTERVAL_MS;
          updatePayload.lastRefillAt = newLastRefillAt;
        }
      }
    }

    if (
      updatePayload.lastRefillAt !== undefined ||
      updatePayload.ipCreditSpentToday !== undefined ||
      updatePayload.ipUsageResetAt !== undefined ||
      newCreditsValue !== null
    ) {
      const resolvedFlagged =
        meta.flaggedUntil && meta.flaggedUntil <= now ? null : meta.flaggedUntil ?? null;

      updateGuestMeta((current) => ({
        ...current,
        lastRefillAt: updatePayload.lastRefillAt ?? current.lastRefillAt ?? now,
        ipCreditSpentToday: updatePayload.ipCreditSpentToday ?? current.ipCreditSpentToday,
        ipUsageResetAt: updatePayload.ipUsageResetAt ?? current.ipUsageResetAt ?? now + GUEST_REFILL_INTERVAL_MS,
        flaggedUntil:
          updatePayload.ipUsageResetAt && updatePayload.ipUsageResetAt <= now ? null : resolvedFlagged,
      }));

      const payload: GuestUsageUpdate = {
        lastRefillAt: updatePayload.lastRefillAt ?? meta.lastRefillAt ?? now,
        ipCreditSpentToday: updatePayload.ipCreditSpentToday ?? ipCreditSpentToday,
        ipUsageResetAt: updatePayload.ipUsageResetAt ?? ipUsageResetAt ?? now + GUEST_REFILL_INTERVAL_MS,
        flaggedUntil:
          updatePayload.ipUsageResetAt && updatePayload.ipUsageResetAt <= now ? null : resolvedFlagged,
      };

      if (newCreditsValue !== null) {
        payload.credits = newCreditsValue;
      }

      void queueGuestUpdate(payload);
    }
  }, [credits, queueGuestUpdate, updateGuestMeta, user]);

  const maybeRefillStarterCredits = useCallback(() => {
    if (!user || membershipTier !== 'starter') {
      return;
    }
    const now = Date.now();
    const lastRefill = starterRefillRef.current;
    if (!lastRefill || now >= lastRefill + GUEST_REFILL_INTERVAL_MS) {
      const refreshedCredits = Math.max(credits, STARTER_DAILY_FREE_CREDITS);
      if (refreshedCredits !== credits) {
        setCredits(refreshedCredits);
        void updateFirestore({ credits: refreshedCredits });
      }
      starterRefillRef.current = now;
      void updateFirestore({ freeCreditsLastRefill: now });
    }
  }, [user, membershipTier, credits, updateFirestore]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    maybeRefillGuestCredits();
    const interval = window.setInterval(maybeRefillGuestCredits, 5 * 60 * 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [maybeRefillGuestCredits]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    if (!user || membershipTier !== 'starter') {
      return;
    }
    maybeRefillStarterCredits();
    const interval = window.setInterval(maybeRefillStarterCredits, 5 * 60 * 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [maybeRefillStarterCredits, user, membershipTier]);

  useEffect(() => {
    if (user || typeof window === 'undefined') {
      return;
    }

    let canceled = false;

    const loadIp = async () => {
      const ip = await fetchPublicIp();
      if (canceled || !ip) {
        return;
      }
      if (guestMetaRef.current.lastIp === ip) {
        return;
      }
      updateGuestMeta((current) => ({ ...current, lastIp: ip }));
      void queueGuestUpdate({ lastIp: ip });
    };

    void loadIp();
    const interval = window.setInterval(loadIp, 10 * 60 * 1000);

    return () => {
      canceled = true;
      window.clearInterval(interval);
    };
  }, [user, queueGuestUpdate, updateGuestMeta]);

  useEffect(() => {
    if (user || !suspiciousEnvironmentRef.current) {
      return;
    }
    if (guestMetaRef.current.flaggedUntil) {
      return;
    }
    const flaggedUntil = Date.now() + 7 * GUEST_REFILL_INTERVAL_MS;
    updateGuestMeta((current) => ({ ...current, flaggedUntil }));
    void queueGuestUpdate({ flaggedUntil });
  }, [user, queueGuestUpdate, updateGuestMeta]);

  useEffect(() => {
    if (user) {
      setGuestId(null);
      guestStorageFallback.current = false;
      guestSnapshotUnsubscribe.current?.();
      guestSnapshotUnsubscribe.current = null;
      guestDocRef.current = null;
      guestPendingUpdates.current = [];
      return;
    }

    let canceled = false;

    const bootstrapGuest = async () => {
      const fingerprint = await computeGuestFingerprint();
      const ip = await fetchPublicIp();
      const rawId = ip ?? fingerprint;
      const normalized =
        rawId && rawId.length > 0
          ? rawId.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 96)
          : `guest-${Date.now().toString(36)}`;
      if (!canceled) {
        setGuestId(normalized);
      }
    };

    void bootstrapGuest();

    return () => {
      canceled = true;
    };
  }, [user]);

  useEffect(() => {
    if (user || !guestId || guestStorageFallback.current) {
      return;
    }

    let canceled = false;
    guestSyncErrorNotified.current = false;

    const docRef = db.collection('guestUsage').doc(guestId);
    guestDocRef.current = docRef;

    const unsubscribe = docRef.onSnapshot(
      (snapshot) => {
        if (!snapshot.exists) {
          return;
        }
        const data = snapshot.data() || {};
        const guestDefaults = guestCreditSettingsRef.current;
        const remoteCreditsRaw = typeof data.credits === 'number' ? data.credits : guestDefaults.initialCredits;
        const remoteCredits = Math.min(guestDefaults.maxCredits, Math.max(0, remoteCreditsRaw));
        const remoteHistory = Array.isArray(data.history) ? (data.history as HistoryItem[]) : [];
        const remoteMeta: GuestMetaSnapshot = {
          lastRefillAt: typeof data.lastRefillAt === 'number' ? data.lastRefillAt : guestMetaRef.current.lastRefillAt,
          lastIp: typeof data.lastIp === 'string' ? data.lastIp : guestMetaRef.current.lastIp,
          ipCreditSpentToday:
            typeof data.ipCreditSpentToday === 'number'
              ? Math.max(0, Math.round(data.ipCreditSpentToday))
              : guestMetaRef.current.ipCreditSpentToday,
          ipUsageResetAt:
            typeof data.ipUsageResetAt === 'number' ? data.ipUsageResetAt : guestMetaRef.current.ipUsageResetAt,
          flaggedUntil:
            typeof data.flaggedUntil === 'number' ? data.flaggedUntil : guestMetaRef.current.flaggedUntil ?? null,
        };
        setCredits(remoteCredits);
        lastCreditsRef.current = remoteCredits;
        setHistory(remoteHistory);
        updateGuestMeta(() => remoteMeta);
        applyGuestUpdateLocally({
          credits: remoteCredits,
          history: remoteHistory,
          lastRefillAt: remoteMeta.lastRefillAt,
          lastIp: remoteMeta.lastIp,
          ipCreditSpentToday: remoteMeta.ipCreditSpentToday,
          ipUsageResetAt: remoteMeta.ipUsageResetAt,
          flaggedUntil: remoteMeta.flaggedUntil ?? null,
        });
      },
      (error) => {
        console.error('Firestore error (guest usage listener):', error);
        activateGuestLocalFallback(error);
      }
    );
    guestSnapshotUnsubscribe.current = unsubscribe;

    const ensureDoc = async () => {
      try {
        const docSnapshot = await docRef.get();
        if (!docSnapshot.exists) {
          const timestamp = Date.now();
          await docRef.set({
            credits: guestCreditSettingsRef.current.initialCredits,
            history: [],
            lastRefillAt: timestamp,
            lastIp: null,
            ipCreditSpentToday: 0,
            ipUsageResetAt: timestamp + GUEST_REFILL_INTERVAL_MS,
            flaggedUntil: suspiciousEnvironmentRef.current ? timestamp + 7 * GUEST_REFILL_INTERVAL_MS : null,
            createdAt: timestamp,
            updatedAt: timestamp,
          });
        }
      } catch (error) {
        console.error('Firestore error (guest usage init):', error);
        activateGuestLocalFallback(error);
      } finally {
        if (!canceled) {
          void flushGuestUpdates();
        }
      }
    };

    ensureDoc();

    return () => {
      canceled = true;
      unsubscribe();
      if (guestSnapshotUnsubscribe.current === unsubscribe) {
        guestSnapshotUnsubscribe.current = null;
      }
      guestDocRef.current = null;
    };
  }, [user, guestId, flushGuestUpdates, activateGuestLocalFallback, applyGuestUpdateLocally]);

  // Firestore listeners for user data, coupons and settings
  useEffect(() => {
    let userUnsubscribe: () => void;
    if (user) {
      // Fix: Use Firebase v8 compat syntax for doc() and onSnapshot()
      const userDocRef = db.collection('users').doc(user.uid);
      userUnsubscribe = userDocRef.onSnapshot((docSnap) => {
        if (docSnap.exists) {
          const data = docSnap.data();
          const tier = normalizePricingTier((data as { membershipTier?: unknown })?.membershipTier);
          let creditsValue = typeof data.credits === 'number' ? data.credits : STARTER_DAILY_FREE_CREDITS;
          let freeCreditsLastRefill =
            typeof (data as { freeCreditsLastRefill?: unknown })?.freeCreditsLastRefill === 'number'
              ? (data as { freeCreditsLastRefill: number }).freeCreditsLastRefill
              : null;
          if (tier === 'starter') {
            const now = Date.now();
            let shouldPersist = false;
            if (!freeCreditsLastRefill || now >= freeCreditsLastRefill + GUEST_REFILL_INTERVAL_MS) {
              creditsValue = STARTER_DAILY_FREE_CREDITS;
              freeCreditsLastRefill = now;
              shouldPersist = true;
            } else if (creditsValue > STARTER_DAILY_FREE_CREDITS) {
              creditsValue = STARTER_DAILY_FREE_CREDITS;
              shouldPersist = true;
            }
            starterRefillRef.current = freeCreditsLastRefill;
            if (shouldPersist) {
              void userDocRef.set(
                {
                  credits: creditsValue,
                  freeCreditsLastRefill,
                },
                { merge: true },
              );
            }
          } else {
            starterRefillRef.current = null;
          }
          setCredits(creditsValue);
          setHistory(data.history ?? []);
          setMembershipTier(tier);
          setHasUnlimitedStyleLayers(Boolean((data as { hasUnlimitedStyleLayers?: unknown })?.hasUnlimitedStyleLayers));
          const redeemed =
            Array.isArray((data as { redeemedCoupons?: unknown })?.redeemedCoupons) ?
              ((data as { redeemedCoupons?: unknown }).redeemedCoupons as unknown[])
                .map((value) => (typeof value === 'string' ? value.toUpperCase() : null))
                .filter((value): value is string => Boolean(value)) :
              [];
          setRedeemedCoupons(redeemed);
        } else {
          setMembershipTier('starter');
          setHasUnlimitedStyleLayers(false);
          setRedeemedCoupons([]);
          starterRefillRef.current = Date.now();
          setCredits(STARTER_DAILY_FREE_CREDITS);
        }
      }, (error) => {
        console.error("Firestore error (user data):", error);
        setNotificationWithTimeout({ message: 'Could not load your profile.', type: 'error' });
      });
    } else {
      setMembershipTier('starter');
      setHasUnlimitedStyleLayers(false);
      setRedeemedCoupons([]);
      starterRefillRef.current = null;
    }

    // Fix: Use Firebase v8 compat syntax for collection() and onSnapshot()
    const couponsColRef = db.collection('coupons');
    const couponsUnsubscribe = couponsColRef.onSnapshot((querySnapshot) => {
      const couponsData: Coupon[] = [];
      querySnapshot.forEach((doc) => {
        couponsData.push({ id: doc.id, ...doc.data() } as Coupon);
      });
      setCoupons(couponsData);
    }, (error) => {
        console.error("Firestore error (coupons):", error);
        // Silently fail on permission errors, as guest users may not have access. App will use defaults.
    });
    
    // Fix: Use Firebase v8 compat syntax for doc() and onSnapshot()
    const paymentSettingsDocRef = db.collection('settings').doc('payments');
    const paymentSettingsUnsubscribe = paymentSettingsDocRef.onSnapshot((docSnap) => {
        if (docSnap.exists) {
            const data = docSnap.data() as Partial<PaymentSettings> | undefined;
            setPaymentSettings({
                paypalEnabled: typeof data?.paypalEnabled === 'boolean' ? data.paypalEnabled : true,
                razorpayEnabled: typeof data?.razorpayEnabled === 'boolean' ? data.razorpayEnabled : true,
                environment: data?.environment === 'live' ? 'live' : 'test',
                razorpayTestKeyId: typeof data?.razorpayTestKeyId === 'string' ? data.razorpayTestKeyId : '',
                razorpayLiveKeyId: typeof data?.razorpayLiveKeyId === 'string' ? data.razorpayLiveKeyId : '',
            });
        } else {
            // Doc has not been created yet; fall back to defaults so the UI stays usable.
            setPaymentSettings({
                paypalEnabled: true,
                razorpayEnabled: true,
                environment: 'test',
                razorpayTestKeyId: '',
                razorpayLiveKeyId: '',
            });
        }
    }, (error) => {
        console.error("Firestore error (payment settings):", error);
        // Silently fail on permission errors, as guest users may not have access. App will use defaults.
    });
    const siteSettingsDocRef = db.collection('settings').doc('site');
    const siteSettingsUnsubscribe = siteSettingsDocRef.onSnapshot((docSnap) => {
        if (docSnap.exists) {
            const data = docSnap.data() ?? {};
            const mode = data.siteMode === 'beta' ? 'beta' : 'live';
            const normalizedGuestCredits = normalizeGuestCreditSettings(
              (data.guestCredits as Partial<GuestCreditSettings> | undefined) ?? undefined
            );
            setSiteSettings({
              siteMode: mode,
              guestCredits: normalizedGuestCredits,
            });
            setGuestCreditSettings(normalizedGuestCredits);
        } else {
            setSiteSettings({
              siteMode: 'live',
              guestCredits: DEFAULT_GUEST_CREDIT_SETTINGS,
            });
            setGuestCreditSettings(DEFAULT_GUEST_CREDIT_SETTINGS);
        }
    }, (error) => {
        console.error("Firestore error (site settings):", error);
        // Silently fail on permission errors, as guest users may not have access. App will use defaults.
    });
    const tierPricingDocRef = db.collection('settings').doc('pricing');
    const tierPricingUnsubscribe = tierPricingDocRef.onSnapshot((docSnap) => {
        if (docSnap.exists) {
            const data = docSnap.data() as Partial<TierPricing> | undefined;
            setTierPricing(normalizeTierPricing(data));
        } else {
            setTierPricing({ ...DEFAULT_TIER_PRICING });
        }
    }, (error) => {
        console.error("Firestore error (tier pricing):", error);
    });

    return () => {
      if (userUnsubscribe) userUnsubscribe();
      couponsUnsubscribe();
      paymentSettingsUnsubscribe();
      siteSettingsUnsubscribe();
      tierPricingUnsubscribe();
    };
  }, [user, setNotificationWithTimeout]);

  const spendCredits = useCallback(async (amount: number): Promise<boolean> => {
    if (credits < amount) {
      setNotificationWithTimeout({ message: "Not enough credits!", type: 'error' });
      openCreditUpsell('depleted');
      return false;
    }

    if (user && !user.emailVerified) {
      setNotificationWithTimeout({
        message: 'Verify your email to continue. A fresh verification link was sent.',
        type: 'error',
      });
      try {
        const current = auth.currentUser;
        if (current && !current.emailVerified) {
          await current.sendEmailVerification();
        }
      } catch (verificationError) {
        console.error('Unable to send verification email:', verificationError);
      }
      return false;
    }

    if (!user) {
      const now = Date.now();
      const meta = guestMetaRef.current;
      if (meta.flaggedUntil && meta.flaggedUntil > now) {
        setNotificationWithTimeout({
          message: 'Guest usage is temporarily limited. Please sign in for full access.',
          type: 'error',
        });
        return false;
      }

      let ipUsageResetAt = meta.ipUsageResetAt;
      let ipCreditSpentToday = meta.ipCreditSpentToday;

      if (!ipUsageResetAt || now >= ipUsageResetAt) {
        ipUsageResetAt = now + GUEST_REFILL_INTERVAL_MS;
        ipCreditSpentToday = 0;
      }

      if (ipCreditSpentToday + amount > GUEST_IP_DAILY_CAP) {
        setNotificationWithTimeout({
          message: 'Daily guest limit reached. Create an account to keep styling.',
          type: 'error',
        });
        updateGuestMeta((current) => ({
          ...current,
          ipCreditSpentToday,
          ipUsageResetAt,
          flaggedUntil: ipUsageResetAt,
        }));
        void queueGuestUpdate({
          ipCreditSpentToday,
          ipUsageResetAt,
          flaggedUntil: ipUsageResetAt,
        });
        return false;
      }

      const nextIpCreditSpent = ipCreditSpentToday + amount;
      updateGuestMeta((current) => ({
        ...current,
        ipCreditSpentToday: nextIpCreditSpent,
        ipUsageResetAt,
      }));
      void queueGuestUpdate({
        ipCreditSpentToday: nextIpCreditSpent,
        ipUsageResetAt,
      });
    }

    const newCredits = credits - amount;
    creditUpsellArmedRef.current = true;
    setCredits(newCredits);
    if (user) {
      await updateFirestore({ credits: newCredits });
    } else {
      await queueGuestUpdate({ credits: newCredits });
    }
    return true;
  }, [credits, user, updateFirestore, queueGuestUpdate, setNotificationWithTimeout, updateGuestMeta, openCreditUpsell]);

  const addCredits = useCallback((amount: number) => {
    const guestDailyRefill = guestCreditSettingsRef.current.dailyRefill;
    const guestMaxCredits = guestCreditSettingsRef.current.maxCredits;
    if (!user && amount > guestDailyRefill) {
      setNotificationWithTimeout({
        message: 'Sign in to top up credits beyond the daily guest allowance.',
        type: 'error',
      });
      return;
    }
    setCredits(prevCredits => {
        const nextCredits = user
          ? (membershipTier === 'starter'
            ? Math.min(STARTER_DAILY_FREE_CREDITS, prevCredits + amount)
            : prevCredits + amount)
          : Math.min(guestMaxCredits, prevCredits + amount);
        if (user) {
          updateFirestore({ credits: nextCredits });
        } else {
          void queueGuestUpdate({ credits: nextCredits });
        }
        lastCreditsRef.current = nextCredits;
        return nextCredits;
    });
  }, [user, membershipTier, updateFirestore, queueGuestUpdate, setNotificationWithTimeout]);

  const grantUnlimitedStyleLayers = useCallback(() => {
    if (hasUnlimitedStyleLayers) {
      return;
    }
    setHasUnlimitedStyleLayers(true);
    if (user) {
      void updateFirestore({ hasUnlimitedStyleLayers: true }).catch((error) => {
        console.error('Failed to persist unlimited layer flag:', error);
      });
    } else {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem('facestyle_unlimited_layers', 'true');
        }
      } catch (error) {
        console.warn('Unable to persist unlimited layer flag for guest.', error);
      }
    }
  }, [hasUnlimitedStyleLayers, user, updateFirestore]);

  const addHistoryItem = useCallback((item: Omit<HistoryItem, 'id'>) => {
    if (!user || membershipTier === 'starter') {
      return;
    }
    const newHistoryItem = { ...item, id: `history-${Date.now()}` };
    setHistory(prevHistory => {
      const newHistory = [newHistoryItem, ...prevHistory];
      updateFirestore({ history: newHistory });
      return newHistory;
    });
  }, [user, membershipTier, updateFirestore]);

  const removeHistoryItem = useCallback((id: string) => {
    if (!user || membershipTier === 'starter') {
      return;
    }
    setHistory(prevHistory => {
      const newHistory = prevHistory.filter(item => item.id !== id);
      updateFirestore({ history: newHistory });
      return newHistory;
    });
  }, [user, membershipTier, updateFirestore]);
  
  const redeemCoupon = useCallback((code: string): boolean => {
    if (!user) {
      setNotificationWithTimeout({ message: 'Please log in to redeem coupons.', type: 'error' });
      return false;
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) {
      setNotificationWithTimeout({ message: 'Enter a valid coupon code.', type: 'error' });
      return false;
    }
    if (redeemedCoupons.length > 0) {
      setNotificationWithTimeout({
        message: 'You have already redeemed a coupon on this account.',
        type: 'error',
      });
      return false;
    }
    const coupon = coupons.find((c) => c.code.toUpperCase() === normalizedCode);
    if (coupon) {
      addCredits(coupon.credits);
      setRedeemedCoupons([normalizedCode]);
      void updateFirestore({
        redeemedCoupons: firebase.firestore.FieldValue.arrayUnion(normalizedCode),
      });
      setNotificationWithTimeout({ message: `Redeemed ${coupon.credits} credits!`, type: 'success' });
      return true;
    }
    setNotificationWithTimeout({ message: 'Invalid coupon code.', type: 'error' });
    return false;
  }, [user, coupons, redeemedCoupons, addCredits, setNotificationWithTimeout, updateFirestore]);

  const addCoupon = useCallback(async (coupon: Omit<Coupon, 'id'>) => {
    if (!user?.isAdmin) {
      setNotificationWithTimeout({ message: 'Only admins can create coupons.', type: 'error' });
      throw new Error('Not authorized to create coupons.');
    }

    const normalizedCoupon = {
      code: coupon.code.trim().toUpperCase(),
      credits: coupon.credits,
      createdAt: Date.now(),
    };

    try {
      await db.collection('coupons').add(normalizedCoupon);
      setNotificationWithTimeout({ message: 'Coupon added!', type: 'success' });
    } catch (error) {
      console.error('Firestore error (add coupon):', error);
      setNotificationWithTimeout({ message: 'Could not add coupon. Please try again.', type: 'error' });
      throw error;
    }
  }, [user, setNotificationWithTimeout]);

  const removeCoupon = useCallback(async (id: string) => {
    if (!user?.isAdmin) {
      setNotificationWithTimeout({ message: 'Only admins can remove coupons.', type: 'error' });
      throw new Error('Not authorized to remove coupons.');
    }
    try {
      await db.collection('coupons').doc(id).delete();
      setNotificationWithTimeout({ message: 'Coupon removed!', type: 'success' });
    } catch (error) {
      console.error('Firestore error (remove coupon):', error);
      setNotificationWithTimeout({ message: 'Could not remove coupon. Please try again.', type: 'error' });
      throw error;
    }
  }, [user, setNotificationWithTimeout]);

  const updatePaymentSettings = useCallback(async (settings: PaymentSettings) => {
      if (!user?.isAdmin) {
        throw new Error('Only admins can update payment settings.');
      }
      try {
        const settingsDocRef = db.collection('settings').doc('payments');
        await settingsDocRef.set(settings, { merge: true });
        setPaymentSettings(settings);
        setNotificationWithTimeout({ message: 'Payment settings updated!', type: 'success' });
      } catch (error) {
        console.error('Firestore error (update payment settings):', error);
        setNotificationWithTimeout({ message: 'Could not update payment settings.', type: 'error' });
        throw error;
      }
  }, [user, setNotificationWithTimeout]);
  const updateSiteSettings = useCallback(async (settings: SiteSettings) => {
      if (!user?.isAdmin) {
        setNotificationWithTimeout({ message: 'Only admins can update site settings.', type: 'error' });
        throw new Error('Only admins can update site settings.');
      }
      const normalizedGuestCredits = normalizeGuestCreditSettings(settings.guestCredits);
      const nextSettings: SiteSettings = {
        siteMode: settings.siteMode === 'beta' ? 'beta' : 'live',
        guestCredits: normalizedGuestCredits,
      };
      try {
        const settingsDocRef = db.collection('settings').doc('site');
        await settingsDocRef.set(nextSettings, { merge: true });
        setSiteSettings(nextSettings);
        setGuestCreditSettings(normalizedGuestCredits);
        setNotificationWithTimeout({ message: 'Site settings updated!', type: 'success' });
      } catch (error) {
        console.error('Firestore error (update site settings):', error);
        setNotificationWithTimeout({ message: 'Could not update site settings.', type: 'error' });
        throw error;
      }
  }, [user, setNotificationWithTimeout]);
  const updateTierPricing = useCallback(async (pricing: TierPricing) => {
      if (!user?.isAdmin) {
        setNotificationWithTimeout({ message: 'Only admins can update tier pricing.', type: 'error' });
        throw new Error('Only admins can update tier pricing.');
      }
      const normalizedPricing = normalizeTierPricing(pricing);
      try {
        const settingsDocRef = db.collection('settings').doc('pricing');
        await settingsDocRef.set(normalizedPricing, { merge: true });
        setTierPricing(normalizedPricing);
        setNotificationWithTimeout({ message: 'Tier pricing updated!', type: 'success' });
      } catch (error) {
        console.error('Firestore error (update tier pricing):', error);
        setNotificationWithTimeout({ message: 'Could not update tier pricing.', type: 'error' });
        throw error;
      }
  }, [user, setNotificationWithTimeout]);

  const assignCreditsToEmail = useCallback(async (email: string, creditsToAdd: number) => {
    if (!user?.isAdmin) {
      setNotificationWithTimeout({ message: 'Only admins can assign credits.', type: 'error' });
      throw new Error('Only admins can assign credits.');
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setNotificationWithTimeout({ message: 'Enter an email address to assign credits.', type: 'error' });
      throw new Error('Email is required.');
    }
    const numericCredits = Math.max(0, Math.floor(Number(creditsToAdd)));
    if (!Number.isFinite(numericCredits) || numericCredits <= 0) {
      setNotificationWithTimeout({ message: 'Enter a valid credit amount.', type: 'error' });
      throw new Error('Invalid credit amount.');
    }

    try {
      const usersCollection = db.collection('users');
      const emailCandidates = Array.from(new Set([trimmedEmail, trimmedEmail.toLowerCase()]));
      const query =
        emailCandidates.length > 1
          ? usersCollection.where('email', 'in', emailCandidates).limit(1)
          : usersCollection.where('email', '==', trimmedEmail).limit(1);
      const snapshot = await query.get();
      if (snapshot.empty) {
        setNotificationWithTimeout({ message: `No account found for ${trimmedEmail}.`, type: 'error' });
        throw new Error('User not found.');
      }
      const targetDoc = snapshot.docs[0];
      const updatedCredits = await db.runTransaction(async (transaction) => {
        const freshSnapshot = await transaction.get(targetDoc.ref);
        const currentCreditsRaw = freshSnapshot.data()?.credits;
        const currentCredits =
          typeof currentCreditsRaw === 'number' && Number.isFinite(currentCreditsRaw) ? currentCreditsRaw : 0;
        const nextCredits = Math.max(0, currentCredits + numericCredits);
        transaction.set(targetDoc.ref, { credits: nextCredits }, { merge: true });
        return nextCredits;
      });

      const targetEmail = (targetDoc.data()?.email as string | undefined) ?? trimmedEmail;
      if (user.email && targetEmail?.toLowerCase() === user.email.toLowerCase()) {
        setCredits(updatedCredits);
        lastCreditsRef.current = updatedCredits;
      }
      setNotificationWithTimeout({
        message: `Added ${numericCredits} credits to ${targetEmail}.`,
        type: 'success',
      });
    } catch (error) {
      console.error('Firestore error (assign credits):', error);
      const firebaseCode = typeof (error) === 'object' && error !== null && 'code' in error
        ? String((error as { code?: string }).code)
        : undefined;
      if (firebaseCode === 'permission-denied') {
        setNotificationWithTimeout({
          message: 'Missing or insufficient Firestore permissions. Ensure the admin account can write to the users collection.',
          type: 'error',
        });
        throw new Error('Missing or insufficient permissions. Check Firestore rules for manual credit updates.');
      }
      if (!(error instanceof Error && /User not found/i.test(error.message))) {
        setNotificationWithTimeout({ message: 'Could not assign credits. Try again.', type: 'error' });
      }
      throw error;
    }
  }, [user, setNotificationWithTimeout]);


  const value: AppState = {
    credits,
    history,
    notification,
    coupons,
    paymentSettings,
    siteSettings,
    membershipTier,
    hasUnlimitedStyleLayers,
    presetPrompt,
    presetReferenceImage,
    presetGender,
    faceCardSource,
    historyReplayItem,
    setNotification: setNotificationWithTimeout,
    addHistoryItem,
    removeHistoryItem,
    requestHistoryReplay,
    consumeHistoryReplay,
    spendCredits,
    addCredits,
    redeemCoupon,
    addCoupon,
    removeCoupon,
    updatePaymentSettings,
    updateSiteSettings,
    tierPricing,
    updateTierPricing,
    assignCreditsToEmail,
    grantUnlimitedStyleLayers,
    setPresetPrompt,
    setPresetReferenceImage,
    setPresetGender,
    setFaceCardSource,
  };

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
};


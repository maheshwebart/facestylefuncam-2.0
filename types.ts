import React from 'react';

// User and Auth
// Plain object for application state to avoid circular references from Firebase's User object.
export interface User {
  uid: string;
  email: string | null;
  isAdmin: boolean;
  emailVerified: boolean;
  photoURL: string | null;
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithFacebook: () => Promise<void>;
  logout: () => Promise<void>;
}

// App State
export interface HistoryItem {
  id: string;
  originalImage: string;
  styledImage: string;
  styleName: string;
  timestamp: number;
  styleIds?: string[];
  styleLabels?: string[];
  customPrompt?: string | null;
  referenceStyleImage?: string | null;
  gender?: 'female' | 'male';
}

export interface Notification {
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface Coupon {
  id: string;
  code: string;
  credits: number;
}

export interface PaymentSettings {
  paypalEnabled: boolean;
  razorpayEnabled: boolean;
  environment: 'test' | 'live';
  razorpayTestKeyId?: string | null;
  razorpayLiveKeyId?: string | null;
}

export interface GuestCreditSettings {
  initialCredits: number;
  maxCredits: number;
  dailyRefill: number;
}

export interface SiteSettings {
  siteMode: 'live' | 'beta';
  guestCredits?: GuestCreditSettings;
}

export interface FaceCardSource {
  imageUrl: string;
  createdAt: number;
}

export interface AppState {
  credits: number;
  history: HistoryItem[];
  notification: Notification | null;
  coupons: Coupon[];
  paymentSettings: PaymentSettings;
  siteSettings: SiteSettings;
  membershipTier: PricingTier;
  hasUnlimitedStyleLayers: boolean;
  presetPrompt: string | null;
  presetReferenceImage: string | null;
  presetGender: 'female' | 'male' | null;
  historyReplayItem: HistoryItem | null;
  setNotification: (notification: Notification | null) => void;
  addHistoryItem: (item: Omit<HistoryItem, 'id'>) => void;
  removeHistoryItem: (id: string) => void;
  requestHistoryReplay: (item: HistoryItem) => void;
  consumeHistoryReplay: () => void;
  spendCredits: (amount: number) => Promise<boolean>;
  addCredits: (amount: number) => void;
  redeemCoupon: (code: string) => boolean;
  addCoupon: (coupon: Omit<Coupon, 'id'>) => Promise<void>;
  removeCoupon: (id: string) => Promise<void>;
  updatePaymentSettings: (settings: PaymentSettings) => Promise<void>;
  updateSiteSettings: (settings: SiteSettings) => Promise<void>;
  assignCreditsToEmail: (email: string, credits: number) => Promise<void>;
  tierPricing: TierPricing;
  updateTierPricing: (pricing: TierPricing) => Promise<void>;
  grantUnlimitedStyleLayers: () => void;
  setPresetPrompt: (prompt: string | null) => void;
  setPresetReferenceImage: (dataUrl: string | null) => void;
  setPresetGender: (gender: 'female' | 'male' | null) => void;
  faceCardSource: FaceCardSource | null;
  setFaceCardSource: (payload: FaceCardSource | null) => void;
}

// Styling
export type PricingTier = 'starter' | 'pro' | 'elite';

export interface TierPricing {
  starter: number;
  pro: number;
  elite: number;
}

export interface Style {
  id: string;
  name: string;
  prompt: string;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  category: string;
  gender?: 'male' | 'female' | 'unisex';
  tier?: PricingTier;
  affiliateUrl?: string;
  isSticker?: boolean;
  stickerAsset?: string;
  defaultPlacement?: 'top-left' | 'top-right';
}

export interface StyleCategory {
  title: string;
  styles: Style[];
}

export interface StylesConfig {
  [key: string]: StyleCategory;
}

// Payment
export type PaymentProvider = 'PayPal' | 'Razorpay';

export interface CreateOrderResponse {
  orderId: string;
  // For Razorpay, amount is in smallest currency unit (e.g., paisa for INR)
  // For PayPal, this is not strictly needed on frontend but good to have
  amount: number;
  currency: string;
}

export interface CapturePaymentPayload {
  provider: PaymentProvider;
  orderId: string;
  paymentId?: string; // Razorpay
  signature?: string; // Razorpay
}

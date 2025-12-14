import { PricingTier } from '../types';

const TIER_RANK: Record<PricingTier, number> = {
  starter: 0,
  pro: 1,
  elite: 2,
};

const STYLE_LAYER_LIMIT: Record<PricingTier, number> = {
  starter: 2,
  pro: Number.POSITIVE_INFINITY,
  elite: Number.POSITIVE_INFINITY,
};

export const normalizePricingTier = (value: unknown, fallback: PricingTier = 'starter'): PricingTier => {
  if (typeof value === 'string') {
    const normalized = value.toLowerCase();
    if (normalized === 'starter' || normalized === 'pro' || normalized === 'elite') {
      return normalized as PricingTier;
    }
  }
  return fallback;
};

export const hasAccessToTier = (currentTier: PricingTier, requiredTier?: PricingTier): boolean => {
  if (!requiredTier) {
    return true;
  }
  return TIER_RANK[currentTier] >= TIER_RANK[requiredTier];
};

export const getMaxStyleLayersForTier = (tier: PricingTier): number => STYLE_LAYER_LIMIT[tier];

export const isStyleLayerLimitUnlimited = (tier: PricingTier): boolean =>
  !Number.isFinite(STYLE_LAYER_LIMIT[tier]);

import { PricingTier, StylesConfig, Style } from './types';
import * as iconComponents from './components/icons';
import { parseCsv, CsvRecord } from './utils/csvParser';

import hairstylesCsv from './data/styles/hairstyles.csv?raw';
import hatsCsv from './data/styles/hats.csv?raw';
import maleHatsCsv from './data/styles/male_hats.csv?raw';
import earringsCsv from './data/styles/earrings.csv?raw';
import necklacesCsv from './data/styles/necklaces.csv?raw';
import sunglassesCsv from './data/styles/sunglasses.csv?raw';
import backgroundsCsv from './data/styles/backgrounds.csv?raw';
import correctionsCsv from './data/styles/corrections.csv?raw';
import dressesCsv from './data/styles/dresses.csv?raw';
import advancedFiltersCsv from './data/styles/advanced_filters.csv?raw';
import globalFashionCsv from './data/styles/global_fashion.csv?raw';
import fantasyModesCsv from './data/styles/fantasy_modes.csv?raw';
import stickersCsv from './data/styles/stickers.csv?raw';
import celebrityLooksCsv from './data/styles/celebrity_looks.csv?raw';

type CategoryKey =
    | 'hairstyles'
    | 'hats'
    | 'earrings'
    | 'necklaces'
    | 'sunglasses'
    | 'backgrounds'
    | 'corrections'
    | 'dresses'
    | 'advancedFilters'
    | 'globalFashion'
    | 'fantasyModes'
    | 'stickers'
    | 'celebrityLooks';
const ICON_MAP = Object.entries(iconComponents).reduce<Record<string, Style['icon']>>(
    (acc, [name, component]) => {
        if (typeof component === 'function') {
            acc[name] = component as Style['icon'];
        }
        return acc;
    },
    {},
);

const STICKER_ASSETS = import.meta.glob('./sticker-pack/*.{png,jpg,jpeg,webp}', { eager: true, import: 'default' }) as Record<
    string,
    string
>;

const normalizeAssetKey = (raw: string): string =>
    raw
        .toLowerCase()
        .replace(/^\.?\/?sticker-pack[\\/]/, '')
        .replace(/[^a-z0-9]/gi, '');

const STICKER_ASSET_MAP = Object.entries(STICKER_ASSETS).reduce<Record<string, string>>((acc, [path, url]) => {
    const filename = path.split('/').pop() ?? path;
    const key = normalizeAssetKey(filename);
    if (!acc[key]) {
        acc[key] = url as string;
    }
    return acc;
}, {});

const resolveStickerAsset = (raw: string | undefined): string | undefined => {
    if (!raw) {
        return undefined;
    }
    const filename = raw.split(/[/\\]/).pop() ?? raw;
    const normalized = normalizeAssetKey(filename);
    return STICKER_ASSET_MAP[normalized];
};

const toPascalCase = (value: string) =>
    value
        .split(/[\s_-]+/)
        .filter(Boolean)
        .map(segment => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join('');

const buildIconCandidates = (raw: string): string[] => {
    const trimmed = raw.trim();
    if (!trimmed) {
        return [];
    }

    const segmentsCollapsed = trimmed.replace(/[\s_-]+/g, '');
    const pascal = toPascalCase(trimmed);

    const withIconSuffix = (value: string) => (value.endsWith('Icon') ? value : `${value}Icon`);

    const candidates = new Set<string>([
        trimmed,
        withIconSuffix(trimmed),
        segmentsCollapsed,
        withIconSuffix(segmentsCollapsed),
        pascal,
        withIconSuffix(pascal),
    ]);

    return Array.from(candidates);
};

const resolveIconKey = (rawIcon: string): string | undefined =>
    buildIconCandidates(rawIcon).find(candidate => candidate in ICON_MAP);

const parseStyles = (csv: string, category: CategoryKey): Style[] => {
    const records = parseCsv(csv, { source: `styles/${category}` });

    return records.reduce<Style[]>((acc, record) => {
        const { id, name, prompt, icon, gender, tier, affiliateUrl } = record;
        const isStickerCategory = category === 'stickers';
        if (!id || !name || !prompt || (!icon && !isStickerCategory)) {
            console.warn(`styles.csv parser: skipping row with missing fields in category "${category}"`, record);
            return acc;
        }

        const resolvedIconKey = resolveIconKey(icon || 'StickerIcon');

        if (!resolvedIconKey) {
            console.warn(`styles.csv parser: icon "${icon}" not found for category "${category}"`);
            return acc;
        }

        const IconComponent = ICON_MAP[resolvedIconKey];

        if (!IconComponent) {
            console.warn(`styles.csv parser: icon "${resolvedIconKey}" missing component for category "${category}"`);
            return acc;
        }

        const normalizedGender = gender?.toLowerCase();
        const allowedGender = normalizedGender === 'male' || normalizedGender === 'female' || normalizedGender === 'unisex'
            ? normalizedGender
            : undefined;
        const normalizedTier = tier?.toLowerCase();
        let allowedTier: PricingTier | undefined;
        if (normalizedTier) {
            if (normalizedTier === 'starter' || normalizedTier === 'tier1') {
                allowedTier = 'starter';
            } else if (normalizedTier === 'pro' || normalizedTier === 'tier2') {
                allowedTier = 'pro';
            } else if (normalizedTier === 'elite' || normalizedTier === 'tier3') {
                allowedTier = 'elite';
            }
        }

        const stickerAsset = isStickerCategory
            ? resolveStickerAsset(record.asset || record.image || record.file || record.path || record.filename)
            : undefined;
        const placementRaw = (record.placement || record.position || '').toLowerCase();
        const defaultPlacement = placementRaw === 'top-left' || placementRaw === 'top-right' ? placementRaw : undefined;

        acc.push({
            id,
            name,
            prompt,
            icon: IconComponent,
            category,
            gender: allowedGender,
            tier: allowedTier,
            affiliateUrl: affiliateUrl || undefined,
            isSticker: isStickerCategory,
            stickerAsset,
            defaultPlacement,
        });

        return acc;
    }, []);
};

const CATEGORY_META: Record<CategoryKey, { title: string; csvs: string[] }> = {
    hairstyles: { title: 'Hairstyles', csvs: [hairstylesCsv] },
    dresses: { title: 'Dresses', csvs: [dressesCsv] },
    hats: { title: 'Hats & Headwear', csvs: [hatsCsv, maleHatsCsv] },
    earrings: { title: 'Earrings', csvs: [earringsCsv] },
    necklaces: { title: 'Necklaces', csvs: [necklacesCsv] },
    sunglasses: { title: 'Sunglasses', csvs: [sunglassesCsv] },
    backgrounds: { title: 'Backgrounds', csvs: [backgroundsCsv] },
    corrections: { title: 'Corrections', csvs: [correctionsCsv] },
    advancedFilters: { title: 'Advanced Filters', csvs: [advancedFiltersCsv] },
    globalFashion: { title: 'Global Fashion Packs', csvs: [globalFashionCsv] },
    fantasyModes: { title: 'Anime & Hero Modes', csvs: [fantasyModesCsv] },
    stickers: { title: 'Sticker Pack (Free)', csvs: [stickersCsv] },
    celebrityLooks: { title: 'Celebrity Inspired', csvs: [celebrityLooksCsv] },
};

export const STYLES_CONFIG: StylesConfig = Object.entries(CATEGORY_META).reduce<StylesConfig>((config, [key, meta]) => {
    const categoryKey = key as CategoryKey;
    config[categoryKey] = {
        title: meta.title,
        styles: meta.csvs.flatMap(csv => parseStyles(csv, categoryKey)),
    };
    return config;
}, {});

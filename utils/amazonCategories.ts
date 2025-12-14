const AMAZON_BASE = 'https://www.amazon.in';
const AMAZON_TAG = 'facestylefun-21';

type AmazonCategoryKey =
    | 'sunglasses'
    | 'earrings'
    | 'hairAccessories'
    | 'capsHats'
    | 'hairTools'
    | 'necklaces'
    | 'dresses';

type StyleCategoryKey =
    | 'hairstyles'
    | 'dresses'
    | 'hats'
    | 'earrings'
    | 'necklaces'
    | 'sunglasses'
    | 'backgrounds'
    | 'corrections'
    | 'advancedFilters'
    | 'globalFashion'
    | 'fantasyModes';

const AMAZON_CATEGORY_META: Record<
    AmazonCategoryKey,
    {
        path: string;
        label: string;
        description: string;
    }
> = {
    sunglasses: {
        path: '/Sunglasses/b?ie=UTF8&node=1968401031',
        label: 'Sunglasses & Shields',
        description: 'Polarized picks to match your new frames.',
    },
    earrings: {
        path: '/Earrings/b?ie=UTF8&node=2152555031',
        label: 'Statement Earrings',
        description: 'Hoops, studs, and jhumkas for sparkle shots.',
    },
    hairAccessories: {
        path: '/b?ie=UTF8&node=2152556031',
        label: 'Hair Accessories',
        description: 'Claws, pins & bands to recreate studio looks.',
    },
    capsHats: {
        path: '/Womens-Caps-Hats-Accessories/b?ie=UTF8&node=1968404031',
        label: 'Caps & Hats',
        description: 'Bucket hats, baseball caps, and more toppers.',
    },
    hairTools: {
        path: '/Straighteners/b?ie=UTF8&node=3163481031',
        label: 'Hair Styling Tools',
        description: 'Straighteners, curlers & dryers for IRL styling.',
    },
    necklaces: {
        path: '/Necklaces/b?ie=UTF8&node=2152554031',
        label: 'Necklaces & Chains',
        description: 'Layer-friendly pendants for glam edits.',
    },
    dresses: {
        path: '/b?ie=UTF8&node=1968120031',
        label: 'Dresses & Indo-Western',
        description: 'Outfits to match couture transformations.',
    },
};

const STYLE_CATEGORY_TO_AMAZON_KEY: Partial<Record<StyleCategoryKey, AmazonCategoryKey | AmazonCategoryKey[]>> = {
    sunglasses: 'sunglasses',
    earrings: 'earrings',
    hats: 'capsHats',
    hairstyles: ['hairTools', 'hairAccessories'],
    dresses: 'dresses',
    necklaces: 'necklaces',
    globalFashion: 'dresses',
};

const DEFAULT_CATEGORY_PRIORITY: AmazonCategoryKey[] = [
    'sunglasses',
    'earrings',
    'hairAccessories',
    'capsHats',
    'hairTools',
];

export interface AmazonCategoryInfo {
    key: AmazonCategoryKey;
    label: string;
    url: string;
    description: string;
}

export const getAmazonLink = (categoryKey: AmazonCategoryKey): string => {
    const meta = AMAZON_CATEGORY_META[categoryKey];
    const separator = meta.path.includes('?') ? '&' : '?';
    return `${AMAZON_BASE}${meta.path}${separator}tag=${AMAZON_TAG}`;
};

const buildCategoryInfo = (key: AmazonCategoryKey): AmazonCategoryInfo => {
    const meta = AMAZON_CATEGORY_META[key];
    return {
        key,
        label: meta.label,
        description: meta.description,
        url: getAmazonLink(key),
    };
};

const resolveAmazonKeysFromStyleCategory = (category: string): AmazonCategoryKey[] => {
    const lookup = STYLE_CATEGORY_TO_AMAZON_KEY[category as StyleCategoryKey];
    if (!lookup) {
        return [];
    }
    return Array.isArray(lookup) ? lookup : [lookup];
};

export const getRecommendedAmazonCategories = (styleCategories: string[], limit = 2): AmazonCategoryInfo[] => {
    const picks: AmazonCategoryInfo[] = [];
    const pushKey = (key: AmazonCategoryKey) => {
        if (picks.some(item => item.key === key)) {
            return;
        }
        const info = buildCategoryInfo(key);
        picks.push(info);
    };

    styleCategories.forEach(category => {
        resolveAmazonKeysFromStyleCategory(category).forEach(pushKey);
    });

    if (picks.length < limit) {
        DEFAULT_CATEGORY_PRIORITY.forEach(key => {
            if (picks.length < limit) {
                pushKey(key);
            }
        });
    }

    return picks.slice(0, limit);
};

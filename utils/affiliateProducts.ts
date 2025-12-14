import productsJson from '../data/affiliate/products.json';
import productsCsvRaw from '../data/affiliate/products.csv?raw';
import { parseCsv, CsvRecord } from './csvParser';

export interface AffiliateProduct {
    id: string;
    name: string;
    description: string;
    highlight: string;
    url: string;
    tagline?: string;
    active?: boolean;
    priority?: number;
    audience?: string;
}

type NormalizedProduct = Required<Omit<AffiliateProduct, 'active' | 'priority'>> & {
    active: boolean;
    priority: number;
};

const parseBoolean = (value?: string): boolean | undefined => {
    if (value === undefined) {
        return undefined;
    }
    const normalized = value.trim().toLowerCase();
    if (!normalized) {
        return undefined;
    }
    return !['false', '0', 'no'].includes(normalized);
};

const parsePriority = (value?: string): number | undefined => {
    if (!value) {
        return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
};

const getValue = (record: CsvRecord, key: string): string | undefined => {
    if (record[key] !== undefined) {
        return record[key];
    }
    const loweredKey = key.toLowerCase();
    const match = Object.entries(record).find(([header]) => header.toLowerCase() === loweredKey);
    return match?.[1];
};

const csvRecords = parseCsv(productsCsvRaw, { source: 'affiliate/products' });

const jsonProducts = productsJson as AffiliateProduct[];
const jsonProductMap = new Map(jsonProducts.map(product => [product.id, product]));

const csvProducts: AffiliateProduct[] = csvRecords
    .map((record, index) => {
        const id = getValue(record, 'id');
        const name = getValue(record, 'name');
        const url = getValue(record, 'url');

        if (!id || !name || !url) {
            console.warn('affiliate/products.csv: skipping row with missing id/name/url', record);
            return null;
        }

        return {
            id,
            name,
            url,
            description: getValue(record, 'description') || '',
            highlight: getValue(record, 'highlight') || 'Curated pick',
            tagline: getValue(record, 'tagline') || 'Prime-ready',
            active: parseBoolean(getValue(record, 'active')) ?? true,
            priority: parsePriority(getValue(record, 'priority')) ?? index + 1,
            audience: getValue(record, 'audience') || undefined,
        };
    })
    .filter((product): product is AffiliateProduct => Boolean(product));

const mergedCsvProducts =
    csvProducts.length > 0
        ? csvProducts.map(product => {
              const fallback = jsonProductMap.get(product.id);
              return {
                  ...fallback,
                  ...product,
                  audience: product.audience ?? fallback?.audience,
              } as AffiliateProduct;
          })
        : [];

const sourceProducts = mergedCsvProducts.length > 0 ? mergedCsvProducts : jsonProducts;

const normalizeProduct = (product: AffiliateProduct, index: number): NormalizedProduct => {
    const priority = product.priority ?? index + 1;
    return {
        id: product.id,
        name: product.name,
        description: product.description,
        highlight: product.highlight,
        url: product.url,
        tagline: product.tagline ?? 'Curated pick',
        active: product.active !== false,
        priority,
        audience: product.audience ?? 'All',
    };
};

const allAffiliateProducts: NormalizedProduct[] = sourceProducts.map(normalizeProduct).sort((a, b) => a.priority - b.priority);

export const getActiveAffiliateProducts = (limit?: number) => {
    const active = allAffiliateProducts.filter(product => product.active);
    return typeof limit === 'number' ? active.slice(0, limit) : active;
};

export type ActiveAffiliateProduct = NormalizedProduct;

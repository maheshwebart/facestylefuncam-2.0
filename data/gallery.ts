import menLooks from '../Galllery/men.json';
import womenLooks from '../Galllery/women.json';
import galleryCsv from '../Galllery/gallery.csv?raw';

export type GalleryGender = 'men' | 'women';

export interface GallerySource {
  id: string;
  gender: GalleryGender;
  title: string;
  category: string;
  tier: string;
  thumbnailUrl: string;
  prompt: string;
}

export interface GalleryItem extends GallerySource {
  imageUrl: string | null;
}

const normalizeKey = (value: string): string =>
  value
    .replace(/^\.{2}\/+/, '')
    .replace(/^\.\//, '')
    .replace(/\?url$/, '')
    .replace(/\\/g, '/')
    .replace(/gall+ery/gi, 'galllery')
    .toLowerCase();

type ImageRecord = { url: string; duplicate: boolean };
const galleryImageCatalogue = new Map<string, ImageRecord>();
const registerKey = (key: string, url: string) => {
  const existing = galleryImageCatalogue.get(key);
  if (!existing) {
    galleryImageCatalogue.set(key, { url, duplicate: false });
    return;
  }
  if (existing.url !== url) {
    galleryImageCatalogue.set(key, { url: existing.url, duplicate: true });
  }
};

const galleryImageModules = import.meta.glob('../Galllery/**/*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

Object.entries(galleryImageModules).forEach(([path, url]) => {
  const normalized = normalizeKey(path);
  const segments = normalized.split('/');
  const filename = segments.pop();

  registerKey(normalized, url);
  if (filename) {
    const folder = segments.pop();
    if (folder) {
      registerKey(`${folder}/${filename}`, url);
    }
    registerKey(`${segments.join('/')}/${folder ?? ''}/${filename}`.replace(/\/+/g, '/'), url);
  }
});

const resolveImageUrl = (thumbnailPath: string): string | null => {
  const normalized = normalizeKey(thumbnailPath);
  const parts = normalized.split('/');
  const fallbackKeys = [
    normalized,
    normalized.replace(/^gallery\//, 'galllery/'),
    normalized.replace(/^galllery\//, 'galllery/'),
    parts.slice(-2).join('/'),
    parts[parts.length - 1],
  ].filter(Boolean) as string[];

  for (const key of fallbackKeys) {
    const hit = galleryImageCatalogue.get(key);
    if (hit && !hit.duplicate) {
      return hit.url;
    }
  }

  console.warn(`[gallery] Missing or ambiguous image for ${thumbnailPath}`);
  return null;
};

type CsvRecord = Partial<GallerySource>;

const parseCsvLine = (line: string): string[] => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (inQuotes && index + 1 < line.length && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (char === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }

  cells.push(current.trim());
  return cells;
};

const parseGalleryCsv = (csv: string): GallerySource[] => {
  if (!csv) {
    return [];
  }
  const rows = csv
    .split(/\r?\n/)
    .map((row) => row.trim())
    .filter(Boolean);

  if (rows.length <= 1) {
    return [];
  }

  const headers = parseCsvLine(rows[0]);
  const records: GallerySource[] = [];

  for (let index = 1; index < rows.length; index += 1) {
    const values = parseCsvLine(rows[index]);
    if (values.length !== headers.length) {
      continue;
    }
    const record = headers.reduce<CsvRecord>((acc, header, cellIndex) => {
      acc[header as keyof CsvRecord] = (values[cellIndex] ?? '').trim();
      return acc;
    }, {});

    const normalizedGender = String(record.gender ?? '').trim().toLowerCase();
    if (!record.id || !record.title || !record.thumbnailUrl || !record.prompt || !normalizedGender) {
      continue;
    }

    records.push({
      id: record.id,
      gender: normalizedGender === 'men' ? 'men' : 'women',
      title: record.title,
      category: record.category ?? 'General',
      tier: record.tier ?? 'free',
      thumbnailUrl: record.thumbnailUrl,
      prompt: record.prompt,
    });
  }

  return records;
};

const rawItems: GallerySource[] = (() => {
  const parsed = parseGalleryCsv(galleryCsv as string);
  if (parsed.length > 0) {
    return parsed;
  }
  return [
    ...(menLooks as GallerySource[]),
    ...(womenLooks as GallerySource[]),
  ];
})();

export const galleryItems: GalleryItem[] = rawItems.map((item) => ({
  ...item,
  imageUrl: resolveImageUrl(item.thumbnailUrl),
}));

export const galleryCategories: string[] = Array.from(
  new Set(galleryItems.map((item) => item.category)),
).sort();

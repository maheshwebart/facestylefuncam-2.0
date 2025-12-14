import { GoogleGenAI, Modality } from '@google/genai';
import crypto from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const getArgValue = (flag) => {
  const match = args.find((arg) => arg.startsWith(`${flag}=`));
  return match ? match.split('=').slice(1).join('=').trim() : null;
};

const limit = Number.parseInt(getArgValue('--limit') ?? '', 10) || null;
const shuffleSeeds = args.includes('--shuffle');
const overwriteExisting = args.includes('--overwrite');
const seedPath = getArgValue('--seed') ?? path.join(projectRoot, 'scripts', 'gallery-seed.json');
const csvOutputPath =
  getArgValue('--out') ?? path.join(projectRoot, 'Galllery', 'gallery.generated.csv');

const defaultBaseMale = path.join(projectRoot, 'images', 'Beard-fade-plus-undercut-blend.jpg');
const defaultBaseFemale = path.join(projectRoot, 'images', 'Soft-layers-with-curtain-fringe.jpg');
const baseMalePath =
  getArgValue('--base-male') ?? process.env.GALLERY_BASE_MALE ?? defaultBaseMale;
const baseFemalePath =
  getArgValue('--base-female') ?? process.env.GALLERY_BASE_FEMALE ?? defaultBaseFemale;

const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
if (!apiKey) {
  console.error(
    'Missing API key. Set API_KEY or GEMINI_API_KEY in your env before running this script.',
  );
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

const CSV_HEADERS = ['id', 'gender', 'title', 'category', 'tier', 'thumbnailUrl', 'prompt'];
const OUTPUT_ROOT = path.join(projectRoot, 'Galllery');

const pickMimeType = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.jpeg' || ext === '.jpg') return 'image/jpeg';
  return 'application/octet-stream';
};

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 72) || crypto.randomBytes(4).toString('hex');

const quoteCsv = (value) => {
  const text = `${value ?? ''}`;
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const ensureBaseImage = async (filePath, label) => {
  try {
    const buffer = await fs.readFile(filePath);
    return {
      data: buffer.toString('base64'),
      mimeType: pickMimeType(filePath),
    };
  } catch (error) {
    throw new Error(`Base ${label} image missing at ${filePath}. Add one or pass --base-${label}.`);
  }
};

const loadSeeds = async () => {
  try {
    const raw = await fs.readFile(seedPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Seed file must contain an array of items.');
    }
    return parsed
      .map((item) => ({
        ...item,
        gender: (item.gender ?? '').toLowerCase().startsWith('m') ? 'men' : 'women',
      }))
      .filter((item) => item.prompt && item.title);
  } catch (error) {
    console.error(`Could not read seeds from ${seedPath}: ${error.message}`);
    return [];
  }
};

const maybeShuffle = (items) => {
  if (!shuffleSeeds) return items;
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const writeCsv = async (rows) => {
  const header = CSV_HEADERS.join(',');
  const body = rows
    .map((row) => CSV_HEADERS.map((key) => quoteCsv(row[key])).join(','))
    .join('\n');
  await fs.writeFile(csvOutputPath, `${header}\n${body}\n`, 'utf8');
};

const fileExists = async (filePath) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

const generateImage = async (seed, baseImages) => {
  const base =
    seed.gender === 'men'
      ? baseImages.men ?? baseImages.women
      : baseImages.women ?? baseImages.men;
  if (!base) {
    throw new Error('No base image loaded.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: base.data, mimeType: base.mimeType } },
        { text: seed.prompt },
      ],
    },
    config: { responseModalities: [Modality.IMAGE, Modality.TEXT] },
  });

  const inline = response?.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data);
  if (!inline?.inlineData?.data) {
    throw new Error('AI did not return an image.');
  }

  const slug = seed.id ? slugify(seed.id) : slugify(seed.title);
  const filename = `${slug}.webp`;
  const folder = path.join(OUTPUT_ROOT, seed.gender === 'men' ? 'men' : 'women');
  await fs.mkdir(folder, { recursive: true });
  const outputPath = path.join(folder, filename);
  const fileAlreadyThere = await fileExists(outputPath);
  if (fileAlreadyThere && !overwriteExisting) {
    return {
      ...seed,
      thumbnailUrl: `gallery/${seed.gender}/${filename}`,
      _skipped: true,
    };
  }

  await fs.writeFile(outputPath, Buffer.from(inline.inlineData.data, 'base64'));
  return {
    ...seed,
    thumbnailUrl: `gallery/${seed.gender}/${filename}`,
  };
};

const main = async () => {
  const seeds = await loadSeeds();
  if (!seeds.length) {
    console.error('No seeds to process. Add entries to scripts/gallery-seed.json first.');
    process.exit(1);
  }

  const orderedSeeds = limit ? maybeShuffle(seeds).slice(0, limit) : maybeShuffle(seeds);

  const baseImages = {
    men: await ensureBaseImage(baseMalePath, 'male'),
    women: await ensureBaseImage(baseFemalePath, 'female'),
  };

  const results = [];
  for (const seed of orderedSeeds) {
    process.stdout.write(`→ Generating ${seed.title} (${seed.gender})... `);
    try {
      const result = await generateImage(seed, baseImages);
      results.push(result);
      if (result._skipped) {
        process.stdout.write('already exists, skipped\n');
      } else {
        process.stdout.write('done\n');
      }
    } catch (error) {
      process.stdout.write('failed\n');
      console.error(`   ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (!results.length) {
    console.error('No images were generated.');
    process.exit(1);
  }

  await writeCsv(results);
  console.log(`\nWrote ${results.length} rows to ${csvOutputPath}`);
  console.log(
    'Copy/paste the rows you want into Galllery/gallery.csv or point the app to the generated CSV.',
  );
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

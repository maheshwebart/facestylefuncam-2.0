import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const CSV_HEADERS = ['PathFolder', 'Gender', 'HairstyleName', 'FireflyPrompt', 'Filename'];
const CSV_PATH = path.join(projectRoot, 'Hair-styles', 'CSV', 'Hair-styles_with_filenames.csv');
const HAIRSTYLE_ROOT = path.join(projectRoot, 'Hair-styles');

const CSV_SPECIAL_CHARS = /[",\n]/;

const quoteCsvValue = (value) => {
  const stringValue = value ?? '';
  if (stringValue === '' || !CSV_SPECIAL_CHARS.test(stringValue)) {
    return stringValue;
  }
  return `"${stringValue.replace(/"/g, '""')}"`;
};

const parseCsv = (text) => {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (!lines.length) {
    return [];
  }

  const headers = lines[0].split(',').map((header) => header.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cells = [];
    const line = lines[i];
    let buffer = '';
    let inQuotes = false;

    for (let j = 0; j < line.length; j += 1) {
      const char = line[j];
      if (char === '"') {
        if (inQuotes && j + 1 < line.length && line[j + 1] === '"') {
          buffer += '"';
          j += 1;
        } else {
          inQuotes = !inQuotes;
        }
        continue;
      }

      if (char === ',' && !inQuotes) {
        cells.push(buffer.trim());
        buffer = '';
        continue;
      }

      buffer += char;
    }

    cells.push(buffer.trim());
    const row = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? '';
    });
    rows.push(row);
  }

  return rows;
};

const stringifyCsv = (rows) => {
  const headerLine = CSV_HEADERS.join(',');
  const bodyLines = rows.map((row) =>
    CSV_HEADERS.map((header) => quoteCsvValue(row[header])).join(',')
  );
  return [headerLine, ...bodyLines].join('\n');
};

const walkImages = async (dir) => {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const result = [];

  for (const entry of entries) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await walkImages(entryPath)));
    } else if (/\.(png|jpe?g|webp)$/i.test(entry.name)) {
      const relative = path.relative(projectRoot, entryPath).replace(/\\/g, '/');
      result.push(relative);
    }
  }

  return result;
};

const normaliseFilename = (value) => value.replace(/\\/g, '/').trim();

const sanitize = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const splitWords = (value) => sanitize(value).split(' ').filter(Boolean);

const evaluateFileForRow = (row, filePath) => {
  const base = sanitize(path.basename(filePath, path.extname(filePath)));
  const styleWords = splitWords(row.HairstyleName || '');
  const promptWords = splitWords(row.FireflyPrompt || '').slice(0, 12);

  const styleMatches = styleWords.filter((word) => word && base.includes(word));
  const promptMatches = promptWords.filter((word) => word && base.includes(word));
  const primaryMatch = styleWords.length > 0 && base.includes(styleWords[0]);

  const score = styleMatches.length * 20 + promptMatches.length * 2;

  return {
    score,
    styleMatchCount: styleMatches.length,
    primaryMatch,
    promptMatchCount: promptMatches.length,
  };
};

const getFolderKey = (relativePath) => {
  const normalized = normaliseFilename(relativePath);
  const idx = normalized.lastIndexOf('/');
  if (idx === -1) {
    return '';
  }
  return normalized.substring(0, idx + 1);
};

const sortFiles = (files) => {
  const numberRegex = /\/([0-9]+)[^/]*$/;
  return [...files].sort((a, b) => {
    const matchA = a.match(numberRegex);
    const matchB = b.match(numberRegex);
    const numA = matchA ? parseInt(matchA[1], 10) : Number.POSITIVE_INFINITY;
    const numB = matchB ? parseInt(matchB[1], 10) : Number.POSITIVE_INFINITY;
    if (numA !== numB) {
      return numA - numB;
    }
    return a.localeCompare(b);
  });
};

const assignFilesToRows = (rows, filesByFolder) => {
  const assignedImages = new Set();
  const removals = new Set();

  const folderToRowIndices = new Map();
  rows.forEach((row, index) => {
    const normalizedFolder = normaliseFilename(row.PathFolder || '');
    const folderKey = normalizedFolder.endsWith('/')
      ? normalizedFolder
      : `${normalizedFolder.replace(/\/?$/, '/')}`;
    if (!folderToRowIndices.has(folderKey)) {
      folderToRowIndices.set(folderKey, []);
    }
    folderToRowIndices.get(folderKey).push(index);
  });

  folderToRowIndices.forEach((rowIndices, folderKey) => {
    const files = sortFiles(filesByFolder.get(folderKey) || []);
    if (!files.length) {
      rowIndices.forEach((rowIndex) => removals.add(rowIndex));
      return;
    }

    const used = new Set();

    const pickFile = (row, allowReuse = false) => {
      let bestFile = null;
      let bestEvaluation = null;

      for (const file of files) {
        if (!allowReuse && used.has(file)) {
          continue;
        }
        const evaluation = evaluateFileForRow(row, file);
        if (!bestEvaluation) {
          bestEvaluation = evaluation;
          bestFile = file;
          continue;
        }

        const {
          styleMatchCount: bestStyleMatches,
          primaryMatch: bestPrimary,
          score: bestScore,
          promptMatchCount: bestPrompt,
        } = bestEvaluation;
        const {
          styleMatchCount,
          primaryMatch,
          score,
          promptMatchCount,
        } = evaluation;

        if (styleMatchCount > bestStyleMatches) {
          bestEvaluation = evaluation;
          bestFile = file;
          continue;
        }

        if (styleMatchCount === bestStyleMatches) {
          if (primaryMatch && !bestPrimary) {
            bestEvaluation = evaluation;
            bestFile = file;
            continue;
          }
          if (styleMatchCount === 0 && primaryMatch === bestPrimary) {
            if (score > bestScore) {
              bestEvaluation = evaluation;
              bestFile = file;
              continue;
            }
            if (score === bestScore && promptMatchCount > bestPrompt) {
              bestEvaluation = evaluation;
              bestFile = file;
              continue;
            }
          }
          if (primaryMatch === bestPrimary && styleMatchCount > 0) {
            if (score > bestScore) {
              bestEvaluation = evaluation;
              bestFile = file;
              continue;
            }
            if (score === bestScore && promptMatchCount > bestPrompt) {
              bestEvaluation = evaluation;
              bestFile = file;
              continue;
            }
          }
        }
      }

      if (!bestFile && !allowReuse) {
        return pickFile(row, true);
      }

      if (bestFile && !allowReuse) {
        used.add(bestFile);
      }

      return bestFile;
    };

    rowIndices.forEach((rowIndex) => {
      const row = rows[rowIndex];
      const assigned = pickFile(row);
      if (assigned) {
        row.Filename = assigned;
        row.PathFolder = getFolderKey(assigned).replace(/\//g, '\\');
        assignedImages.add(assigned);
      } else {
        removals.add(rowIndex);
      }
    });
  });

  const remainingRows = rows.filter((_, index) => !removals.has(index));
  return { rows: remainingRows, assignedImages };
};

const main = async () => {
  const csvExists = await fs
    .access(CSV_PATH)
    .then(() => true)
    .catch(() => false);

  const csvText = csvExists ? await fs.readFile(CSV_PATH, 'utf-8') : CSV_HEADERS.join(',') + '\n';
  let rows = parseCsv(csvText);

  rows = rows.filter((row) => {
    const prompt = (row.FireflyPrompt || '').trim();
    return prompt && !prompt.toUpperCase().startsWith('TODO:');
  });

  const allImages = await walkImages(HAIRSTYLE_ROOT);
  const imageSet = new Set(allImages.map(normaliseFilename));
  const filesByFolder = new Map();

  allImages.forEach((image) => {
    const folderKey = getFolderKey(image);
    if (!filesByFolder.has(folderKey)) {
      filesByFolder.set(folderKey, new Set());
    }
    filesByFolder.get(folderKey).add(image);
  });

  filesByFolder.forEach((value, key, map) => {
    map.set(key, Array.from(value));
  });

  const { rows: updatedRows, assignedImages } = assignFilesToRows(rows, filesByFolder);

  const unusedImages = allImages.filter((image) => !assignedImages.has(image));

  updatedRows.sort((a, b) => a.HairstyleName.localeCompare(b.HairstyleName));

  await fs.writeFile(CSV_PATH, stringifyCsv(updatedRows), 'utf-8');

  console.log(`Synced ${updatedRows.length} preset entries.`);

  const missingEntries = updatedRows.filter(
    (row) => !imageSet.has(normaliseFilename(row.Filename || ''))
  );

  if (missingEntries.length) {
    console.warn('Some presets reference images that no longer exist:');
    missingEntries.forEach((row) =>
      console.warn(`  - ${row.HairstyleName}: ${row.Filename}`)
    );
  }

  if (unusedImages.length) {
    console.warn('Images without CSV entries:');
    unusedImages.forEach((image) => console.warn(`  • ${image}`));
    console.warn('Add rows to the CSV for the images above if you want them to appear.');
  } else {
    console.log('All hairstyle images are linked in the CSV.');
  }
};

main().catch((error) => {
  console.error('Failed to sync presets:', error);
  process.exitCode = 1;
});

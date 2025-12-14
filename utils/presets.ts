export type PresetGender = 'Male' | 'Female';

export interface PresetDefinition {
  id: string;
  name: string;
  gender: PresetGender;
  prompt: string;
  imagePath: string;
  imageUrl: string | null;
}

const normalizePath = (input: string): string => {
  return input.replace(/\\/g, '/').replace(/^\.\//, '').trim();
};

const parseCsvLine = (line: string): string[] => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i += 1;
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

export const parsePresetCsv = (csv: string): PresetDefinition[] => {
  const rows = csv.split(/\r?\n/).map((row) => row.trim()).filter(Boolean);
  if (rows.length <= 1) {
    return [];
  }

  const headers = parseCsvLine(rows[0]);
  const result: PresetDefinition[] = [];

  for (let index = 1; index < rows.length; index += 1) {
    const values = parseCsvLine(rows[index]);
    if (values.length !== headers.length) {
      continue;
    }

    const record = headers.reduce<Record<string, string>>((acc, header, cellIndex) => {
      acc[header] = values[cellIndex] ?? '';
      return acc;
    }, {});

    const gender: PresetGender = (record.Gender || '').toLowerCase() === 'male' ? 'Male' : 'Female';
    const name = record.HairstyleName?.trim();
    const promptSource = record.Prompt ?? record.prompt ?? record.FireflyPrompt ?? '';
    const prompt = promptSource.trim();
    const filename = record.Filename?.trim();

    if (!name || !prompt || !filename) {
      continue;
    }

    const normalizedPath = normalizePath(filename);
    result.push({
      id: `${gender}-${name.replace(/\s+/g, '-').toLowerCase()}-${index}`,
      name,
      gender,
      prompt,
      imagePath: normalizedPath,
      imageUrl: null,
    });
  }

  return result;
};

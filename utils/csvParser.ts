export type CsvRecord = Record<string, string>;

interface ParseCsvOptions {
    source?: string;
}

export const parseCsv = (raw: string, options: ParseCsvOptions = {}): CsvRecord[] => {
    const normalized = raw.trim().replace(/\r\n/g, '\n');
    if (!normalized) {
        return [];
    }

    const rows: string[][] = [];
    let currentCell = '';
    let currentRow: string[] = [];
    let inQuotes = false;

    const pushCell = () => {
        currentRow.push(currentCell);
        currentCell = '';
    };

    const pushRow = () => {
        if (currentRow.some(cell => cell.trim().length > 0)) {
            rows.push(currentRow);
        }
        currentRow = [];
    };

    for (let i = 0; i < normalized.length; i += 1) {
        const char = normalized[i];

        if (char === '"') {
            const nextChar = normalized[i + 1];
            if (inQuotes && nextChar === '"') {
                currentCell += '"';
                i += 1;
            } else {
                inQuotes = !inQuotes;
            }
            continue;
        }

        if (char === ',' && !inQuotes) {
            pushCell();
            continue;
        }

        if (char === '\n' && !inQuotes) {
            pushCell();
            pushRow();
            continue;
        }

        currentCell += char;
    }

    if (inQuotes) {
        console.warn(`${options.source ?? 'csv-parser'}: detected unmatched quote in CSV data.`);
    }

    pushCell();
    pushRow();

    if (rows.length === 0) {
        return [];
    }

    const [rawHeaders, ...rawRows] = rows;
    const headers = rawHeaders.map(header => header.trim());

    return rawRows.map(row => {
        const record: CsvRecord = {};
        headers.forEach((header, index) => {
            record[header] = (row[index] ?? '').trim();
        });
        return record;
    });
};

// Turns pasted text into numbers. Data arrives from Excel, SPSS, Word tables
// and hand typing, with either decimal commas (Turkish) or decimal points.

export interface ParsedNumbers {
  values: number[];
  /** Tokens that could not be read as numbers. */
  invalid: string[];
}

const ODD_SPACES = /[   ]/g;
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

function toNumber(token: string, commaDecimal: boolean): number {
  let t = token.trim().replace(/−/g, "-").replace(/%$/, "");
  if (t === "") return NaN;
  if (commaDecimal) {
    // 1.234,56 → 1234.56
    if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "");
    t = t.replace(",", ".");
  } else if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) {
    // 1,234.56 → 1234.56
    t = t.replace(/,/g, "");
  }
  return NUMBER.test(t) ? Number(t) : NaN;
}

/** Reads one number typed into a single field; a comma counts as the decimal mark. */
export function parseNumber(text: string): number {
  const t = text.replace(ODD_SPACES, " ").trim();
  if (t === "") return NaN;
  const commaDecimal =
    t.includes(",") && (!t.includes(".") || t.lastIndexOf(",") > t.lastIndexOf("."));
  return toNumber(t, commaDecimal);
}

/**
 * Decides whether commas are decimal marks or separators.
 * "3,5 4,2 5,1" → decimals; "3, 5, 7" and "3,5,7" → separators.
 */
function commaIsDecimal(tokens: string[]): boolean {
  const withComma = tokens.filter((t) => t.includes(","));
  if (withComma.length === 0) return false;
  const thousandsStyle = withComma.some((t) => t.includes("."));
  if (thousandsStyle) {
    return withComma.every((t) => !t.includes(".") || t.lastIndexOf(",") > t.lastIndexOf("."));
  }
  const oneInnerComma = withComma.every((t) => /^[+\-−]?\d*,\d+$/.test(t));
  const pointDecimals = tokens.some((t) => !t.includes(",") && /\d\.\d/.test(t));
  return oneInnerComma && tokens.length > 1 && !pointDecimals;
}

export function parseNumbers(text: string): ParsedNumbers {
  const raw = text.replace(ODD_SPACES, " ").trim();
  if (!raw) return { values: [], invalid: [] };

  let tokens = raw.split(/[\s;]+/).filter(Boolean);
  const decimalComma = commaIsDecimal(tokens);
  if (!decimalComma) {
    tokens = tokens.flatMap((t) => t.split(",")).filter(Boolean);
  }

  const values: number[] = [];
  const invalid: string[] = [];
  for (const token of tokens) {
    const n = toNumber(token, decimalComma);
    if (Number.isFinite(n)) values.push(n);
    else invalid.push(token);
  }
  return { values, invalid };
}

export interface ParsedTable {
  /** Column names from the first row, or empty when the data has no header. */
  headers: string[];
  /** One array per column; with `listwise` all have equal length. */
  columns: number[][];
  /** Data rows that were read (header excluded). */
  rowCount: number;
  /** Rows dropped because a cell was empty or not a number (listwise only). */
  skippedRows: number;
}

function detectDelimiter(lines: string[]): RegExp {
  if (lines.some((l) => l.includes("\t"))) return /\t/;
  if (lines.some((l) => l.includes(";"))) return /;/;
  if (lines.some((l) => /\S\s+\S/.test(l.trim()))) return /\s+/;
  return /,/;
}

/**
 * Reads a pasted table (columns = variables or groups, rows = cases).
 * `listwise: true` keeps only complete rows, which paired and multivariate
 * analyses need; `false` keeps every valid cell so columns may differ in
 * length, which suits independent groups.
 */
export function parseTable(text: string, options: { listwise: boolean }): ParsedTable {
  const lines = text
    .replace(ODD_SPACES, " ")
    .split(/\r?\n/)
    .filter((l) => l.trim() !== "");
  if (lines.length === 0) return { headers: [], columns: [], rowCount: 0, skippedRows: 0 };

  const delimiter = detectDelimiter(lines);
  const commaDecimal = delimiter.source !== ",";
  const split = (line: string) =>
    (delimiter.source === "\\s+" ? line.trim() : line).split(delimiter).map((c) => c.trim());

  let rows = lines.map(split);
  let headers: string[] = [];
  const first = rows[0];
  const firstIsHeader = first.some((c) => c !== "" && !Number.isFinite(toNumber(c, commaDecimal)));
  if (firstIsHeader) {
    headers = first;
    rows = rows.slice(1);
  }

  const width = Math.max(headers.length, ...rows.map((r) => r.length), 0);
  const columns: number[][] = Array.from({ length: width }, () => []);
  let skippedRows = 0;
  let rowCount = 0;

  for (const row of rows) {
    const nums = Array.from({ length: width }, (_, i) => toNumber(row[i] ?? "", commaDecimal));
    if (options.listwise) {
      if (nums.every(Number.isFinite)) {
        nums.forEach((n, i) => columns[i].push(n));
        rowCount += 1;
      } else {
        skippedRows += 1;
      }
    } else {
      let any = false;
      nums.forEach((n, i) => {
        if (Number.isFinite(n)) {
          columns[i].push(n);
          any = true;
        }
      });
      if (any) rowCount += 1;
    }
  }

  return { headers, columns, rowCount, skippedRows };
}

/**
 * Parses page selections such as "1-3, 5, 8-" into groups of zero-based page
 * indexes, one group per comma-separated part, so a split can turn each
 * range into its own file. Spaces may surround the dash ("1 - 3"), and an
 * open range runs to the first or the last page ("-3", "8-"). A reversed
 * range ("5-2") is rejected rather than guessed. Returns null when the text
 * is not a valid selection.
 */
export function parsePageGroups(text: string, pageCount: number): number[][] | null {
  const parts = text
    .split(/[,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  const groups: number[][] = [];
  for (const part of parts) {
    const range = /^(\d+)?\s*[-–—]\s*(\d+)?$/.exec(part);
    let start: number;
    let end: number;
    if (range && (range[1] || range[2])) {
      start = range[1] ? Number(range[1]) : 1;
      end = range[2] ? Number(range[2]) : pageCount;
    } else if (/^\d+$/.test(part)) {
      start = end = Number(part);
    } else {
      return null;
    }
    if (start < 1 || end > pageCount || start > end) return null;
    const group: number[] = [];
    for (let p = start; p <= end; p += 1) group.push(p - 1);
    groups.push(group);
  }
  return groups;
}

/**
 * The same selection as one list of zero-based page indexes. Order is kept
 * and duplicates stay, so "3, 1, 1" means exactly that.
 */
export function parsePageRanges(text: string, pageCount: number): number[] | null {
  return parsePageGroups(text, pageCount)?.flat() ?? null;
}

/** Writes zero-based page indexes back as a compact selection: [0,1,2,4] → "1-3, 5". */
export function formatPageRanges(pages: readonly number[]): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j += 1;
    parts.push(j > i ? `${sorted[i] + 1}-${sorted[j] + 1}` : `${sorted[i] + 1}`);
    i = j + 1;
  }
  return parts.join(", ");
}

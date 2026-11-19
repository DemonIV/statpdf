// Rebuilding readable text from a PDF's positioned text runs: lines,
// paragraphs and headings. A PDF only stores where each piece of text is
// drawn; this recovers the structure from positions and font sizes. It
// works on plain data, so it is tested with pdf.js output in Node and runs
// unchanged in the browser.

export interface TextRun {
  text: string;
  /** Left edge and baseline in view coordinates (points, y pointing down). */
  x: number;
  y: number;
  width: number;
  /** Font size in points. */
  size: number;
  bold: boolean;
  italic: boolean;
}

export interface PageRuns {
  width: number;
  height: number;
  runs: TextRun[];
}

export interface Segment {
  text: string;
  bold: boolean;
  italic: boolean;
}

export type Block =
  | { kind: "heading"; level: 1 | 2 | 3; segments: Segment[]; pageBreakBefore: boolean }
  | { kind: "paragraph"; segments: Segment[]; pageBreakBefore: boolean };

interface Line {
  y: number;
  x0: number;
  x1: number;
  size: number;
  segments: Segment[];
  text: string;
}

// ── From pdf.js ──────────────────────────────────────────────────────────

/** The subset of a pdf.js text item that is used here. */
export interface PdfJsTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
  fontName: string;
}

/** Bold and italic from a font's PostScript name, e.g. "ABCDEF+TimesNewRomanPS-BoldItalicMT". */
export function fontStyle(fontName: string | undefined): { bold: boolean; italic: boolean } {
  const base = (fontName ?? "").replace(/^[A-Z]{6}\+/, "");
  return { bold: /bold|black|heavy|semibold|demi/i.test(base), italic: /italic|oblique|-it$|-ital/i.test(base) };
}

/**
 * pdf.js text items → runs in view coordinates. `viewport` is the page's
 * viewport transform at scale 1; `styleOf` names the real font of a pdf.js
 * font id (pdf.js only reports a generic family in its text content).
 */
export function toRuns(
  items: readonly unknown[],
  viewport: { transform: number[]; width: number; height: number },
  styleOf: (fontName: string) => { bold: boolean; italic: boolean },
): PageRuns {
  const [a, b, c, d, e, f] = viewport.transform;
  const runs: TextRun[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== "object" || !("str" in raw)) continue;
    const item = raw as PdfJsTextItem;
    if (!item.str) continue;
    const [ia, ib, ic, id, ie, iff] = item.transform;
    // Text direction in view space; only horizontal text is kept.
    const dx = a * ia + c * ib;
    const dy = b * ia + d * ib;
    if (Math.abs(dy) > Math.abs(dx) * 0.2) continue;
    const size = Math.hypot(ic, id) || Math.hypot(ia, ib);
    const x = a * ie + c * iff + e;
    const y = b * ie + d * iff + f;
    const scale = Math.hypot(a, b);
    runs.push({ text: item.str, x, y, width: item.width * scale, size: size * scale, ...styleOf(item.fontName) });
  }
  return { width: viewport.width, height: viewport.height, runs };
}

// ── Lines ────────────────────────────────────────────────────────────────

const isSpace = (s: string) => /^\s*$/.test(s);

function sameStyle(a: Segment, b: { bold: boolean; italic: boolean }) {
  return a.bold === b.bold && a.italic === b.italic;
}

/** Groups runs into lines in content order, which follows the reading order in most documents. */
export function buildLines(page: PageRuns): Line[] {
  const lines: Line[] = [];
  let current: (Line & { end: number }) | null = null;
  for (const run of page.runs) {
    const tolerance = Math.max(1, 0.45 * Math.min(run.size, current?.size ?? run.size));
    const sameLine = current && Math.abs(run.y - current.y) <= tolerance && run.x > current.x0 - 1 && run.x >= current.end - 2 * run.size;
    if (!current || !sameLine) {
      if (current) lines.push(current);
      if (isSpace(run.text)) {
        current = null;
        continue;
      }
      current = { y: run.y, x0: run.x, x1: run.x + run.width, end: run.x + run.width, size: run.size, segments: [], text: "" };
    }
    const line: Line & { end: number } = current;
    const gap = run.x - line.end;
    const last = line.segments[line.segments.length - 1];
    const needsSpace = last && gap > 0.18 * run.size && !/\s$/.test(last.text) && !/^\s/.test(run.text);
    const text = (needsSpace ? " " : "") + run.text;
    if (last && (sameStyle(last, run) || isSpace(run.text))) last.text += text;
    else line.segments.push({ text, bold: run.bold, italic: run.italic });
    line.end = Math.max(line.end, run.x + run.width);
    line.x1 = Math.max(line.x1, run.x + run.width);
    if (!isSpace(run.text)) line.size = Math.max(line.size, run.size);
  }
  if (current) lines.push(current);
  for (const line of lines) {
    line.segments = line.segments.map((s) => ({ ...s, text: s.text.replace(/\s+/g, " ") })).filter((s) => s.text.length > 0);
    if (line.segments.length > 0) {
      line.segments[0].text = line.segments[0].text.replace(/^\s+/, "");
      const tail = line.segments[line.segments.length - 1];
      tail.text = tail.text.replace(/\s+$/, "");
    }
    line.text = line.segments.map((s) => s.text).join("");
  }
  return lines.filter((l) => l.text.length > 0);
}

// ── Paragraphs ───────────────────────────────────────────────────────────

const round = (v: number) => Math.round(v * 2) / 2;

/** The size most of the text is set in, weighted by characters. */
function bodySize(lines: Line[]): number {
  const weight = new Map<number, number>();
  for (const line of lines) weight.set(round(line.size), (weight.get(round(line.size)) ?? 0) + line.text.length);
  let best = 0;
  let bestWeight = -1;
  for (const [size, w] of weight) {
    if (w > bestWeight) {
      best = size;
      bestWeight = w;
    }
  }
  return best || 11;
}

function median(values: number[], fallback: number): number {
  if (values.length === 0) return fallback;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

const PAGE_NUMBER = /^(?:[-–—]\s*)?(?:(?:sayfa|page|s\.|p\.)\s*)?(?:\d{1,4}|[ivxlcdm]{1,8})(?:\s*(?:\/|of|\/\s*)\s*\d{1,4})?(?:\s*[-–—])?$/i;

/** A line that is only a page number, in the top or bottom margin. */
function isPageNumber(line: Line, page: PageRuns): boolean {
  const margin = page.height * 0.08;
  return (line.y < margin || line.y > page.height - margin) && PAGE_NUMBER.test(line.text.trim());
}

function joinLines(a: Segment[], b: Segment[]): Segment[] {
  const out = a.map((s) => ({ ...s }));
  const last = out[out.length - 1];
  const next = b.map((s) => ({ ...s }));
  if (!last || next.length === 0) return [...out, ...next];
  // "istatis-" + "tik" → "istatistik"; keep real hyphens ("Kahraman-Maraş").
  const hyphen = /[\p{L}]-$/u.test(last.text) && /^\p{Ll}/u.test(next[0].text);
  if (hyphen) last.text = last.text.slice(0, -1);
  else last.text += " ";
  if (sameStyle(last, next[0])) {
    last.text += next[0].text;
    next.shift();
  }
  return [...out, ...next];
}

export interface BlockOptions {
  /** Leave out lines that are only a page number in the top or bottom margin. */
  dropPageNumbers?: boolean;
}

/** Paragraphs and headings across all pages, with a page break before each page's first block. */
export function buildBlocks(pages: PageRuns[], options: BlockOptions = {}): Block[] {
  const perPage = pages.map((page) => buildLines(page).filter((line) => !(options.dropPageNumbers && isPageNumber(line, page))));
  const all = perPage.flat();
  if (all.length === 0) return [];
  const body = bodySize(all);
  const bodyLines = all.filter((l) => Math.abs(l.size - body) <= body * 0.1);
  const gaps: number[] = [];
  const widths = bodyLines.map((l) => l.x1 - l.x0);
  for (const lines of perPage) {
    for (let i = 1; i < lines.length; i += 1) {
      const gap = lines[i].y - lines[i - 1].y;
      if (gap > 0 && gap < body * 3 && Math.abs(lines[i].size - body) <= body * 0.1) gaps.push(gap);
    }
  }
  const lineGap = median(gaps, body * 1.2);
  const fullWidth = median(widths, 0) || Math.max(...all.map((l) => l.x1 - l.x0));
  const left = median(bodyLines.map((l) => l.x0), 0);

  type Draft = { lines: Line[]; size: number; pageBreakBefore: boolean };
  const drafts: Draft[] = [];
  perPage.forEach((lines, p) => {
    let draft: Draft | null = null;
    lines.forEach((line, i) => {
      const prev = lines[i - 1];
      let fresh = !draft || !prev;
      if (draft && prev) {
        const gap = line.y - prev.y;
        const sizeChange = Math.abs(line.size - draft.size) > draft.size * 0.1;
        const blank = gap > lineGap * 1.45 || gap < 0;
        const endedShort = /[.!?:;]["'”’)]?$/.test(prev.text) && prev.x1 - prev.x0 < fullWidth * 0.85;
        const indented = line.x0 > left + line.size * 1.2 && prev.x0 <= left + line.size * 0.5;
        fresh = sizeChange || blank || endedShort || indented;
      }
      if (fresh) {
        draft = { lines: [line], size: line.size, pageBreakBefore: p > 0 && i === 0 };
        drafts.push(draft);
      } else {
        draft!.lines.push(line);
      }
    });
  });

  const headingSizes = [...new Set(drafts.filter((d) => d.size >= body * 1.15).map((d) => round(d.size)))].sort((a, b) => b - a);
  return drafts.map((draft) => {
    const segments = draft.lines.slice(1).reduce((acc, line) => joinLines(acc, line.segments), draft.lines[0].segments.map((s) => ({ ...s })));
    const text = segments.map((s) => s.text).join("");
    const short = text.length <= 200 && draft.lines.length <= 3;
    const rank = headingSizes.indexOf(round(draft.size));
    const allBold = segments.every((s) => s.bold || !s.text.trim());
    let level: number | null = null;
    if (short && rank >= 0) level = rank + 1;
    else if (allBold && text.length <= 120 && draft.lines.length <= 2 && !/[.:;,]$/.test(text)) level = headingSizes.length + 1;
    if (level !== null) {
      return { kind: "heading", level: Math.min(3, level) as 1 | 2 | 3, segments, pageBreakBefore: draft.pageBreakBefore };
    }
    return { kind: "paragraph", segments, pageBreakBefore: draft.pageBreakBefore };
  });
}

/** One page as plain text: lines as they are, a blank line between paragraphs. */
export function pageText(page: PageRuns): string {
  const blocks = buildBlocks([page]);
  return blocks.map((b) => b.segments.map((s) => s.text).join("")).join("\n\n");
}

/** Lines exactly as laid out, without paragraph joining: closer to the page, for tables. */
export function pageLinesText(page: PageRuns): string {
  return buildLines(page)
    .map((l) => l.text)
    .join("\n");
}

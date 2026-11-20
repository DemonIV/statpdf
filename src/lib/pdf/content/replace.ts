import { PDFDict, PDFName, PDFRef, type PDFFont, type PDFPage } from "@cantoo/pdf-lib";
import { fontFile, type FontSet } from "../fonts";
import type { PdfFont } from "./font";
import { formatNumber, formatOperand } from "./lexer";
import { readPageText, sameFace, type PageText, type RunGlyph, type TextOp, type TextRun } from "./runs";

// Rewrites runs of existing text in a page's content stream.
//
// Only what changed is redrawn: the text the old and new versions share at
// the start stays as it was, the changed middle is removed and the new
// middle drawn in its place, and the shared end keeps its own glyphs and
// spacing, moved along by however much the middle grew or shrank. Removed
// glyphs become TJ adjustments of the same width, so everything after them
// on the page stays exactly where it was.
//
// New text is written with the run's own font. Some producers (Word, cairo)
// embed a font twice, once per encoding, and switch copies letter by letter;
// new text does the same, so a letter missing from one copy comes from the
// other and the line keeps its look. A word no copy can draw is written with
// Arimo or Tinos at the same size, colour and position.

export interface RunEdit {
  /** Index of the run on its page, as readPageText numbers them. */
  run: number;
  /** The run's text when it was chosen; a mismatch means a different file. */
  original: string;
  text: string;
}

export interface ReplaceOutcome {
  /** Runs that needed the substitute font for some of their words. */
  substituted: number[];
  /** Characters no available font could draw; they were left out. */
  missing: string[];
}

export class TextEditError extends Error {
  constructor(readonly reason: "unreadable" | "changed" | "not-editable") {
    super(`Text cannot be replaced: ${reason}`);
  }
}

const N = (name: string) => PDFName.of(name);
const keyOf = (g: { op: number; element: number; glyph: number }) => `${g.op}:${g.element}:${g.glyph}`;
const ascii = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);

interface Segment {
  /** Resource name of the font to switch to; null for the run's own font. */
  font: string | null;
  /** Written with Arimo or Tinos rather than a font of the document. */
  substitute: boolean;
  /** Codes to show, and TJ adjustments (spaces the run's font has no glyph for). */
  pieces: (Uint8Array | number)[];
  /** Width in em of the operation's font size. */
  advance: number;
}

interface Plan {
  run: TextRun;
  anchor: string;
  side: "before" | "after";
  /** Where the new text starts, relative to the pen at the anchor, in em. */
  offset: number;
  segments: Segment[];
  removed: Set<string>;
  /** Glyphs after the change move by this much (em). */
  suffix: Set<string>;
  shift: number;
}

interface Substitute {
  font: PDFFont;
  name: string;
  chars: Set<number>;
}

/** Splits new text into words and the spaces between them. */
const tokens = (text: string) => text.match(/\s+|\S+/g) ?? [];

/**
 * Replaces the text of runs on one page. Runs are found again by reading
 * the page, so the indices are those the editor saw for the same file.
 */
export async function replaceRuns(page: PDFPage, edits: RunEdit[], fonts: FontSet): Promise<ReplaceOutcome> {
  const outcome: ReplaceOutcome = { substituted: [], missing: [] };
  if (edits.length === 0) return outcome;
  // Wrap the content in q/Q now, as pdf-lib would before drawing on the page,
  // so the rewrite keeps the wrapper and later drawing is not thrown off.
  page.node.normalize();
  const text = readPageText(page);
  if (!text) throw new TextEditError("unreadable");

  const substitutes = new Map<string, Substitute>();
  const substitute = async (run: TextRun): Promise<Substitute> => {
    const file = fontFile(run.font.family === "serif" ? "serif" : "sans", run.font.bold);
    let found = substitutes.get(file);
    if (!found) {
      const { font } = await fonts.get(file);
      const name = page.node.newFontDictionary("SPDF", font.ref).decodeText();
      found = { font, name, chars: new Set(font.getCharacterSet()) };
      substitutes.set(file, found);
    }
    return found;
  };

  const plans: Plan[] = [];
  const missing = new Set<string>();
  for (const edit of edits) {
    const run = text.runs[edit.run];
    if (!run || run.text !== edit.original) throw new TextEditError("changed");
    if (!run.editable) throw new TextEditError("not-editable");
    const plan = await planEdit(text, run, edit.text, substitute, missing);
    if (!plan) continue;
    plans.push(plan);
    if (plan.segments.some((s) => s.substitute)) outcome.substituted.push(run.index);
  }
  outcome.missing = [...missing];
  if (plans.length === 0) return outcome;

  const rewritten = rewriteOperations(page, text, plans);
  const { context } = page.doc;
  const parts: Uint8Array[] = [];
  let at = 0;
  for (const [index, operators] of [...rewritten].sort((a, b) => text.ops[a[0]].start - text.ops[b[0]].start)) {
    const op = text.ops[index];
    parts.push(text.content.subarray(at, op.start), ascii(`\n${operators}\n`));
    at = op.end;
  }
  parts.push(text.content.subarray(at));
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  page.node.set(N("Contents"), context.obj([context.register(context.flateStream(bytes))]));
  return outcome;
}

async function planEdit(
  text: PageText,
  run: TextRun,
  wanted: string,
  substitute: (run: TextRun) => Promise<Substitute>,
  missing: Set<string>,
): Promise<Plan | null> {
  const old = run.text;
  const next = wanted.replace(/[\r\n\t]+/g, " ").normalize("NFC");
  if (next === old) return null;

  // The shared start and end, in characters.
  let prefix = 0;
  while (prefix < old.length && prefix < next.length && old[prefix] === next[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < old.length - prefix && suffix < next.length - prefix && old[old.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix += 1;

  // Widen the change to whole units (a glyph can stand for several characters).
  const { units, glyphs } = run;
  const starts: number[] = [];
  let at = 0;
  for (const unit of units) {
    starts.push(at);
    at += unit.text.length;
  }
  let first = units.findIndex((u, i) => starts[i] + u.text.length > prefix);
  if (first < 0) first = units.length;
  let last = -1;
  for (let i = units.length - 1; i >= 0; i -= 1) {
    if (starts[i] < old.length - suffix) {
      last = i;
      break;
    }
  }
  const from = first < units.length ? starts[first] : old.length;
  const to = last >= first ? starts[last] + units[last].text.length : from;
  const middle = next.slice(from, next.length - (old.length - to));
  const tail = Math.max(first, last + 1);

  const start = first < units.length ? units[first].x0 : run.width;
  let anchorUnit = -1;
  for (let i = first - 1; i >= 0; i -= 1) {
    if (units[i].glyph >= 0) {
      anchorUnit = i;
      break;
    }
  }
  const anchorGlyph: RunGlyph = anchorUnit >= 0 ? glyphs[units[anchorUnit].glyph] : glyphs[0];
  const side = anchorUnit >= 0 ? "after" : "before";
  const pen = side === "after" ? anchorGlyph.x1 : anchorGlyph.x0;
  const op = text.textOps.get(anchorGlyph.op)!;

  const siblings = text.fonts.filter(({ font }) => font !== op.font && font.writable && sameFace(font, op.font));
  const segments = await encode(middle, run, op, siblings, substitute, missing);
  const advance = segments.reduce((sum, s) => sum + s.advance, 0);

  const removed = new Set<string>();
  const kept = new Set<string>();
  units.forEach((unit, i) => {
    if (unit.glyph < 0) return;
    const key = keyOf(glyphs[unit.glyph]);
    if (i >= first && i < tail) removed.add(key);
    else if (i >= tail) kept.add(key);
  });
  const shift = tail < units.length ? start + advance - units[tail].x0 : 0;
  return { run, anchor: keyOf(anchorGlyph), side, offset: start - pen, segments, removed, suffix: kept, shift };
}

/**
 * Codes for new text. Each character is written with the operation's font,
 * or with another copy of it on the page; a word that no copy can draw is
 * written whole in the substitute, so it does not mix two typefaces.
 */
async function encode(
  text: string,
  run: TextRun,
  op: TextOp,
  siblings: { name: string; font: PdfFont }[],
  substitute: (run: TextRun) => Promise<Substitute>,
  missing: Set<string>,
): Promise<Segment[]> {
  const size = op.size;
  const copies: { name: string | null; font: PdfFont }[] = [{ name: null, font: op.font }, ...siblings];
  const codeOf = (c: string) => {
    for (const copy of copies) {
      const code = copy.font.codeFor(c);
      if (code) return { name: copy.name, code };
    }
    return null;
  };
  const parts = tokens(text).map((token) => {
    const space = /^\s/.test(token);
    const coded = [...token].map(codeOf);
    return { token, space, coded, own: space || coded.every((c) => c !== null) };
  });

  const segments: Segment[] = [];
  const push = (fontName: string | null, isSubstitute: boolean, pieces: (Uint8Array | number)[], width: number) => {
    const lastSegment = segments[segments.length - 1];
    if (lastSegment && lastSegment.font === fontName) {
      lastSegment.pieces.push(...pieces);
      lastSegment.advance += width;
    } else {
      segments.push({ font: fontName, substitute: isSubstitute, pieces, advance: width });
    }
  };
  const spacing = (wordSpace: boolean) => (size !== 0 ? (op.charSpacing + (wordSpace ? op.wordSpacing : 0)) / size : 0);
  const gap = run.gap ?? 0.25;

  const writeSubstitute = async (token: string) => {
    const sub = await substitute(run);
    const drawable = [...token].filter((c) => {
      const ok = sub.chars.has(c.codePointAt(0)!);
      if (!ok) missing.add(c);
      return ok;
    });
    if (drawable.length === 0) return;
    const value = drawable.join("");
    const bytes = sub.font.encodeText(value).asBytes();
    push(sub.name, true, [bytes], sub.font.widthOfTextAtSize(value, 1) + (bytes.length / 2) * spacing(false));
  };

  for (let i = 0; i < parts.length; i += 1) {
    const { token, space, coded, own } = parts[i];
    // Spaces between two substituted words go with them.
    if (space && i > 0 && i < parts.length - 1 && !parts[i - 1].own && !parts[i + 1].own) {
      await writeSubstitute(token);
      continue;
    }
    if (!own) {
      await writeSubstitute(token);
      continue;
    }
    [...token].forEach((_, k) => {
      const found = coded[k];
      if (found) {
        push(found.name, false, [found.code.bytes], found.code.width + spacing(found.code.wordSpace));
      } else {
        // No copy has a space glyph (common in LaTeX output): leave a gap.
        push(null, false, [-gap * 1000], gap);
      }
    });
  }
  return segments;
}

/** Writes TJ arrays, keeping track of how far the pen is from where the original put it. */
class OperationWriter {
  readonly lines: string[] = [];
  private array: (Uint8Array | number)[] = [];
  /** Pen position minus the original pen position, in em. */
  drift = 0;
  private font: string | null = null;

  constructor(
    private readonly size: number,
    private readonly ownFont: () => string,
  ) {}

  number(value: number): void {
    const last = this.array[this.array.length - 1];
    if (typeof last === "number") this.array[this.array.length - 1] = last + value;
    else this.array.push(value);
  }

  bytes(value: Uint8Array): void {
    const last = this.array[this.array.length - 1];
    if (last instanceof Uint8Array) {
      const joined = new Uint8Array(last.length + value.length);
      joined.set(last);
      joined.set(value, last.length);
      this.array[this.array.length - 1] = joined;
    } else {
      this.array.push(value);
    }
  }

  /** Moves the pen so that it is `target` em from the original position. */
  correct(target: number): void {
    const delta = target - this.drift;
    if (Math.abs(delta) > 1e-7) this.number(-delta * 1000);
    this.drift = target;
  }

  useFont(font: string | null): void {
    if (font === this.font) return;
    this.flush();
    this.lines.push(font === null ? this.ownFont() : `${formatOperand({ kind: "name", value: font })} ${formatNumber(this.size)} Tf`);
    this.font = font;
  }

  flush(): void {
    const items = this.array
      .filter((item) => typeof item !== "number" || Math.abs(item) >= 1e-4)
      .map((item) => (typeof item === "number" ? formatNumber(item) : formatOperand({ kind: "string", bytes: item })));
    if (items.length > 0) this.lines.push(`[${items.join(" ")}] TJ`);
    this.array = [];
  }

  insert(plan: Plan): void {
    this.correct(plan.offset);
    for (const segment of plan.segments) {
      this.useFont(segment.font);
      for (const piece of segment.pieces) {
        if (typeof piece === "number") this.number(piece);
        else this.bytes(piece);
      }
      this.drift += segment.advance;
    }
  }

  finish(): string {
    this.correct(0);
    this.useFont(null);
    this.flush();
    return this.lines.join("\n");
  }
}

function rewriteOperations(page: PDFPage, text: PageText, plans: Plan[]): Map<number, string> {
  const removed = new Set<string>();
  const shifts = new Map<string, number>();
  const before = new Map<string, Plan[]>();
  const after = new Map<string, Plan[]>();
  const touched = new Set<number>();
  for (const plan of plans) {
    for (const key of plan.removed) {
      removed.add(key);
      touched.add(Number(key.split(":")[0]));
    }
    if (Math.abs(plan.shift) > 1e-7) {
      for (const key of plan.suffix) {
        shifts.set(key, plan.shift);
        touched.add(Number(key.split(":")[0]));
      }
    }
    const anchors = plan.side === "before" ? before : after;
    anchors.set(plan.anchor, [...(anchors.get(plan.anchor) ?? []), plan]);
    touched.add(Number(plan.anchor.split(":")[0]));
  }

  const out = new Map<number, string>();
  for (const index of touched) {
    const op = text.textOps.get(index)!;
    let own: string | null = null;
    const ownFont = () => (own ??= `${formatOperand({ kind: "name", value: fontResourceName(page, op) })} ${formatNumber(op.size)} Tf`);
    const writer = new OperationWriter(op.size, ownFont);
    if (op.prelude) writer.lines.push(op.prelude);
    op.elements.forEach((element, e) => {
      if (typeof element === "number") {
        writer.number(element);
        return;
      }
      element.glyphs.forEach((glyph, i) => {
        const key = keyOf({ op: index, element: e, glyph: i });
        for (const plan of before.get(key) ?? []) writer.insert(plan);
        if (removed.has(key)) {
          writer.drift -= element.advances[i];
        } else {
          writer.correct(shifts.get(key) ?? 0);
          writer.useFont(null);
          writer.bytes(element.bytes.subarray(glyph.offset, glyph.offset + glyph.length));
        }
        for (const plan of after.get(key) ?? []) writer.insert(plan);
      });
    });
    out.set(index, writer.finish());
  }
  return out;
}

/** The resource name to switch back to the operation's own font; registers one when an ExtGState set the font. */
function fontResourceName(page: PDFPage, op: TextOp): string {
  if (op.fontName) return op.fontName;
  const ref = op.fontObject instanceof PDFRef ? op.fontObject : op.fontObject instanceof PDFDict ? page.doc.context.register(op.fontObject) : null;
  if (!ref) throw new TextEditError("not-editable");
  return page.node.newFontDictionary("SPDFo", ref).decodeText();
}

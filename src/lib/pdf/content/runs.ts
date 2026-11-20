import { PDFArray, PDFDict, PDFName, PDFStream, type PDFObject, type PDFPage } from "@cantoo/pdf-lib";
import { applyMatrix, compose, invertMatrix, type Matrix } from "../core";
import { PdfFont, nameOf, numberOf, streamBytes, type Glyph } from "./font";
import { formatNumber, isName, isString, parseContent, type Operand, type Operation } from "./lexer";

// Reads a page's text the way a viewer draws it and groups the glyphs into
// runs: stretches of one line in one font, size and colour. A run is what
// the editor lets the user rewrite; each glyph remembers the operation and
// the bytes it came from, so a rewrite can touch only those.

const N = (name: string) => PDFName.of(name);
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** Glyphs further apart than this (in em) start a new run. */
const MAX_GAP = 1;
/** A gap at least this wide (in em) reads as a space. */
const SPACE_GAP = 0.12;
/** How far a glyph may start back over the previous one (kerning, accents). */
const MAX_OVERLAP = 0.6;
/** How far off the line (in em) a glyph may sit and still belong to it. */
const BASELINE_TOLERANCE = 0.1;

export type ColourSpace = "gray" | "rgb" | "cmyk" | "separation" | "other";

export interface Colour {
  space: ColourSpace;
  values: number[];
}

/** One string of a text-showing operation, decoded. */
export interface ShownString {
  bytes: Uint8Array;
  glyphs: Glyph[];
  /** Each glyph's advance in em of the operation's font size (character and word spacing included). */
  advances: number[];
}

/** A text-showing operation (Tj, TJ, ' or ") and the state it ran in. */
export interface TextOp {
  index: number;
  font: PdfFont;
  /** The font's resource name; null when an ExtGState set the font. */
  fontName: string | null;
  /** The font dictionary as the resources hold it (usually a reference). */
  fontObject: PDFObject;
  size: number;
  charSpacing: number;
  wordSpacing: number;
  /** What ' and " do before showing text, as operators. */
  prelude: string;
  /** TJ adjustments stay numbers. */
  elements: (ShownString | number)[];
}

export interface RunGlyph {
  op: number;
  element: number;
  glyph: number;
  /** Start and end along the run's baseline, in em from the run's first glyph. */
  x0: number;
  x1: number;
}

export interface RunUnit {
  text: string;
  /** Index into the run's glyphs, or -1 for a gap read as a space. */
  glyph: number;
  x0: number;
  x1: number;
}

export interface TextRun {
  index: number;
  text: string;
  units: RunUnit[];
  glyphs: RunGlyph[];
  font: PdfFont;
  /** Font size in text space (the Tf operand). */
  size: number;
  /** Maps run space (em; x along the baseline from the first glyph, y up) to user space. */
  matrix: Matrix;
  /** Where the last glyph ends, in em. */
  width: number;
  colour: Colour;
  render: number;
  /** Average width of the gaps read as spaces, in em; null when there are none. */
  gap: number | null;
  editable: boolean;
}

export interface PageText {
  /** The page's content streams joined into one. */
  content: Uint8Array;
  ops: Operation[];
  textOps: Map<number, TextOp>;
  runs: TextRun[];
  /** Every font in the page's resources, by resource name. */
  fonts: { name: string; font: PdfFont }[];
}

/** The page's content streams joined with line breaks, or null when one cannot be decoded. */
export function pageContent(page: PDFPage): Uint8Array | null {
  const contents = page.node.Contents();
  const streams: PDFStream[] = [];
  if (contents instanceof PDFStream) streams.push(contents);
  else if (contents instanceof PDFArray) {
    for (let i = 0; i < contents.size(); i += 1) {
      const stream = contents.lookup(i);
      if (stream instanceof PDFStream) streams.push(stream);
    }
  }
  const parts: Uint8Array[] = [];
  for (const stream of streams) {
    const bytes = streamBytes(stream);
    if (!bytes) return null;
    parts.push(bytes);
  }
  const total = parts.reduce((n, p) => n + p.length + 1, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
    out[at] = 0x0a;
    at += 1;
  }
  return out;
}

interface TextState {
  charSpacing: number;
  wordSpacing: number;
  /** Horizontal scaling as a fraction (Tz 100 = 1). */
  scale: number;
  leading: number;
  font: PdfFont | null;
  fontName: string | null;
  fontObject: PDFObject | null;
  size: number;
  render: number;
  rise: number;
}

interface GraphicsState {
  ctm: Matrix;
  fill: Colour;
  text: TextState;
}

const cloneState = (s: GraphicsState): GraphicsState => ({ ctm: s.ctm, fill: { space: s.fill.space, values: s.fill.values.slice() }, text: { ...s.text } });

const nums = (operands: Operand[]) => operands.filter((o): o is number => typeof o === "number");

const INITIAL: Record<ColourSpace, number[]> = { gray: [0], rgb: [0, 0, 0], cmyk: [0, 0, 0, 1], separation: [1], other: [] };

/** CSS colour of a fill, approximated for spaces other than the device ones. */
export function cssColour({ space, values }: Colour): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (space === "gray" && values.length >= 1) r = g = b = values[0];
  else if (space === "rgb" && values.length >= 3) [r, g, b] = values;
  else if (space === "cmyk" && values.length >= 4) {
    const [c, m, y, k] = values;
    r = (1 - c) * (1 - k);
    g = (1 - m) * (1 - k);
    b = (1 - y) * (1 - k);
  } else if (space === "separation" && values.length >= 1) r = g = b = 1 - values[0];
  const hex = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/**
 * Copies of one font: some producers (Word, cairo) embed a font twice, once
 * per encoding, and switch between the copies letter by letter.
 */
export const sameFace = (a: PdfFont, b: PdfFont) =>
  a === b ||
  (a.name !== "" && a.name === b.name && a.bold === b.bold && a.italic === b.italic && !a.vertical && !b.vertical && a.kind !== "type3" && b.kind !== "type3");

function sameShape(a: Matrix, b: Matrix): boolean {
  const scale = Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) + Math.abs(a[3]);
  const diff = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) + Math.abs(a[3] - b[3]);
  return diff <= scale * 0.01;
}

interface Builder {
  font: PdfFont;
  size: number;
  render: number;
  colour: Colour;
  colourKey: string;
  matrix: Matrix;
  inverse: Matrix;
  glyphs: RunGlyph[];
  units: RunUnit[];
  unknown: boolean;
  /** Every font the run's glyphs use can be written with. */
  writable: boolean;
  end: number;
  gaps: number[];
  /** The font has a resource name to switch back to after other fonts. */
  named: boolean;
}

/** Reads the text of a page: every text operation, and the glyphs grouped into runs. */
export function readPageText(page: PDFPage): PageText | null {
  const content = pageContent(page);
  if (!content) return null;
  const { context } = page.doc;
  const resources = page.node.Resources();
  const fontResources = resources?.lookup(N("Font"));
  const stateResources = resources?.lookup(N("ExtGState"));
  const spaceResources = resources?.lookup(N("ColorSpace"));

  const fonts = new Map<PDFObject, PdfFont | null>();
  const fontFor = (object: PDFObject | undefined): PdfFont | null => {
    if (!object) return null;
    const dict = context.lookup(object);
    if (!(dict instanceof PDFDict)) return null;
    if (!fonts.has(dict)) {
      let font: PdfFont | null = null;
      try {
        font = new PdfFont(dict);
      } catch {
        font = null;
      }
      fonts.set(dict, font);
    }
    return fonts.get(dict) ?? null;
  };

  const colourSpace = (name: string, depth = 0): ColourSpace => {
    if (name === "DeviceGray" || name === "CalGray" || name === "G") return "gray";
    if (name === "DeviceRGB" || name === "CalRGB" || name === "RGB") return "rgb";
    if (name === "DeviceCMYK" || name === "CMYK") return "cmyk";
    if (depth > 3 || !(spaceResources instanceof PDFDict)) return "other";
    const value = spaceResources.lookup(N(name));
    if (value instanceof PDFName) return colourSpace(value.decodeText(), depth + 1);
    if (!(value instanceof PDFArray) || value.size() === 0) return "other";
    const family = nameOf(value.lookup(0));
    if (family === "ICCBased") {
      const stream = value.lookup(1);
      const n = stream instanceof PDFStream ? numberOf(stream.dict.lookup(N("N"))) : null;
      return n === 1 ? "gray" : n === 3 ? "rgb" : n === 4 ? "cmyk" : "other";
    }
    if (family === "CalRGB") return "rgb";
    if (family === "CalGray") return "gray";
    if (family === "Separation") return "separation";
    return "other";
  };

  const ops = parseContent(content);
  const textOps = new Map<number, TextOp>();
  const runs: TextRun[] = [];
  const stack: GraphicsState[] = [];
  let gs: GraphicsState = {
    ctm: IDENTITY,
    fill: { space: "gray", values: [0] },
    text: { charSpacing: 0, wordSpacing: 0, scale: 1, leading: 0, font: null, fontName: null, fontObject: null, size: 0, render: 0, rise: 0 },
  };
  let tm: Matrix = IDENTITY;
  let tlm: Matrix = IDENTITY;
  let current: Builder | null = null;

  const close = () => {
    if (!current) return;
    const b = current;
    current = null;
    if (b.glyphs.length === 0) return;
    const text = b.units.map((u) => u.text).join("");
    if (!text.trim()) return;
    const editable =
      !b.unknown && b.writable && !b.font.vertical && b.render <= 2 && b.size > 0 && b.named && b.matrix[0] * b.matrix[3] - b.matrix[1] * b.matrix[2] !== 0;
    runs.push({
      index: runs.length,
      text,
      units: b.units,
      glyphs: b.glyphs,
      font: b.font,
      size: b.size,
      matrix: b.matrix,
      width: b.end,
      colour: b.colour,
      render: b.render,
      gap: b.gaps.length > 0 ? b.gaps.reduce((s, g) => s + g, 0) / b.gaps.length : null,
      editable,
    });
  };

  const moveLine = (tx: number, ty: number) => {
    tlm = [tlm[0], tlm[1], tlm[2], tlm[3], tlm[0] * tx + tlm[2] * ty + tlm[4], tlm[1] * tx + tlm[3] * ty + tlm[5]];
    tm = tlm;
  };

  const show = (index: number, items: Operand[], prelude: string) => {
    const t = gs.text;
    const font = t.font;
    if (!font || !t.fontObject) {
      close();
      return;
    }
    const op: TextOp = {
      index,
      font,
      fontName: t.fontName,
      fontObject: t.fontObject,
      size: t.size,
      charSpacing: t.charSpacing,
      wordSpacing: t.wordSpacing,
      prelude,
      elements: [],
    };
    textOps.set(index, op);
    const visible = t.render !== 3 && t.render !== 7;
    const fill = gs.fill;
    const colourKey = `${fill.space}:${fill.values.join(",")}`;
    const shape: Matrix = [t.size * t.scale, 0, 0, t.size, 0, t.rise];

    items.forEach((item, element) => {
      if (typeof item === "number") {
        op.elements.push(item);
        const shift = (-item / 1000) * t.size;
        if (font.vertical) tm = [tm[0], tm[1], tm[2], tm[3], tm[2] * shift + tm[4], tm[3] * shift + tm[5]];
        else tm = [tm[0], tm[1], tm[2], tm[3], tm[0] * shift * t.scale + tm[4], tm[1] * shift * t.scale + tm[5]];
        return;
      }
      if (!isString(item)) return;
      const glyphs = font.decode(item.bytes);
      const advances = glyphs.map((g) => (t.size !== 0 ? g.width + (t.charSpacing + (g.wordSpace ? t.wordSpacing : 0)) / t.size : 0));
      op.elements.push({ bytes: item.bytes, glyphs, advances });

      glyphs.forEach((g, i) => {
        if (visible) {
          const trm = compose(gs.ctm, compose(tm, shape));
          let b = current;
          let local: [number, number] | null = null;
          if (b && sameFace(b.font, font) && b.size === t.size && b.render === t.render && b.colourKey === colourKey && sameShape(b.matrix, trm)) {
            local = applyMatrix(b.inverse, trm[4], trm[5]);
            const gap = local[0] - b.end;
            if (Math.abs(local[1]) > BASELINE_TOLERANCE || gap > MAX_GAP || gap < -MAX_OVERLAP) local = null;
          }
          if (!b || !local) {
            close();
            const inverse = invertMatrix(trm);
            if (inverse) {
              b = current = {
                font,
                size: t.size,
                render: t.render,
                colour: { space: fill.space, values: fill.values.slice() },
                colourKey,
                matrix: trm,
                inverse,
                glyphs: [],
                units: [],
                unknown: false,
                writable: true,
                end: 0,
                gaps: [],
                named: t.fontName !== null || t.fontObject !== null,
              };
              local = [0, 0];
            } else {
              b = null;
            }
          }
          if (b && local) {
            const gap = local[0] - b.end;
            const last = b.units[b.units.length - 1];
            if (last && gap >= SPACE_GAP && last.text !== " " && g.unicode !== " ") {
              b.units.push({ text: " ", glyph: -1, x0: b.end, x1: local[0] });
              b.gaps.push(gap);
            }
            const x1 = local[0] + advances[i];
            b.glyphs.push({ op: index, element, glyph: i, x0: local[0], x1 });
            b.units.push({ text: g.unicode, glyph: b.glyphs.length - 1, x0: local[0], x1 });
            if (!g.unicode) b.unknown = true;
            if (!font.writable) b.writable = false;
            b.end = Math.max(b.end, x1);
          }
        } else {
          close();
        }
        const tx = (g.width * t.size + t.charSpacing + (g.wordSpace ? t.wordSpacing : 0)) * (font.vertical ? 1 : t.scale);
        if (font.vertical) {
          const ty = -t.size + t.charSpacing + (g.wordSpace ? t.wordSpacing : 0);
          tm = [tm[0], tm[1], tm[2], tm[3], tm[2] * ty + tm[4], tm[3] * ty + tm[5]];
        } else {
          tm = [tm[0], tm[1], tm[2], tm[3], tm[0] * tx + tm[4], tm[1] * tx + tm[5]];
        }
      });
    });
  };

  ops.forEach(({ op, operands }, index) => {
    switch (op) {
      case "q":
        stack.push(cloneState(gs));
        break;
      case "Q":
        if (stack.length > 0) gs = stack.pop()!;
        break;
      case "cm": {
        const m = nums(operands);
        if (m.length === 6) gs.ctm = compose(gs.ctm, m as Matrix);
        break;
      }
      case "gs": {
        const name = operands[0];
        const dict = isName(name) && stateResources instanceof PDFDict ? stateResources.lookup(N(name.value)) : undefined;
        if (dict instanceof PDFDict) {
          const setting = dict.lookup(N("Font"));
          if (setting instanceof PDFArray && setting.size() === 2) {
            const object = setting.get(0);
            gs.text.font = fontFor(object);
            gs.text.fontName = null;
            gs.text.fontObject = object;
            gs.text.size = numberOf(setting.lookup(1)) ?? gs.text.size;
          }
        }
        break;
      }
      case "g":
        gs.fill = { space: "gray", values: nums(operands).slice(0, 1) };
        break;
      case "rg":
        gs.fill = { space: "rgb", values: nums(operands).slice(0, 3) };
        break;
      case "k":
        gs.fill = { space: "cmyk", values: nums(operands).slice(0, 4) };
        break;
      case "cs": {
        const name = operands[0];
        const space = isName(name) ? colourSpace(name.value) : "other";
        gs.fill = { space, values: INITIAL[space].slice() };
        break;
      }
      case "sc":
      case "scn":
        gs.fill = { space: gs.fill.space, values: nums(operands) };
        break;
      case "BT":
        tm = IDENTITY;
        tlm = IDENTITY;
        break;
      case "Tc":
        gs.text.charSpacing = nums(operands)[0] ?? 0;
        break;
      case "Tw":
        gs.text.wordSpacing = nums(operands)[0] ?? 0;
        break;
      case "Tz":
        gs.text.scale = (nums(operands)[0] ?? 100) / 100;
        break;
      case "TL":
        gs.text.leading = nums(operands)[0] ?? 0;
        break;
      case "Tr":
        gs.text.render = nums(operands)[0] ?? 0;
        break;
      case "Ts":
        gs.text.rise = nums(operands)[0] ?? 0;
        break;
      case "Tf": {
        const [name, size] = operands;
        if (isName(name) && fontResources instanceof PDFDict) {
          const object = fontResources.get(N(name.value));
          gs.text.font = fontFor(object);
          gs.text.fontName = name.value;
          gs.text.fontObject = object ?? null;
        } else {
          gs.text.font = null;
          gs.text.fontName = null;
          gs.text.fontObject = null;
        }
        if (typeof size === "number") gs.text.size = size;
        break;
      }
      case "Td": {
        const [tx = 0, ty = 0] = nums(operands);
        moveLine(tx, ty);
        break;
      }
      case "TD": {
        const [tx = 0, ty = 0] = nums(operands);
        gs.text.leading = -ty;
        moveLine(tx, ty);
        break;
      }
      case "Tm": {
        const m = nums(operands);
        if (m.length === 6) {
          tlm = m as Matrix;
          tm = tlm;
        }
        break;
      }
      case "T*":
        moveLine(0, -gs.text.leading);
        break;
      case "Tj":
        show(index, operands.slice(0, 1), "");
        break;
      case "TJ":
        show(index, Array.isArray(operands[0]) ? operands[0] : [], "");
        break;
      case "'":
        moveLine(0, -gs.text.leading);
        show(index, operands.slice(0, 1), "T*");
        break;
      case '"': {
        const [aw = 0, ac = 0] = nums(operands);
        gs.text.wordSpacing = aw;
        gs.text.charSpacing = ac;
        moveLine(0, -gs.text.leading);
        show(index, operands.slice(2, 3), `${formatNumber(aw)} Tw ${formatNumber(ac)} Tc T*`);
        break;
      }
      default:
        break;
    }
  });
  close();
  const pageFonts: PageText["fonts"] = [];
  if (fontResources instanceof PDFDict) {
    for (const [key, value] of fontResources.entries()) {
      const font = fontFor(value);
      if (font) pageFonts.push({ name: key.decodeText(), font });
    }
  }
  return { content, ops, textOps, runs, fonts: pageFonts };
}

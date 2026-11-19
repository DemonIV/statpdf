import fontkit from "@cantoo/fontkit";
import type { PDFDocument, PDFFont } from "@cantoo/pdf-lib";

// Fonts embedded into output PDFs. They cover Turkish (and the rest of
// Latin Extended-A) and are subset on embedding, so a page number adds a
// few kilobytes, not the whole font.

export type FontName = "Arimo-Regular" | "Arimo-Bold" | "Tinos-Regular" | "Tinos-Bold" | "Caveat-Regular";

/** Arimo matches Arial's metrics, Tinos matches Times New Roman's; Caveat is handwriting. */
export type FontFamily = "sans" | "serif" | "hand";

export const fontFile = (family: FontFamily, bold = false): FontName =>
  family === "hand" ? "Caveat-Regular" : `${family === "serif" ? "Tinos" : "Arimo"}-${bold ? "Bold" : "Regular"}`;

/** Supplies font bytes: fetched from /fonts in the browser, read from disk in tests. */
export type FontLoader = (font: FontName) => Promise<Uint8Array>;

const fetched = new Map<FontName, Promise<Uint8Array>>();

export const fetchFont: FontLoader = (font) => {
  let pending = fetched.get(font);
  if (!pending) {
    pending = fetch(`/fonts/${font}.ttf`).then(async (res) => {
      if (!res.ok) throw new Error(`Font ${font} failed to load (${res.status})`);
      return new Uint8Array(await res.arrayBuffer());
    });
    pending.catch(() => fetched.delete(font));
    fetched.set(font, pending);
  }
  return pending;
};

export interface EmbeddedFont {
  font: PDFFont;
  metrics: VerticalMetrics;
}

/** Embeds each font once per document. */
export class FontSet {
  private readonly embedded = new Map<FontName, Promise<EmbeddedFont>>();

  constructor(
    private readonly doc: PDFDocument,
    private readonly load: FontLoader,
  ) {
    doc.registerFontkit(fontkit);
  }

  get(font: FontName): Promise<EmbeddedFont> {
    let pending = this.embedded.get(font);
    if (!pending) {
      pending = this.load(font).then(async (bytes) => ({
        font: await this.doc.embedFont(bytes, { subset: true }),
        metrics: verticalMetrics(bytes),
      }));
      this.embedded.set(font, pending);
    }
    return pending;
  }
}

export interface VerticalMetrics {
  /** Above the baseline, in em. */
  ascent: number;
  /** Below the baseline, in em (positive). */
  descent: number;
  /** Height of capital letters, in em. */
  capHeight: number;
}

const metricsCache = new WeakMap<Uint8Array, VerticalMetrics>();

/** The ascent and descent browsers use for these fonts (hhea; the same as OS/2 here). */
export function verticalMetrics(bytes: Uint8Array): VerticalMetrics {
  let metrics = metricsCache.get(bytes);
  if (!metrics) {
    const font = fontkit.create(bytes) as unknown as { unitsPerEm: number; ascent: number; descent: number; capHeight: number };
    metrics = {
      ascent: font.ascent / font.unitsPerEm,
      descent: Math.abs(font.descent) / font.unitsPerEm,
      capHeight: font.capHeight / font.unitsPerEm,
    };
    metricsCache.set(bytes, metrics);
  }
  return metrics;
}

/**
 * Distance from the top of a line box to the baseline, as CSS lays it out:
 * half the leading, then the ascent. Using the same rule in the editor and
 * in the PDF puts each line exactly where the user saw it.
 */
export function baselineOffset(metrics: VerticalMetrics, size: number, lineHeight: number): number {
  const content = (metrics.ascent + metrics.descent) * size;
  return (lineHeight * size - content) / 2 + metrics.ascent * size;
}

import { rgb, type PDFImage, type PDFPage } from "@cantoo/pdf-lib";
import { drawInFrame, hexColor, itemMatrix, loadPdf, pageView, savePdf } from "./core";
import { FontSet, type FontLoader, type FontName } from "./fonts";
import type { SourceFile } from "./pages";

// Content added on top of every page: watermarks and page numbers. Both
// are placed in view coordinates, so they sit the same way on portrait,
// landscape, rotated and cropped pages.

export interface TextMark {
  kind: "text";
  text: string;
  font: FontName;
  /** Font size in points. */
  size: number;
  color: string;
}

export interface ImageMark {
  kind: "image";
  bytes: Uint8Array;
  format: "png" | "jpg";
  /** Width as a fraction of the visible page width. */
  scale: number;
}

export interface WatermarkOptions {
  mark: TextMark | ImageMark;
  /** 0…1 */
  opacity: number;
  /** Degrees, counter-clockwise as seen. */
  angle: number;
  layout: "center" | "tile";
  /** Zero-based pages to mark; all when omitted. */
  pages?: number[];
  fonts: FontLoader;
}

export async function addWatermark(file: SourceFile, options: WatermarkOptions): Promise<Uint8Array> {
  const doc = await loadPdf(file.bytes, file);
  const { mark } = options;
  const targets = options.pages ? new Set(options.pages) : null;
  const opacity = Math.min(1, Math.max(0, options.opacity));

  // Each mark is drawn centred on a point of the turned frame.
  let draw: (page: PDFPage, viewWidth: number, x: number, y: number) => void;
  let measure: (viewWidth: number) => { width: number; height: number };
  if (mark.kind === "text") {
    const text = mark.text.trim();
    if (!text) throw new Error("Watermark text is empty");
    const { font, metrics } = await new FontSet(doc, options.fonts).get(mark.font);
    const width = font.widthOfTextAtSize(text, mark.size);
    const cap = metrics.capHeight * mark.size;
    const { r, g, b } = hexColor(mark.color);
    measure = () => ({ width, height: cap });
    draw = (page, _vw, x, y) =>
      page.drawText(text, { x: x - width / 2, y: y - cap / 2, size: mark.size, font, color: rgb(r, g, b), opacity });
  } else {
    const image: PDFImage = mark.format === "png" ? await doc.embedPng(mark.bytes) : await doc.embedJpg(mark.bytes);
    measure = (vw) => {
      const width = vw * mark.scale;
      return { width, height: (width * image.height) / image.width };
    };
    draw = (page, vw, x, y) => {
      const { width, height } = measure(vw);
      page.drawImage(image, { x: x - width / 2, y: y - height / 2, width, height, opacity });
    };
  }

  for (const [i, page] of doc.getPages().entries()) {
    if (targets && !targets.has(i)) continue;
    const view = pageView(page);
    const frame = itemMatrix(view, view.width / 2, view.height / 2, options.angle);
    drawInFrame(page, frame, () => {
      if (options.layout === "center") {
        draw(page, view.width, 0, 0);
        return;
      }
      // A brick pattern in the turned frame, wide enough to cover the page
      // at any angle.
      const { width, height } = measure(view.width);
      const stepX = width + Math.max(48, width * 0.5);
      const stepY = Math.max(height * 3.5, 72);
      const reach = Math.hypot(view.width, view.height) / 2 + Math.max(width, height);
      const rows = Math.ceil(reach / stepY);
      const cols = Math.ceil(reach / stepX) + 1;
      for (let row = -rows; row <= rows; row += 1) {
        const shift = row % 2 === 0 ? 0 : stepX / 2;
        for (let col = -cols; col <= cols; col += 1) draw(page, view.width, col * stepX + shift, row * stepY);
      }
    });
  }
  return savePdf(doc);
}

// ── Page numbers ─────────────────────────────────────────────────────────

export type NumberFormat = "n" | "n-of-total" | "page-n" | "page-n-of-total";

export interface PageNumberOptions {
  vertical: "top" | "bottom";
  horizontal: "left" | "center" | "right";
  /** Distance from the page edge, in points. */
  margin: number;
  format: NumberFormat;
  /** The word before the number in the "page" formats: "Sayfa", "Page". */
  label: string;
  numerals: "arabic" | "roman";
  /** The number printed on the first numbered page. */
  start: number;
  /** Zero-based index of the first page that gets a number. */
  firstPage: number;
  size: number;
  color: string;
  font: FontName;
  fonts: FontLoader;
  /** The total to print instead of the counted one (for previews of a single page). */
  total?: number;
}

const ROMAN: [number, string][] = [
  [1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"],
  [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
];

/** Lower-case Roman numerals, as used for a thesis's front matter. Falls back to digits outside 1…3999. */
export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return String(n);
  let rest = n;
  let out = "";
  for (const [value, symbol] of ROMAN) {
    while (rest >= value) {
      out += symbol;
      rest -= value;
    }
  }
  return out;
}

export function pageNumberText(n: number, total: number, options: Pick<PageNumberOptions, "format" | "label" | "numerals">): string {
  const show = (v: number) => (options.numerals === "roman" ? toRoman(v) : String(v));
  switch (options.format) {
    case "n":
      return show(n);
    case "n-of-total":
      return `${show(n)} / ${show(total)}`;
    case "page-n":
      return `${options.label} ${show(n)}`;
    case "page-n-of-total":
      return `${options.label} ${show(n)} / ${show(total)}`;
  }
}

export async function addPageNumbers(file: SourceFile, options: PageNumberOptions): Promise<Uint8Array> {
  const doc = await loadPdf(file.bytes, file);
  const pages = doc.getPages();
  const first = Math.max(0, Math.min(options.firstPage, pages.length - 1));
  const total = options.total ?? options.start + (pages.length - first) - 1;
  const { font, metrics } = await new FontSet(doc, options.fonts).get(options.font);
  const { r, g, b } = hexColor(options.color);
  const cap = metrics.capHeight * options.size;
  for (let i = first; i < pages.length; i += 1) {
    const page = pages[i];
    const view = pageView(page);
    const text = pageNumberText(options.start + (i - first), total, options);
    const width = font.widthOfTextAtSize(text, options.size);
    const margin = Math.max(0, options.margin);
    const x =
      options.horizontal === "left" ? margin : options.horizontal === "right" ? view.width - margin - width : (view.width - width) / 2;
    // The margin runs to the top of the capitals, or to the baseline.
    const baseline = options.vertical === "top" ? margin + cap : view.height - margin;
    drawInFrame(page, itemMatrix(view, x, baseline), () =>
      page.drawText(text, { x: 0, y: 0, size: options.size, font, color: rgb(r, g, b) }),
    );
  }
  return savePdf(doc);
}

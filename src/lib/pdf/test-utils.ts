import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import fontkit from "@cantoo/fontkit";
import { PDFDocument, degrees } from "@cantoo/pdf-lib";
import type { FontName } from "./fonts";

// Helpers for the PDF tests: fixture documents built with pdf-lib, and
// pdf.js (an independent implementation) to read the results back.

export const fontBytes = (font: FontName): Promise<Uint8Array> =>
  Promise.resolve(new Uint8Array(readFileSync(join(process.cwd(), "public/fonts", `${font}.ttf`))));

export const fixture = (file: string) => new Uint8Array(readFileSync(join(process.cwd(), "src/lib/pdf/__fixtures__", file)));

export interface PageSpec {
  width?: number;
  height?: number;
  rotate?: number;
  text?: string;
}

/** A document whose pages say "Sayfa 1", "Sayfa 2", … unless told otherwise. */
export async function makePdf(pages: PageSpec[] | number, setup?: (doc: PDFDocument) => void | Promise<void>): Promise<Uint8Array> {
  const specs: PageSpec[] = typeof pages === "number" ? Array.from({ length: pages }, () => ({})) : pages;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(await fontBytes("Arimo-Regular"), { subset: true });
  specs.forEach((spec, i) => {
    const page = doc.addPage([spec.width ?? 595, spec.height ?? 842]);
    page.drawText(spec.text ?? `Sayfa ${i + 1}`, { x: 50, y: page.getHeight() - 80, size: 18, font });
    if (spec.rotate) page.setRotation(degrees(spec.rotate));
  });
  await setup?.(doc);
  return doc.save();
}

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
let pdfjs: Promise<PdfJs> | undefined;
const loadPdfJs = () => (pdfjs ??= import("pdfjs-dist/legacy/build/pdf.mjs"));

type PdfJsDocument = Awaited<ReturnType<PdfJs["getDocument"]>["promise"]>;

/** Opens a document with pdf.js; call `close` when done (pdf.js 6 closes through the task). */
export async function openWithPdfJs(bytes: Uint8Array, password?: string): Promise<PdfJsDocument & { close: () => Promise<void> }> {
  const lib = await loadPdfJs();
  const task = lib.getDocument({
    data: new Uint8Array(bytes),
    password,
    useSystemFonts: false,
    // Exposes each font's PostScript name, which carries "Bold" or "Italic".
    fontExtraProperties: true,
    verbosity: 0,
  });
  const pdf = await task.promise;
  return Object.assign(pdf, { close: () => task.destroy() });
}

/** Each page's text as pdf.js extracts it. */
export async function pageTexts(bytes: Uint8Array, password?: string): Promise<string[]> {
  const pdf = await openWithPdfJs(bytes, password);
  const out: string[] = [];
  for (let n = 1; n <= pdf.numPages; n += 1) {
    const content = await (await pdf.getPage(n)).getTextContent();
    out.push(content.items.map((item) => ("str" in item ? item.str : "")).join(""));
  }
  await pdf.close();
  return out;
}

/** Each page's visible size and rotation as pdf.js reports them. */
export async function pageGeometry(bytes: Uint8Array) {
  const pdf = await openWithPdfJs(bytes);
  const out: { view: number[]; rotate: number }[] = [];
  for (let n = 1; n <= pdf.numPages; n += 1) {
    const page = await pdf.getPage(n);
    out.push({ view: page.view.map((v) => Math.round(v * 100) / 100), rotate: page.rotate });
  }
  await pdf.close();
  return out;
}

export async function infoWithPdfJs(bytes: Uint8Array, password?: string): Promise<Record<string, unknown>> {
  const pdf = await openWithPdfJs(bytes, password);
  const { info } = await pdf.getMetadata();
  await pdf.close();
  return info as Record<string, unknown>;
}

export const latin1Text = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

/** A small RGBA PNG, built by hand so the tests need no image library. */
export function makePng(width: number, height: number, pixel: (x: number, y: number) => [number, number, number, number]): Uint8Array {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    for (let x = 0; x < width; x += 1) raw.set(pixel(x, y), y * (width * 4 + 1) + 1 + x * 4);
  }
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(raw)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

/** Text items of one page with their position and direction as seen (viewport space). */
export async function textOnScreen(bytes: Uint8Array, pageNumber: number) {
  const pdf = await openWithPdfJs(bytes);
  const { Util } = await loadPdfJs();
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const items = content.items.flatMap((item) => {
    if (!("str" in item) || !item.str.trim()) return [];
    const m = Util.transform(viewport.transform, item.transform);
    return [{ str: item.str, x: m[4], y: m[5], angle: (Math.atan2(-m[1], m[0]) * 180) / Math.PI, width: item.width }];
  });
  await pdf.close();
  return { items, width: viewport.width, height: viewport.height };
}

/** Renders a page with pdf.js and returns its pixels, for checks of what a reader would show. */
export async function renderPage(bytes: Uint8Array, pageNumber: number, scale = 1) {
  const { createCanvas } = await import("@napi-rs/canvas");
  const pdf = await openWithPdfJs(bytes);
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const width = Math.ceil(viewport.width);
  const height = Math.ceil(viewport.height);
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  await page.render({ canvas: canvas as unknown as HTMLCanvasElement, canvasContext: context as unknown as CanvasRenderingContext2D, viewport }).promise;
  const data = context.getImageData(0, 0, width, height).data;
  await pdf.close();
  const pixel = (x: number, y: number): [number, number, number] => {
    const i = (Math.floor(y) * width + Math.floor(x)) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  return { width, height, pixel };
}

/** The dominant colour of a pixel, for coarse checks that survive JPEG noise. */
export function colourName([r, g, b]: [number, number, number]): string {
  if (r > 200 && g > 200 && b > 200) return "white";
  if (r > 180 && g > 180 && b < 100) return "yellow";
  if (r > 150 && g < 100 && b < 100) return "red";
  if (g > 150 && r < 100 && b < 100) return "green";
  if (b > 150 && r < 100 && g < 100) return "blue";
  if (r < 60 && g < 60 && b < 60) return "black";
  return `rgb(${r},${g},${b})`;
}

/** Each page's text with pdf.js's line ends kept. */
export async function pageLines(bytes: Uint8Array): Promise<string[]> {
  const pdf = await openWithPdfJs(bytes);
  const out: string[] = [];
  for (let n = 1; n <= pdf.numPages; n += 1) {
    const content = await (await pdf.getPage(n)).getTextContent();
    out.push(content.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : "")).join(""));
  }
  await pdf.close();
  return out;
}

/** Each page's text runs as the browser code builds them from pdf.js. */
export async function pageRuns(bytes: Uint8Array) {
  const { toRuns, fontStyle } = await import("./text");
  const pdf = await openWithPdfJs(bytes);
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n += 1) {
    const page = await pdf.getPage(n);
    // Loading the operator list puts the real font names into commonObjs.
    await page.getOperatorList();
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    pages.push(
      toRuns(content.items, viewport, (id) => {
        try {
          return fontStyle((page.commonObjs.get(id) as { name?: string }).name);
        } catch {
          return { bold: false, italic: false };
        }
      }),
    );
  }
  await pdf.close();
  return pages;
}

import { PdfError } from "./errors";
import { fontStyle, toRuns, type PageRuns } from "./text";

// Browser-only access to pdf.js: opening documents, drawing pages and
// reading their text. The library and its worker load on first use, so
// tool pages stay light until a file is chosen.

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
export type PdfJsDocument = Awaited<ReturnType<PdfJs["getDocument"]>["promise"]>;

const VENDOR = "/vendor/pdfjs/";
let lib: Promise<PdfJs> | null = null;

export function loadPdfJs(): Promise<PdfJs> {
  if (!lib) {
    lib = import("pdfjs-dist/legacy/build/pdf.mjs").then((m) => {
      m.GlobalWorkerOptions.workerSrc = `${VENDOR}pdf.worker.min.mjs`;
      return m;
    });
    lib.catch(() => {
      lib = null;
    });
  }
  return lib;
}

export interface OpenedPdf {
  doc: PdfJsDocument;
  pageCount: number;
  close(): Promise<void>;
}

/** Opens bytes with pdf.js; errors become the same PdfError the editing code throws. */
export async function openPdf(bytes: Uint8Array, password?: string): Promise<OpenedPdf> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({
    // The worker takes ownership of the buffer it is given.
    data: bytes.slice(),
    password,
    cMapUrl: `${VENDOR}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${VENDOR}standard_fonts/`,
    wasmUrl: `${VENDOR}wasm/`,
    iccUrl: `${VENDOR}iccs/`,
    enableXfa: false,
    fontExtraProperties: true,
    verbosity: 0,
  });
  try {
    const doc = await task.promise;
    return { doc, pageCount: doc.numPages, close: () => task.destroy() };
  } catch (error) {
    void task.destroy();
    throw toPdfError(error);
  }
}

export function toPdfError(error: unknown): unknown {
  if (error instanceof PdfError) return error;
  const name = (error as { name?: string } | null)?.name;
  if (name === "PasswordException") {
    const code = (error as { code?: number }).code;
    return new PdfError(code === 2 ? "wrong-password" : "encrypted", { cause: error });
  }
  if (name === "InvalidPDFException" || name === "MissingPDFException" || name === "FormatError") {
    return new PdfError("invalid", { cause: error });
  }
  return error;
}

export interface PageSize {
  /** Visible size in points, rotation applied. */
  width: number;
  height: number;
  /** The page's own /Rotate. */
  rotation: number;
}

export async function pageSize(doc: PdfJsDocument, pageNumber: number): Promise<PageSize> {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  return { width: viewport.width, height: viewport.height, rotation: page.rotate };
}

/** iOS Safari refuses canvases above about 16.7 million pixels. */
export const MAX_CANVAS_PIXELS = 16_000_000;

export interface RenderOptions {
  /** Pixels per point (1 = 72 dpi). Reduced if the canvas would be too large. */
  scale: number;
  /** Extra clockwise turn on top of the page's own rotation. */
  rotate?: number;
}

/** Draws a page on a white canvas. Returns the canvas and the scale actually used. */
export async function renderPage(doc: PdfJsDocument, pageNumber: number, options: RenderOptions): Promise<{ canvas: HTMLCanvasElement; scale: number }> {
  const page = await doc.getPage(pageNumber);
  const rotation = (((page.rotate + (options.rotate ?? 0)) % 360) + 360) % 360;
  const base = page.getViewport({ scale: 1, rotation });
  const fit = Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height));
  const scale = Math.min(options.scale, fit);
  const viewport = page.getViewport({ scale, rotation });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas is not available");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: context, viewport, background: "#ffffff" }).promise;
  page.cleanup();
  return { canvas, scale };
}

export function canvasToBytes(canvas: HTMLCanvasElement, type: "image/jpeg" | "image/png", quality?: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The page could not be encoded"));
          return;
        }
        blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject);
      },
      type,
      quality,
    );
  });
}

/** Frees a canvas's memory right away instead of waiting for garbage collection. */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/** A JPEG thumbnail of one page as an object URL; the caller revokes it. */
export async function thumbnailUrl(doc: PdfJsDocument, pageNumber: number, width: number, rotate = 0): Promise<string> {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1, rotation: (((page.rotate + rotate) % 360) + 360) % 360 });
  const density = Math.min(2, window.devicePixelRatio || 1);
  const { canvas } = await renderPage(doc, pageNumber, { scale: (width * density) / viewport.width, rotate });
  const bytes = await canvasToBytes(canvas, "image/jpeg", 0.82);
  releaseCanvas(canvas);
  return URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "image/jpeg" }));
}

/**
 * Page thumbnails as object URLs, drawn a few at a time in the order they
 * are asked for, and cached for the life of the document.
 */
export class ThumbnailCache {
  private readonly urls = new Map<string, Promise<string>>();
  private readonly waiting: (() => void)[] = [];
  private running = 0;
  private closed = false;

  constructor(
    private readonly doc: PdfJsDocument,
    private readonly concurrency = 2,
  ) {}

  /** `width` is in CSS pixels; the image is drawn sharp for the screen's density. */
  get(pageNumber: number, width: number, rotate = 0): Promise<string> {
    const key = `${pageNumber}:${width}:${rotate}`;
    let pending = this.urls.get(key);
    if (!pending) {
      pending = this.schedule(() => thumbnailUrl(this.doc, pageNumber, width, rotate));
      pending.catch(() => this.urls.delete(key));
      this.urls.set(key, pending);
    }
    return pending;
  }

  private schedule<T>(job: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const run = () => {
        if (this.closed) {
          reject(new Error("closed"));
          return;
        }
        this.running += 1;
        job()
          .then(resolve, reject)
          .finally(() => {
            this.running -= 1;
            this.waiting.shift()?.();
          });
      };
      if (this.running < this.concurrency) run();
      else this.waiting.push(run);
    });
  }

  close(): void {
    this.closed = true;
    for (const pending of this.urls.values()) pending.then((url) => URL.revokeObjectURL(url), () => {});
    this.urls.clear();
    this.waiting.length = 0;
  }
}

/** A page's text as runs. With `styles`, fonts are loaded so bold and italic can be told apart. */
export async function pageRuns(doc: PdfJsDocument, pageNumber: number, styles: boolean): Promise<PageRuns> {
  const page = await doc.getPage(pageNumber);
  if (styles) await page.getOperatorList();
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const runs = toRuns(content.items, viewport, (id) => {
    if (!styles) return { bold: false, italic: false };
    try {
      return fontStyle((page.commonObjs.get(id) as { name?: string }).name);
    } catch {
      return { bold: false, italic: false };
    }
  });
  page.cleanup();
  return runs;
}

/** Starts a browser download of the bytes. */
export function downloadBytes(bytes: Uint8Array | Blob, name: string, type: string): void {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes as Uint8Array<ArrayBuffer>], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Some browsers start reading the file after click() returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

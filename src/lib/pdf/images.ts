import {
  PDFDocument,
  PDFHexString,
  PDFName,
  concatTransformationMatrix,
  drawObject,
  popGraphicsState,
  pushGraphicsState,
  type PDFImage,
  type PDFPage,
} from "@cantoo/pdf-lib";
import { infoDict, PAPER, savePdf, type Matrix } from "./core";
import type { Progress } from "./pages";

// Images to PDF. JPEGs are embedded byte for byte (no re-compression) and
// their EXIF orientation is applied by the drawing matrix, so a phone photo
// stands upright without losing quality. PNGs are embedded losslessly.

export type ImageFormat = "jpg" | "png";

export interface ImageInfo {
  format: ImageFormat;
  /** Stored pixel size, before orientation. */
  width: number;
  height: number;
  /** EXIF orientation, 1…8 (1 = as stored). */
  orientation: number;
  /** Resolution recorded in the file (JFIF density or PNG pHYs), if any. */
  dpi: number | null;
}

/** Reads size, orientation and resolution from a JPEG or PNG header. Null for anything else. */
export function readImageInfo(bytes: Uint8Array): ImageInfo | null {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return readPng(bytes);
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) return readJpeg(bytes);
  return null;
}

function readPng(bytes: Uint8Array): ImageInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  let dpi: number | null = null;
  for (let at = 8; at + 12 <= bytes.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
    if (type === "pHYs" && length >= 9 && bytes[at + 16] === 1) {
      dpi = view.getUint32(at + 8) * 0.0254;
    }
    if (type === "IDAT" || type === "IEND") break;
    at += 12 + length;
  }
  if (!width || !height) return null;
  return { format: "png", width, height, orientation: 1, dpi: plausibleDpi(dpi) };
}

function readJpeg(bytes: Uint8Array): ImageInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0;
  let height = 0;
  let orientation = 1;
  let dpi: number | null = null;
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) {
      at += 1;
      continue;
    }
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2;
      continue;
    }
    const length = view.getUint16(at + 2);
    const start = at + 4;
    if (marker === 0xe0 && ascii(bytes, start, 5) === "JFIF\0" && start + 12 <= bytes.length) {
      const units = bytes[start + 7];
      const density = view.getUint16(start + 8);
      if (units === 1) dpi = density;
      else if (units === 2) dpi = density * 2.54;
    } else if (marker === 0xe1 && ascii(bytes, start, 6) === "Exif\0\0") {
      orientation = exifOrientation(view, start + 6, start + length - 2) ?? orientation;
    } else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      height = view.getUint16(start + 1);
      width = view.getUint16(start + 3);
    }
    at += 2 + length;
  }
  if (!width || !height) return null;
  return { format: "jpg", width, height, orientation, dpi: plausibleDpi(dpi) };
}

function ascii(bytes: Uint8Array, at: number, n: number): string {
  return String.fromCharCode(...bytes.subarray(at, at + n));
}

function exifOrientation(view: DataView, tiff: number, end: number): number | null {
  if (tiff + 8 > end || end > view.byteLength) return null;
  const order = view.getUint16(tiff);
  const little = order === 0x4949;
  if (!little && order !== 0x4d4d) return null;
  const u16 = (at: number) => view.getUint16(at, little);
  const u32 = (at: number) => view.getUint32(at, little);
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > end) return null;
  const count = u16(ifd);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) return null;
    if (u16(entry) === 0x0112) {
      const value = u16(entry + 8);
      return value >= 1 && value <= 8 ? value : null;
    }
  }
  return null;
}

/** PNG stores pixels per metre, so 150 dpi comes back as 150.01: snap to whole numbers. */
const plausibleDpi = (dpi: number | null) => {
  if (!dpi || dpi < 50 || dpi > 2400) return null;
  return Math.abs(dpi - Math.round(dpi)) < 0.1 ? Math.round(dpi) : dpi;
};

/** Size as displayed: orientations 5–8 turn the image a quarter. */
export function displaySize(info: Pick<ImageInfo, "width" | "height" | "orientation">): { width: number; height: number } {
  return info.orientation >= 5 ? { width: info.height, height: info.width } : { width: info.width, height: info.height };
}

/** Maps the image's unit square onto the target box (x, y, w, h), applying the EXIF orientation. */
export function orientationMatrix(orientation: number, x: number, y: number, w: number, h: number): Matrix {
  switch (orientation) {
    case 2:
      return [-w, 0, 0, h, x + w, y];
    case 3:
      return [-w, 0, 0, -h, x + w, y + h];
    case 4:
      return [w, 0, 0, -h, x, y + h];
    case 5:
      return [0, -h, -w, 0, x + w, y + h];
    case 6:
      return [0, -h, w, 0, x, y + h];
    case 7:
      return [0, h, w, 0, x, y];
    case 8:
      return [0, h, -w, 0, x + w, y];
    default:
      return [w, 0, 0, h, x, y];
  }
}

export interface ImageLayout {
  /** "fit": each page is the image's own size, with no margin. */
  page: "fit" | "a4" | "letter";
  orientation: "auto" | "portrait" | "landscape";
  /** Margin on every side, in points (paper sizes only). */
  margin: number;
}

/** Without a recorded resolution, one pixel is one CSS pixel (96 per inch). */
const DEFAULT_DPI = 96;
/** The largest page side PDF readers are required to handle (200 inches). */
const MAX_SIDE = 14_400;

export interface Placement {
  pageWidth: number;
  pageHeight: number;
  /** The image box on the page, in user space (origin bottom left). */
  x: number;
  y: number;
  width: number;
  height: number;
}

export function placeImage(info: Pick<ImageInfo, "width" | "height" | "orientation" | "dpi">, layout: ImageLayout): Placement {
  const shown = displaySize(info);
  if (layout.page === "fit") {
    const scale = 72 / (info.dpi ?? DEFAULT_DPI);
    let width = shown.width * scale;
    let height = shown.height * scale;
    const over = Math.max(width, height) / MAX_SIDE;
    if (over > 1) {
      width /= over;
      height /= over;
    }
    return { pageWidth: width, pageHeight: height, x: 0, y: 0, width, height };
  }
  const paper = PAPER[layout.page];
  const landscape = layout.orientation === "landscape" || (layout.orientation === "auto" && shown.width > shown.height);
  const pageWidth = landscape ? paper.height : paper.width;
  const pageHeight = landscape ? paper.width : paper.height;
  const margin = Math.max(0, Math.min(layout.margin, Math.min(pageWidth, pageHeight) / 2 - 10));
  const boxW = pageWidth - 2 * margin;
  const boxH = pageHeight - 2 * margin;
  const scale = Math.min(boxW / shown.width, boxH / shown.height);
  const width = shown.width * scale;
  const height = shown.height * scale;
  return { pageWidth, pageHeight, x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height };
}

/** Draws an embedded image into a box, honouring its EXIF orientation. */
export function drawOriented(page: PDFPage, image: PDFImage, orientation: number, box: { x: number; y: number; width: number; height: number }): void {
  const key = page.node.newXObject("Image", image.ref);
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(...orientationMatrix(orientation, box.x, box.y, box.width, box.height)),
    drawObject(key),
    popGraphicsState(),
  );
}

export class UnsupportedImageError extends Error {
  constructor(readonly index: number) {
    super(`Image ${index + 1} is not a JPEG or PNG`);
    this.name = "UnsupportedImageError";
  }
}

/** One page per image, in order. */
export async function imagesToPdf(images: Uint8Array[], layout: ImageLayout, onProgress?: Progress): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const [i, bytes] of images.entries()) {
    const info = readImageInfo(bytes);
    if (!info) throw new UnsupportedImageError(i);
    const image = info.format === "png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const place = placeImage(info, layout);
    const page = doc.addPage([place.pageWidth, place.pageHeight]);
    drawOriented(page, image, info.orientation, place);
    onProgress?.(i + 1, images.length);
  }
  return savePdf(doc);
}

export interface RasterPage {
  bytes: Uint8Array;
  /** Page size in points, as it should appear. */
  width: number;
  height: number;
}

export type InfoValues = Partial<Record<"Title" | "Author" | "Subject" | "Keywords" | "Creator" | "Lang", string>>;

/**
 * A document of full-page images, one per page: the output of the strong
 * compression and the base of searchable PDFs made from photos.
 */
export async function rasterPdf(pages: RasterPage[], info: InfoValues = {}, onProgress?: Progress): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const dict = infoDict(doc);
  for (const [key, value] of Object.entries(info)) {
    if (value) dict.set(PDFName.of(key), PDFHexString.fromText(value));
  }
  for (const [i, raster] of pages.entries()) {
    const info = readImageInfo(raster.bytes);
    if (!info) throw new UnsupportedImageError(i);
    const image = info.format === "png" ? await doc.embedPng(raster.bytes) : await doc.embedJpg(raster.bytes);
    const page = doc.addPage([raster.width, raster.height]);
    drawOriented(page, image, info.orientation, { x: 0, y: 0, width: raster.width, height: raster.height });
    onProgress?.(i + 1, pages.length);
  }
  return savePdf(doc);
}

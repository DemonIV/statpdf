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
import { displaySize, readImageInfo, type ImageInfo } from "./image-info";
import type { Progress } from "./pages";

// Images to PDF. JPEGs are embedded byte for byte (no re-compression) and
// their EXIF orientation is applied by the drawing matrix, so a phone photo
// stands upright without losing quality. PNGs are embedded losslessly.

export { displaySize, readImageInfo, type ImageFormat, type ImageInfo } from "./image-info";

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

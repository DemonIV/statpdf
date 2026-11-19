import { BlendMode, LineCapStyle, LineJoinStyle, rgb, setLineJoin, type PDFImage } from "@cantoo/pdf-lib";
import { drawInFrame, hexColor, itemMatrix, loadPdf, pageView, savePdf } from "./core";
import { baselineOffset, FontSet, fontFile, type FontFamily, type FontLoader } from "./fonts";
import { readImageInfo } from "./images";
import type { SourceFile } from "./pages";

// Items added in the editor and the signer, written onto the pages. All
// positions are view coordinates in points (origin at the top left of the
// page as seen), so what the user placed on screen lands in the same spot
// on rotated and cropped pages.

interface Placed {
  /** Zero-based page index. */
  page: number;
}

interface Boxed extends Placed {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextItem extends Placed {
  kind: "text";
  /** Top-left corner of the first line box. */
  x: number;
  y: number;
  /** Lines are separated by "\n"; nothing is wrapped automatically. */
  text: string;
  family: FontFamily;
  bold: boolean;
  size: number;
  color: string;
}

export interface RectItem extends Boxed {
  kind: "rect";
  stroke: string;
  strokeWidth: number;
  fill: string | null;
}

export interface HighlightItem extends Boxed {
  kind: "highlight";
  color: string;
}

export interface WhiteoutItem extends Boxed {
  kind: "whiteout";
  color: string;
}

export interface InkItem extends Placed {
  kind: "ink";
  /** Each stroke is a list of [x, y] points. */
  strokes: [number, number][][];
  color: string;
  width: number;
}

export interface ImageItem extends Boxed {
  kind: "image";
  bytes: Uint8Array;
}

export type EditItem = TextItem | RectItem | HighlightItem | WhiteoutItem | InkItem | ImageItem;

/** Line height used by the editor's text boxes, as a multiple of the font size. */
export const LINE_HEIGHT = 1.2;
/**
 * Highlights multiply with the page, as a highlighter pen does: white turns
 * the pen's colour and text stays dark, with no transparency needed. The
 * editor previews them with `mix-blend-mode: multiply`, which matches.
 */
export const HIGHLIGHT_COLOURS = ["#ffe45c", "#a7f3a0", "#ffb3d9", "#9fd8ff"] as const;

const colour = (hex: string) => {
  const { r, g, b } = hexColor(hex);
  return rgb(r, g, b);
};

/** Draws `items` in order (later items on top) and returns the new file. */
export async function applyEdits(file: SourceFile, items: EditItem[], fonts: FontLoader): Promise<Uint8Array> {
  const doc = await loadPdf(file.bytes, file);
  const pages = doc.getPages();
  const fontSet = new FontSet(doc, fonts);
  const images = new Map<Uint8Array, PDFImage>();

  for (const item of items) {
    const page = pages[item.page];
    if (!page) throw new RangeError(`No page ${item.page}`);
    const view = pageView(page);
    switch (item.kind) {
      case "text": {
        const { font, metrics } = await fontSet.get(fontFile(item.family, item.bold));
        const first = baselineOffset(metrics, item.size, LINE_HEIGHT);
        const lines = item.text.split(/\r?\n/);
        lines.forEach((line, i) => {
          if (!line) return;
          const baseline = item.y + first + i * LINE_HEIGHT * item.size;
          drawInFrame(page, itemMatrix(view, item.x, baseline), () =>
            page.drawText(line, { x: 0, y: 0, size: item.size, font, color: colour(item.color) }),
          );
        });
        break;
      }
      case "rect":
        drawInFrame(page, itemMatrix(view, item.x, item.y + item.height), () =>
          page.drawRectangle({
            x: 0,
            y: 0,
            width: item.width,
            height: item.height,
            borderColor: colour(item.stroke),
            borderWidth: item.strokeWidth,
            ...(item.fill ? { color: colour(item.fill) } : {}),
          }),
        );
        break;
      case "highlight":
        drawInFrame(page, itemMatrix(view, item.x, item.y + item.height), () =>
          page.drawRectangle({
            x: 0,
            y: 0,
            width: item.width,
            height: item.height,
            color: colour(item.color),
            blendMode: BlendMode.Multiply,
          }),
        );
        break;
      case "whiteout":
        drawInFrame(page, itemMatrix(view, item.x, item.y + item.height), () =>
          page.drawRectangle({ x: 0, y: 0, width: item.width, height: item.height, color: colour(item.color) }),
        );
        break;
      case "ink": {
        const path = item.strokes
          .filter((stroke) => stroke.length > 0)
          .map((stroke) => {
            // A single tap still leaves a dot.
            const points = stroke.length === 1 ? [stroke[0], [stroke[0][0] + 0.01, stroke[0][1]]] : stroke;
            return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${round(x)} ${round(y)}`).join(" ");
          })
          .join(" ");
        if (!path) break;
        // drawSvgPath reads y downwards from its origin, as view space does.
        drawInFrame(page, itemMatrix(view, 0, 0), () => {
          page.pushOperators(setLineJoin(LineJoinStyle.Round));
          page.drawSvgPath(path, {
            x: 0,
            y: 0,
            borderColor: colour(item.color),
            borderWidth: item.width,
            borderLineCap: LineCapStyle.Round,
          });
        });
        break;
      }
      case "image": {
        let image = images.get(item.bytes);
        if (!image) {
          const info = readImageInfo(item.bytes);
          if (!info) throw new Error("Only JPEG and PNG images can be placed");
          image = info.format === "png" ? await doc.embedPng(item.bytes) : await doc.embedJpg(item.bytes);
          images.set(item.bytes, image);
        }
        const embedded = image;
        drawInFrame(page, itemMatrix(view, item.x, item.y + item.height), () =>
          page.drawImage(embedded, { x: 0, y: 0, width: item.width, height: item.height }),
        );
        break;
      }
    }
  }
  return savePdf(doc);
}

const round = (v: number) => Math.round(v * 100) / 100;

import type { EditItem, ImageItem, InkItem } from "@/lib/pdf/edit";
import type { FontFamily } from "@/lib/pdf/fonts";

// The editor's state: items in page view coordinates (points, origin at the
// top left of the page as seen), exactly what applyEdits writes.

export type Item = EditItem & { id: string };
export type Tool = "select" | "text" | "ink" | "rect" | "highlight" | "whiteout";

export interface TextStyle {
  family: FontFamily;
  bold: boolean;
  size: number;
  color: string;
}

export interface Styles {
  text: TextStyle;
  ink: { color: string; width: number };
  rect: { stroke: string; width: number };
  highlight: { color: string };
}

/** CSS font families backed by the same files that are embedded in the PDF. */
export const CSS_FAMILY: Record<FontFamily, string> = {
  sans: "'SPDF Sans', Arial, sans-serif",
  serif: "'SPDF Serif', 'Times New Roman', serif",
  hand: "'SPDF Hand', cursive",
};

export const FONT_FACES = `
@font-face{font-family:'SPDF Sans';src:url(/fonts/Arimo-Regular.ttf) format('truetype');font-weight:400;font-display:block}
@font-face{font-family:'SPDF Sans';src:url(/fonts/Arimo-Bold.ttf) format('truetype');font-weight:700;font-display:block}
@font-face{font-family:'SPDF Serif';src:url(/fonts/Tinos-Regular.ttf) format('truetype');font-weight:400;font-display:block}
@font-face{font-family:'SPDF Serif';src:url(/fonts/Tinos-Bold.ttf) format('truetype');font-weight:700;font-display:block}
@font-face{font-family:'SPDF Hand';src:url(/fonts/Caveat-Regular.ttf) format('truetype');font-weight:400;font-display:block}
`;

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function inkBounds(item: InkItem): Bounds {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const stroke of item.strokes) {
    for (const [x, y] of stroke) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  const pad = item.width / 2;
  return { x: x0 - pad, y: y0 - pad, width: x1 - x0 + 2 * pad, height: y1 - y0 + 2 * pad };
}

/** Moves an item by (dx, dy) points. */
export function moveItem(item: Item, dx: number, dy: number): Item {
  if (item.kind === "ink") return { ...item, strokes: item.strokes.map((s) => s.map(([x, y]) => [x + dx, y + dy] as [number, number])) };
  return { ...item, x: item.x + dx, y: item.y + dy };
}

/** Items with a box: rectangles, highlights, white boxes and images. */
export type BoxItem = Extract<Item, { width: number; height: number; x: number }>;

export const isBoxed = (item: Item): item is BoxItem =>
  item.kind === "rect" || item.kind === "highlight" || item.kind === "whiteout" || item.kind === "image";

export type ImageEntry = ImageItem & { id: string };

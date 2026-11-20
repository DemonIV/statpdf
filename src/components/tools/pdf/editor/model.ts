import type { EditItem, ImageItem, InkItem } from "@/lib/pdf/edit";
import { CSS_FONT_METRICS } from "@/lib/pdf/edit-style";
import type { FontFamily } from "@/lib/pdf/fonts";
import type { EditableRun } from "@/lib/pdf/text-edit";

// The editor's state: items in page view coordinates (points, origin at the
// top left of the page as seen), exactly what applyEdits writes.

export type Item = EditItem & { id: string };
/** "retext" rewrites text already in the PDF; "text" adds new text. */
export type Tool = "select" | "retext" | "text" | "ink" | "rect" | "highlight" | "whiteout";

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
  if (item.kind === "replace") return item;
  return { ...item, x: item.x + dx, y: item.y + dy };
}

/** Items with a box: rectangles, highlights, white boxes and images. */
export type BoxItem = Extract<Item, { width: number; height: number; x: number }>;

export const isBoxed = (item: Item): item is BoxItem =>
  item.kind === "rect" || item.kind === "highlight" || item.kind === "whiteout" || item.kind === "image";

export type ImageEntry = ImageItem & { id: string };

export type ReplaceEntry = Extract<Item, { kind: "replace" }>;

export const isReplace = (item: Item): item is ReplaceEntry => item.kind === "replace";

/**
 * Places an element along a run of the page's own text. The element's top
 * left corner lands on the run-space point (x, top) (em; y up), and one em
 * of the run is `size` CSS pixels inside the element, so rotated, skewed or
 * stretched text is matched exactly.
 */
export function runFrame(run: EditableRun, scale: number, x: number, top: number): { size: number; transform: string } {
  const m = run.matrix;
  const em = Math.hypot(m[2], m[3]) || 1;
  const e = scale * (m[0] * x + m[2] * top + m[4]);
  const f = scale * (m[1] * x + m[3] * top + m[5]);
  return { size: em * scale, transform: `matrix(${m[0] / em},${m[1] / em},${-m[2] / em},${-m[3] / em},${e},${f})` };
}

/** The editor font closest to a run's font, with the metrics that place its baseline. */
export function runFont(run: EditableRun) {
  const family = run.font.family === "serif" ? "serif" : "sans";
  return {
    family: CSS_FAMILY[family],
    metrics: CSS_FONT_METRICS[family],
    weight: run.font.bold ? 700 : 400,
    style: run.font.italic ? "italic" : "normal",
  };
}

/** The run's box corners in view points, for sampling what lies around it. */
export function runCorners(run: EditableRun, pad = 0.1): [number, number][] {
  const m = run.matrix;
  const at = (x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  return [at(-pad, run.descent - pad), at(run.width + pad, run.descent - pad), at(run.width + pad, run.ascent + pad), at(-pad, run.ascent + pad)];
}

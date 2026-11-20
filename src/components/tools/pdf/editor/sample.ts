// Reads the colour a run of text sits on from the rendered page, so the
// editor can cover the old text while the new text is typed over it.

const MARGIN = 3;

/** The most common colour in a thin ring around a box on the page image; white when unknown. */
export function backgroundAround(image: HTMLImageElement | null, corners: [number, number][], pageWidth: number): string {
  if (!image || !image.complete || image.naturalWidth === 0 || corners.length === 0) return "#ffffff";
  const k = image.naturalWidth / pageWidth;
  const xs = corners.map(([x]) => x * k);
  const ys = corners.map(([, y]) => y * k);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - MARGIN);
  const y0 = Math.max(0, Math.floor(Math.min(...ys)) - MARGIN);
  const x1 = Math.min(image.naturalWidth, Math.ceil(Math.max(...xs)) + MARGIN);
  const y1 = Math.min(image.naturalHeight, Math.ceil(Math.max(...ys)) + MARGIN);
  const width = x1 - x0;
  const height = y1 - y0;
  if (width <= 0 || height <= 0) return "#ffffff";
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return "#ffffff";
    context.drawImage(image, x0, y0, width, height, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height).data;
    const buckets = new Map<number, [number, number, number, number]>();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (x >= MARGIN && x < width - MARGIN && y >= MARGIN && y < height - MARGIN) continue;
        const i = (y * width + x) * 4;
        const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
        const bucket = buckets.get(key) ?? [0, 0, 0, 0];
        bucket[0] += 1;
        bucket[1] += data[i];
        bucket[2] += data[i + 1];
        bucket[3] += data[i + 2];
        buckets.set(key, bucket);
      }
    }
    let best: [number, number, number, number] | null = null;
    for (const bucket of buckets.values()) if (!best || bucket[0] > best[0]) best = bucket;
    if (!best) return "#ffffff";
    const [n, r, g, b] = best;
    const hex = (v: number) => Math.round(v / n).toString(16).padStart(2, "0");
    return `#${hex(r)}${hex(g)}${hex(b)}`;
  } catch {
    return "#ffffff";
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

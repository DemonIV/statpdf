import { quantileSorted, sortedCopy } from "@/lib/stats/descriptive";
import { niceStep } from "./scale";

export interface Bins {
  /** Bin edges; bin i covers [edges[i], edges[i + 1]), the last one is closed. */
  edges: number[];
  counts: number[];
  width: number;
}

/**
 * Histogram bins with a round bin width. The number of bins follows the
 * Freedman-Diaconis rule (Sturges when the IQR is zero).
 */
export function histogramBins(values: readonly number[], maxBins = 30): Bins {
  const sorted = sortedCopy(values.filter(Number.isFinite));
  const n = sorted.length;
  if (n === 0) return { edges: [0, 1], counts: [0], width: 1 };
  const min = sorted[0];
  const max = sorted[n - 1];
  if (min === max) {
    const w = Math.abs(min) * 0.1 || 1;
    return { edges: [min - w / 2, min + w / 2], counts: [n], width: w };
  }

  const iqr = quantileSorted(sorted, 0.75) - quantileSorted(sorted, 0.25);
  const sturges = Math.ceil(Math.log2(n) + 1);
  const fd = iqr > 0 ? Math.ceil((max - min) / (2 * iqr * n ** (-1 / 3))) : sturges;
  const target = Math.max(Math.min(fd, maxBins, Math.max(sturges * 2, 5)), Math.min(5, n));
  const width = niceStep(max - min, target);

  const start = Math.floor(min / width) * width;
  let count = Math.max(1, Math.ceil((max - start) / width - 1e-9));
  if (start + count * width < max) count += 1;
  const edges = Array.from({ length: count + 1 }, (_, i) => Number((start + i * width).toPrecision(12)));
  const counts = new Array<number>(count).fill(0);
  for (const v of sorted) {
    const i = Math.min(count - 1, Math.floor((v - start) / width + 1e-9));
    counts[i] += 1;
  }
  return { edges, counts, width };
}

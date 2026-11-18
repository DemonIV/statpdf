import { mean, pearsonR, sd, variance } from "./descriptive";

export interface ItemStatistics {
  name: string;
  mean: number;
  sd: number;
  /** Scale mean and variance when this item is left out. */
  scaleMeanIfDeleted: number;
  scaleVarianceIfDeleted: number;
  /** Correlation between the item and the sum of the other items. */
  correctedItemTotal: number;
  alphaIfDeleted: number;
}

export interface CronbachAlpha {
  n: number;
  k: number;
  alpha: number;
  /** Alpha computed from the mean inter-item correlation. */
  standardizedAlpha: number;
  meanInterItemCorrelation: number;
  scaleMean: number;
  scaleVariance: number;
  scaleSd: number;
  items: ItemStatistics[];
  /** First half versus second half of the items, as in SPSS. */
  splitHalf: {
    correlation: number;
    spearmanBrown: number;
    guttman: number;
  } | null;
}

function alphaOf(columns: readonly (readonly number[])[]): number {
  const k = columns.length;
  if (k < 2) return NaN;
  const totals = columns[0].map((_, i) => columns.reduce((acc, c) => acc + c[i], 0));
  const itemVariance = columns.reduce((acc, c) => acc + variance(c), 0);
  return (k / (k - 1)) * (1 - itemVariance / variance(totals));
}

/** Cronbach's alpha with the item-total statistics of an SPSS reliability analysis. */
export function cronbachAlpha(columns: readonly (readonly number[])[], names: readonly string[]): CronbachAlpha {
  const k = columns.length;
  const n = columns[0].length;
  const totals = columns[0].map((_, i) => columns.reduce((acc, c) => acc + c[i], 0));
  const scaleVariance = variance(totals);

  let rSum = 0;
  let pairs = 0;
  for (let i = 0; i < k; i += 1) {
    for (let j = i + 1; j < k; j += 1) {
      rSum += pearsonR(columns[i], columns[j]);
      pairs += 1;
    }
  }
  const rBar = rSum / pairs;

  const items: ItemStatistics[] = columns.map((column, j) => {
    const rest = columns.filter((_, idx) => idx !== j);
    const restTotals = totals.map((t, i) => t - column[i]);
    return {
      name: names[j] ?? `${j + 1}`,
      mean: mean(column),
      sd: sd(column),
      scaleMeanIfDeleted: mean(restTotals),
      scaleVarianceIfDeleted: variance(restTotals),
      correctedItemTotal: pearsonR(column, restTotals),
      alphaIfDeleted: alphaOf(rest),
    };
  });

  let splitHalf: CronbachAlpha["splitHalf"] = null;
  if (k >= 2) {
    const cut = Math.ceil(k / 2);
    const partA = columns[0].map((_, i) => columns.slice(0, cut).reduce((acc, c) => acc + c[i], 0));
    const partB = columns[0].map((_, i) => columns.slice(cut).reduce((acc, c) => acc + c[i], 0));
    const r = pearsonR(partA, partB);
    splitHalf = {
      correlation: r,
      spearmanBrown: (2 * r) / (1 + r),
      guttman: 2 * (1 - (variance(partA) + variance(partB)) / scaleVariance),
    };
  }

  return {
    n,
    k,
    alpha: alphaOf(columns),
    standardizedAlpha: (k * rBar) / (1 + (k - 1) * rBar),
    meanInterItemCorrelation: rBar,
    scaleMean: mean(totals),
    scaleVariance,
    scaleSd: Math.sqrt(scaleVariance),
    items,
    splitHalf,
  };
}

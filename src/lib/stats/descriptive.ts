import { tInv } from "./distributions";

// Descriptive statistics. Formulas match SPSS/Excel: sample variance with
// n − 1, adjusted skewness (G1) and excess kurtosis (G2), type-7 quantiles.

export function sum(x: readonly number[]): number {
  // Neumaier summation keeps precision when magnitudes differ widely.
  let total = 0;
  let comp = 0;
  for (const v of x) {
    const t = total + v;
    comp += Math.abs(total) >= Math.abs(v) ? total - t + v : v - t + total;
    total = t;
  }
  return total + comp;
}

export function mean(x: readonly number[]): number {
  return x.length ? sum(x) / x.length : NaN;
}

/** Sum of squared deviations from the mean. */
export function sumSquares(x: readonly number[], center = mean(x)): number {
  let ss = 0;
  for (const v of x) ss += (v - center) * (v - center);
  return ss;
}

/** Variance; `ddof = 1` gives the sample variance, `0` the population variance. */
export function variance(x: readonly number[], ddof = 1): number {
  const n = x.length;
  if (n - ddof <= 0) return NaN;
  return sumSquares(x) / (n - ddof);
}

export function sd(x: readonly number[], ddof = 1): number {
  return Math.sqrt(variance(x, ddof));
}

export function sortedCopy(x: readonly number[]): number[] {
  return [...x].sort((a, b) => a - b);
}

/** Quantile of already sorted data by linear interpolation (R type 7, Excel QUARTILE.INC). */
export function quantileSorted(sorted: readonly number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  const h = (n - 1) * p;
  const lo = Math.floor(h);
  const hi = Math.min(lo + 1, n - 1);
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
}

export function median(x: readonly number[]): number {
  return quantileSorted(sortedCopy(x), 0.5);
}

/** Most frequent value(s); empty when every value occurs once. */
export function modes(x: readonly number[]): number[] {
  const counts = new Map<number, number>();
  let best = 0;
  for (const v of x) {
    const c = (counts.get(v) ?? 0) + 1;
    counts.set(v, c);
    if (c > best) best = c;
  }
  if (best <= 1) return [];
  return [...counts.entries()]
    .filter(([, c]) => c === best)
    .map(([v]) => v)
    .sort((a, b) => a - b);
}

/** Adjusted Fisher-Pearson skewness G1 (SPSS, Excel SKEW). Needs n ≥ 3. */
export function skewness(x: readonly number[]): number {
  const n = x.length;
  if (n < 3) return NaN;
  const m = mean(x);
  const s = sd(x);
  if (!(s > 0)) return NaN;
  let acc = 0;
  for (const v of x) acc += ((v - m) / s) ** 3;
  return (n / ((n - 1) * (n - 2))) * acc;
}

/** Excess kurtosis G2 (SPSS, Excel KURT). Needs n ≥ 4. */
export function kurtosis(x: readonly number[]): number {
  const n = x.length;
  if (n < 4) return NaN;
  const m = mean(x);
  const s = sd(x);
  if (!(s > 0)) return NaN;
  let acc = 0;
  for (const v of x) acc += ((v - m) / s) ** 4;
  return (
    ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * acc -
    (3 * (n - 1) ** 2) / ((n - 2) * (n - 3))
  );
}

export function seSkewness(n: number): number {
  return n < 3 ? NaN : Math.sqrt((6 * n * (n - 1)) / ((n - 2) * (n + 1) * (n + 3)));
}

export function seKurtosis(n: number): number {
  return n < 4 ? NaN : 2 * seSkewness(n) * Math.sqrt((n * n - 1) / ((n - 3) * (n + 5)));
}

export interface RankResult {
  /** Rank of each observation, in input order; ties share the average rank. */
  ranks: number[];
  /** Size of every group of tied values (only groups larger than one). */
  ties: number[];
}

export function rank(x: readonly number[]): RankResult {
  const order = x.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(x.length);
  const ties: number[] = [];
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && order[j + 1].v === order[i].v) j += 1;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) ranks[order[k].i] = avg;
    if (j > i) ties.push(j - i + 1);
    i = j + 1;
  }
  return { ranks, ties };
}

export interface Descriptives {
  n: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  sd: number;
  variance: number;
  sdPopulation: number;
  variancePopulation: number;
  sem: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  skewness: number;
  seSkewness: number;
  kurtosis: number;
  seKurtosis: number;
  /** Coefficient of variation (sd / mean); NaN when the mean is zero. */
  cv: number;
  /** Defined only when every value is positive. */
  geometricMean: number;
  ciLevel: number;
  ciLower: number;
  ciUpper: number;
  /** Tukey fences at 1.5 × IQR. */
  lowerFence: number;
  upperFence: number;
  outliers: number[];
}

export function describe(x: readonly number[], ciLevel = 0.95): Descriptives {
  const n = x.length;
  const sorted = sortedCopy(x);
  const m = mean(x);
  const v = variance(x);
  const s = Math.sqrt(v);
  const sem = s / Math.sqrt(n);
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const tCrit = n > 1 ? tInv(1 - (1 - ciLevel) / 2, n - 1) : NaN;
  const allPositive = n > 0 && sorted[0] > 0;

  return {
    n,
    sum: sum(x),
    mean: m,
    median: quantileSorted(sorted, 0.5),
    modes: modes(x),
    sd: s,
    variance: v,
    sdPopulation: sd(x, 0),
    variancePopulation: variance(x, 0),
    sem,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    q1,
    q3,
    iqr,
    skewness: skewness(x),
    seSkewness: seSkewness(n),
    kurtosis: kurtosis(x),
    seKurtosis: seKurtosis(n),
    cv: m !== 0 ? s / m : NaN,
    geometricMean: allPositive ? Math.exp(mean(x.map((val) => Math.log(val)))) : NaN,
    ciLevel,
    ciLower: m - tCrit * sem,
    ciUpper: m + tCrit * sem,
    lowerFence,
    upperFence,
    outliers: sorted.filter((val) => val < lowerFence || val > upperFence),
  };
}

/** Pearson product-moment correlation of two equally long series. */
export function pearsonR(x: readonly number[], y: readonly number[]): number {
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < x.length; i += 1) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  return sxy / Math.sqrt(sxx * syy);
}

/** Sample covariance. */
export function covariance(x: readonly number[], y: readonly number[]): number {
  const mx = mean(x);
  const my = mean(y);
  let acc = 0;
  for (let i = 0; i < x.length; i += 1) acc += (x[i] - mx) * (y[i] - my);
  return acc / (x.length - 1);
}

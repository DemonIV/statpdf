import type { Pairwise } from "./anova";
import { mean, median, rank } from "./descriptive";
import { chi2Sf, normalCdf, normalSf } from "./distributions";
import type { Alternative } from "./ttests";

function tieTerm(ties: readonly number[]): number {
  return ties.reduce((acc, t) => acc + (t * t * t - t), 0);
}

/** One- or two-sided p-value of a z statistic. */
function zPValue(z: number, alternative: Alternative): number {
  if (alternative === "less") return normalCdf(z);
  if (alternative === "greater") return normalSf(z);
  return Math.min(1, 2 * normalSf(Math.abs(z)));
}

// ── Mann-Whitney U ────────────────────────────────────────────────────────

export interface MannWhitney {
  n1: number;
  n2: number;
  /** U for group 1 and group 2; `u` is the smaller, as SPSS reports. */
  u1: number;
  u2: number;
  u: number;
  rankSum1: number;
  rankSum2: number;
  meanRank1: number;
  meanRank2: number;
  median1: number;
  median2: number;
  /** z without continuity correction (SPSS); sign follows group 1 − group 2. */
  z: number;
  p: number;
  /** z and p with the continuity correction (R's default). */
  zCorrected: number;
  pCorrected: number;
  /** Exact p-value; available without ties and for small samples. */
  pExact: number | null;
  hasTies: boolean;
  /** r = |z| / √N. */
  r: number;
  /** Rank-biserial correlation, positive when group 1 ranks higher. */
  rankBiserial: number;
}

/** Number of ways to choose `size` ranks out of 1..total with each possible rank sum. */
function rankSumCounts(total: number, size: number): number[] {
  const maxSum = (size * (2 * total - size + 1)) / 2;
  const dp: number[][] = Array.from({ length: size + 1 }, () => new Array<number>(maxSum + 1).fill(0));
  dp[0][0] = 1;
  for (let item = 1; item <= total; item += 1) {
    for (let j = Math.min(size, item); j >= 1; j -= 1) {
      for (let s = maxSum; s >= item; s -= 1) dp[j][s] += dp[j - 1][s - item];
    }
  }
  return dp[size];
}

export function mannWhitney(
  x: readonly number[],
  y: readonly number[],
  alternative: Alternative = "two-sided",
): MannWhitney {
  const n1 = x.length;
  const n2 = y.length;
  const total = n1 + n2;
  const { ranks, ties } = rank([...x, ...y]);
  const rankSum1 = ranks.slice(0, n1).reduce((a, b) => a + b, 0);
  const rankSum2 = ranks.slice(n1).reduce((a, b) => a + b, 0);
  const u1 = rankSum1 - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const center = (n1 * n2) / 2;
  const sigma = Math.sqrt(((n1 * n2) / 12) * (total + 1 - tieTerm(ties) / (total * (total - 1))));

  const z = (u1 - center) / sigma;
  const shift = alternative === "two-sided" ? Math.sign(u1 - center) * 0.5 : alternative === "greater" ? 0.5 : -0.5;
  const zCorrected = (u1 - center - shift) / sigma;

  let pExact: number | null = null;
  const hasTies = ties.length > 0;
  if (!hasTies && n1 <= 25 && n2 <= 25) {
    const counts = rankSumCounts(total, n1);
    const totalWays = counts.reduce((a, b) => a + b, 0);
    const offset = (n1 * (n1 + 1)) / 2;
    const cdf = (u: number) => {
      let acc = 0;
      for (let s = offset; s <= Math.min(offset + u, counts.length - 1); s += 1) acc += counts[s];
      return acc / totalWays;
    };
    if (alternative === "two-sided") pExact = Math.min(1, 2 * cdf(Math.min(u1, u2)));
    else if (alternative === "less") pExact = cdf(u1);
    else pExact = cdf(u2);
  }

  return {
    n1,
    n2,
    u1,
    u2,
    u: Math.min(u1, u2),
    rankSum1,
    rankSum2,
    meanRank1: rankSum1 / n1,
    meanRank2: rankSum2 / n2,
    median1: median(x),
    median2: median(y),
    z,
    p: zPValue(z, alternative),
    zCorrected,
    pCorrected: zPValue(zCorrected, alternative),
    pExact,
    hasTies,
    r: Math.abs(z) / Math.sqrt(total),
    rankBiserial: (u1 - u2) / (n1 * n2),
  };
}

// ── Wilcoxon signed-rank ──────────────────────────────────────────────────

export interface WilcoxonSignedRank {
  /** Pairs entered and pairs with a non-zero difference. */
  nPairs: number;
  n: number;
  zeros: number;
  positiveCount: number;
  negativeCount: number;
  /** Sum of ranks where second > first, and where second < first. */
  wPositive: number;
  wNegative: number;
  meanRankPositive: number;
  meanRankNegative: number;
  median1: number;
  median2: number;
  /** z without continuity correction (SPSS); positive when second > first dominates. */
  z: number;
  p: number;
  zCorrected: number;
  pCorrected: number;
  pExact: number | null;
  hasTies: boolean;
  /** r = |z| / √n, n = non-zero pairs. */
  r: number;
  /** Matched-pairs rank-biserial correlation. */
  rankBiserial: number;
}

/**
 * Wilcoxon signed-rank test on the differences `second − first`.
 * "greater" means the second measurement tends to be larger.
 */
export function wilcoxonSignedRank(
  first: readonly number[],
  second: readonly number[],
  alternative: Alternative = "two-sided",
): WilcoxonSignedRank {
  const diffs = second.map((v, i) => v - first[i]).filter((d) => d !== 0);
  const n = diffs.length;
  const { ranks, ties } = rank(diffs.map((d) => Math.abs(d)));
  let wPositive = 0;
  let wNegative = 0;
  let positiveCount = 0;
  let negativeCount = 0;
  diffs.forEach((d, i) => {
    if (d > 0) {
      wPositive += ranks[i];
      positiveCount += 1;
    } else {
      wNegative += ranks[i];
      negativeCount += 1;
    }
  });
  const center = (n * (n + 1)) / 4;
  const sigma = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24 - tieTerm(ties) / 48);
  const z = (wPositive - center) / sigma;
  const shift =
    alternative === "two-sided" ? Math.sign(wPositive - center) * 0.5 : alternative === "greater" ? 0.5 : -0.5;
  const zCorrected = (wPositive - center - shift) / sigma;

  let pExact: number | null = null;
  const hasTies = ties.length > 0;
  if (!hasTies && n > 0 && n <= 50) {
    const maxSum = (n * (n + 1)) / 2;
    const counts = new Array<number>(maxSum + 1).fill(0);
    counts[0] = 1;
    for (let item = 1; item <= n; item += 1) {
      for (let s = maxSum; s >= item; s -= 1) counts[s] += counts[s - item];
    }
    const totalWays = 2 ** n;
    const cdf = (w: number) => {
      let acc = 0;
      for (let s = 0; s <= w; s += 1) acc += counts[s];
      return acc / totalWays;
    };
    if (alternative === "two-sided") pExact = Math.min(1, 2 * cdf(Math.min(wPositive, wNegative)));
    else if (alternative === "greater") pExact = cdf(wNegative);
    else pExact = cdf(wPositive);
  }

  return {
    nPairs: first.length,
    n,
    zeros: first.length - n,
    positiveCount,
    negativeCount,
    wPositive,
    wNegative,
    meanRankPositive: positiveCount ? wPositive / positiveCount : NaN,
    meanRankNegative: negativeCount ? wNegative / negativeCount : NaN,
    median1: median(first),
    median2: median(second),
    z,
    p: zPValue(z, alternative),
    zCorrected,
    pCorrected: zPValue(zCorrected, alternative),
    pExact,
    hasTies,
    r: Math.abs(z) / Math.sqrt(n),
    rankBiserial: n > 0 ? (wPositive - wNegative) / ((n * (n + 1)) / 2) : NaN,
  };
}

// ── Kruskal-Wallis ────────────────────────────────────────────────────────

export interface KruskalWallis {
  k: number;
  n: number;
  groups: { n: number; meanRank: number; median: number }[];
  /** Tie-corrected H. */
  H: number;
  df: number;
  p: number;
  /** ε² = H / (n − 1). */
  epsilonSquared: number;
  /** Dunn's test with Bonferroni-adjusted p-values. `statistic` is z. */
  dunn: Pairwise[];
}

export function kruskalWallis(groups: readonly (readonly number[])[]): KruskalWallis {
  const k = groups.length;
  const all = groups.flat();
  const n = all.length;
  const { ranks, ties } = rank(all);
  const meanRanks: number[] = [];
  let offset = 0;
  let h = 0;
  for (const g of groups) {
    const sumRanks = ranks.slice(offset, offset + g.length).reduce((a, b) => a + b, 0);
    meanRanks.push(sumRanks / g.length);
    h += (sumRanks * sumRanks) / g.length;
    offset += g.length;
  }
  h = (12 / (n * (n + 1))) * h - 3 * (n + 1);
  const correction = 1 - tieTerm(ties) / (n * n * n - n);
  const H = h / correction;
  const df = k - 1;

  const comparisons = (k * (k - 1)) / 2;
  const base = (n * (n + 1)) / 12 - tieTerm(ties) / (12 * (n - 1));
  const dunn: Pairwise[] = [];
  for (let a = 0; a < k; a += 1) {
    for (let b = a + 1; b < k; b += 1) {
      const diff = meanRanks[a] - meanRanks[b];
      const se = Math.sqrt(base * (1 / groups[a].length + 1 / groups[b].length));
      const z = diff / se;
      dunn.push({
        a,
        b,
        diff,
        se,
        statistic: z,
        df: NaN,
        p: Math.min(1, 2 * normalSf(Math.abs(z)) * comparisons),
        ciLower: NaN,
        ciUpper: NaN,
      });
    }
  }

  return {
    k,
    n,
    groups: groups.map((g, i) => ({ n: g.length, meanRank: meanRanks[i], median: median(g) })),
    H,
    df,
    p: chi2Sf(H, df),
    epsilonSquared: H / (n - 1),
    dunn,
  };
}

// ── Friedman ──────────────────────────────────────────────────────────────

export interface Friedman {
  n: number;
  k: number;
  conditions: { meanRank: number; median: number; mean: number }[];
  chi2: number;
  df: number;
  p: number;
  kendallW: number;
  /** Wilcoxon signed-rank comparisons with Bonferroni-adjusted p. `statistic` is z. */
  pairwise: Pairwise[];
}

/** Friedman test. `data[i][j]` is subject i under condition j. */
export function friedman(data: readonly (readonly number[])[]): Friedman {
  const n = data.length;
  const k = data[0].length;
  const rankSums = new Array<number>(k).fill(0);
  let tieSum = 0;
  for (const row of data) {
    const { ranks, ties } = rank(row);
    ranks.forEach((r, j) => {
      rankSums[j] += r;
    });
    tieSum += tieTerm(ties);
  }
  const raw =
    (12 / (n * k * (k + 1))) * rankSums.reduce((acc, r) => acc + r * r, 0) - 3 * n * (k + 1);
  const chi2 = raw / (1 - tieSum / (n * k * (k * k - 1)));
  const df = k - 1;

  const columns = Array.from({ length: k }, (_, j) => data.map((row) => row[j]));
  const comparisons = (k * (k - 1)) / 2;
  const pairwise: Pairwise[] = [];
  for (let a = 0; a < k; a += 1) {
    for (let b = a + 1; b < k; b += 1) {
      const w = wilcoxonSignedRank(columns[a], columns[b]);
      pairwise.push({
        a,
        b,
        diff: mean(columns[a]) - mean(columns[b]),
        se: NaN,
        statistic: w.z,
        df: NaN,
        p: Math.min(1, (w.pExact ?? w.p) * comparisons),
        ciLower: NaN,
        ciUpper: NaN,
      });
    }
  }

  return {
    n,
    k,
    conditions: columns.map((c, j) => ({ meanRank: rankSums[j] / n, median: median(c), mean: mean(c) })),
    chi2,
    df,
    p: chi2Sf(chi2, df),
    kendallW: chi2 / (n * (k - 1)),
    pairwise,
  };
}

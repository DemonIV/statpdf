import { mean, pearsonR, sd, variance } from "./descriptive";
import { fSf, normalInv, tCdf, tInv, tSf, tTwoTailed } from "./distributions";

export type Alternative = "two-sided" | "less" | "greater";

export interface Summary {
  n: number;
  mean: number;
  sd: number;
}

export function summarize(x: readonly number[]): Summary {
  return { n: x.length, mean: mean(x), sd: sd(x) };
}

/** p-value of a t statistic for the chosen alternative. */
export function tPValue(t: number, df: number, alternative: Alternative): number {
  if (alternative === "less") return tCdf(t, df);
  if (alternative === "greater") return tSf(t, df);
  return tTwoTailed(t, df);
}

/** Confidence interval for an estimate with a t-distributed pivot. */
export function tInterval(
  estimate: number,
  se: number,
  df: number,
  level: number,
  alternative: Alternative = "two-sided",
): [number, number] {
  if (alternative === "less") return [-Infinity, estimate + tInv(level, df) * se];
  if (alternative === "greater") return [estimate - tInv(level, df) * se, Infinity];
  const crit = tInv(1 - (1 - level) / 2, df);
  return [estimate - crit * se, estimate + crit * se];
}

export interface TResult {
  t: number;
  df: number;
  p: number;
  se: number;
  ci: [number, number];
}

export interface OneSampleT extends TResult {
  n: number;
  mean: number;
  sd: number;
  meanDiff: number;
  /** Cohen's d = (mean − μ0) / sd. */
  d: number;
}

export function oneSampleT(
  sample: Summary,
  mu0: number,
  alternative: Alternative = "two-sided",
  level = 0.95,
): OneSampleT {
  const { n, mean: m, sd: s } = sample;
  const df = n - 1;
  const se = s / Math.sqrt(n);
  const diff = m - mu0;
  const t = diff / se;
  return {
    n,
    mean: m,
    sd: s,
    meanDiff: diff,
    se,
    t,
    df,
    p: tPValue(t, df, alternative),
    ci: tInterval(diff, se, df, level, alternative),
    d: diff / s,
  };
}

export interface IndependentT {
  group1: Summary;
  group2: Summary;
  meanDiff: number;
  /** Equal variances assumed (Student). */
  student: TResult;
  /** Equal variances not assumed (Welch–Satterthwaite). */
  welch: TResult;
  pooledSd: number;
  /** Cohen's d with the pooled standard deviation. */
  d: number;
  /** Hedges' g: d corrected for small-sample bias. */
  g: number;
  /** Approximate confidence interval for d. */
  dCi: [number, number];
}

export function independentT(
  group1: Summary,
  group2: Summary,
  alternative: Alternative = "two-sided",
  level = 0.95,
): IndependentT {
  const { n: n1, mean: m1, sd: s1 } = group1;
  const { n: n2, mean: m2, sd: s2 } = group2;
  const diff = m1 - m2;
  const v1 = s1 * s1;
  const v2 = s2 * s2;

  const dfStudent = n1 + n2 - 2;
  const pooledVar = ((n1 - 1) * v1 + (n2 - 1) * v2) / dfStudent;
  const seStudent = Math.sqrt(pooledVar * (1 / n1 + 1 / n2));
  const tStudent = diff / seStudent;

  const a = v1 / n1;
  const b = v2 / n2;
  const seWelch = Math.sqrt(a + b);
  const dfWelch = (a + b) ** 2 / ((a * a) / (n1 - 1) + (b * b) / (n2 - 1));
  const tWelch = diff / seWelch;

  const pooledSd = Math.sqrt(pooledVar);
  const d = diff / pooledSd;
  const correction = 1 - 3 / (4 * dfStudent - 1);
  const seD = Math.sqrt((n1 + n2) / (n1 * n2) + (d * d) / (2 * (n1 + n2)));
  const z = normalInv(1 - (1 - level) / 2);

  return {
    group1,
    group2,
    meanDiff: diff,
    student: {
      t: tStudent,
      df: dfStudent,
      p: tPValue(tStudent, dfStudent, alternative),
      se: seStudent,
      ci: tInterval(diff, seStudent, dfStudent, level, alternative),
    },
    welch: {
      t: tWelch,
      df: dfWelch,
      p: tPValue(tWelch, dfWelch, alternative),
      se: seWelch,
      ci: tInterval(diff, seWelch, dfWelch, level, alternative),
    },
    pooledSd,
    d,
    g: d * correction,
    dCi: [d - z * seD, d + z * seD],
  };
}

export interface PairedT extends TResult {
  n: number;
  first: Summary;
  second: Summary;
  /** Mean of (first − second). */
  meanDiff: number;
  sdDiff: number;
  /** Correlation between the two measurements. */
  r: number;
  /** d_z = mean difference / sd of the differences. */
  dz: number;
}

export function pairedT(
  first: readonly number[],
  second: readonly number[],
  alternative: Alternative = "two-sided",
  level = 0.95,
): PairedT {
  const n = first.length;
  const diffs = first.map((v, i) => v - second[i]);
  const meanDiff = mean(diffs);
  const sdDiff = sd(diffs);
  const se = sdDiff / Math.sqrt(n);
  const df = n - 1;
  const t = meanDiff / se;
  return {
    n,
    first: summarize(first),
    second: summarize(second),
    meanDiff,
    sdDiff,
    se,
    t,
    df,
    p: tPValue(t, df, alternative),
    ci: tInterval(meanDiff, se, df, level, alternative),
    r: pearsonR(first, second),
    dz: meanDiff / sdDiff,
  };
}

export interface LeveneResult {
  F: number;
  df1: number;
  df2: number;
  p: number;
}

/**
 * Levene's test for homogeneity of variance. `center: "mean"` is the classic
 * form SPSS reports; `"median"` is the Brown–Forsythe variant.
 */
export function leveneTest(
  groups: readonly (readonly number[])[],
  center: "mean" | "median" = "mean",
): LeveneResult {
  const deviations = groups.map((g) => {
    const sorted = [...g].sort((a, b) => a - b);
    const mid =
      center === "mean"
        ? mean(g)
        : sorted.length % 2
          ? sorted[(sorted.length - 1) / 2]
          : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    return g.map((v) => Math.abs(v - mid));
  });
  const k = deviations.length;
  const total = deviations.reduce((acc, g) => acc + g.length, 0);
  const grand = mean(deviations.flat());
  let between = 0;
  let within = 0;
  for (const g of deviations) {
    const m = mean(g);
    between += g.length * (m - grand) ** 2;
    within += variance(g) * (g.length - 1);
  }
  const df1 = k - 1;
  const df2 = total - k;
  const F = between / df1 / (within / df2);
  return { F, df1, df2, p: fSf(F, df1, df2) };
}

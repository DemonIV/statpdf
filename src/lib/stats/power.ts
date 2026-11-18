import { chi2Inv, fInv, ncChi2Cdf, ncFCdf, ncTCdf, normalCdf, normalInv, tInv } from "./distributions";

// Statistical power and required sample sizes. t, F and chi-square tests use
// the exact noncentral distributions (as G*Power does); correlation and
// proportions use the standard normal approximations.

export type Tails = 1 | 2;

function powerFromNoncentralT(df: number, ncp: number, alpha: number, tails: Tails): number {
  if (df < 1) return NaN;
  const crit = tInv(1 - alpha / tails, df);
  const d = Math.abs(ncp);
  const upper = 1 - ncTCdf(crit, df, d);
  return tails === 2 ? upper + ncTCdf(-crit, df, d) : upper;
}

/** Independent samples t-test; d is Cohen's d. */
export function powerIndependentT(d: number, n1: number, n2: number, alpha = 0.05, tails: Tails = 2): number {
  return powerFromNoncentralT(n1 + n2 - 2, d * Math.sqrt((n1 * n2) / (n1 + n2)), alpha, tails);
}

/** Paired or one-sample t-test; dz is the standardized mean difference. */
export function powerPairedT(dz: number, n: number, alpha = 0.05, tails: Tails = 2): number {
  return powerFromNoncentralT(n - 1, dz * Math.sqrt(n), alpha, tails);
}

/** One-way ANOVA with k groups and total sample size n; f is Cohen's f. */
export function powerAnova(f: number, k: number, n: number, alpha = 0.05): number {
  const df1 = k - 1;
  const df2 = n - k;
  if (df2 < 1) return NaN;
  return 1 - ncFCdf(fInv(1 - alpha, df1, df2), df1, df2, f * f * n);
}

/** Multiple regression, test of R² against zero; f2 is Cohen's f². */
export function powerRegression(f2: number, predictors: number, n: number, alpha = 0.05): number {
  const df2 = n - predictors - 1;
  if (df2 < 1) return NaN;
  return 1 - ncFCdf(fInv(1 - alpha, predictors, df2), predictors, df2, f2 * n);
}

/** Chi-square test with effect size w (Cohen) and given degrees of freedom. */
export function powerChiSquare(w: number, df: number, n: number, alpha = 0.05): number {
  return 1 - ncChi2Cdf(chi2Inv(1 - alpha, df), df, w * w * n);
}

/** Pearson correlation against zero, via Fisher's z. */
export function powerCorrelation(r: number, n: number, alpha = 0.05, tails: Tails = 2): number {
  if (n < 4) return NaN;
  const shift = Math.abs(Math.atanh(r)) * Math.sqrt(n - 3);
  const crit = normalInv(1 - alpha / tails);
  return tails === 2 ? normalCdf(shift - crit) + normalCdf(-shift - crit) : normalCdf(shift - crit);
}

/** Two independent proportions with n per group, via Cohen's arcsine effect size h. */
export function powerTwoProportions(p1: number, p2: number, n: number, alpha = 0.05, tails: Tails = 2): number {
  const h = Math.abs(2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2)));
  const shift = h * Math.sqrt(n / 2);
  const crit = normalInv(1 - alpha / tails);
  return tails === 2 ? normalCdf(shift - crit) + normalCdf(-shift - crit) : normalCdf(shift - crit);
}

/**
 * Smallest integer n ≥ min for which `power(n)` reaches the target.
 * Returns null when even a very large sample falls short (effect of zero).
 */
export function requiredN(power: (n: number) => number, target: number, min: number): number | null {
  const limit = 10_000_000;
  let lo = min;
  if (power(lo) >= target) return lo;
  let hi = Math.max(lo * 2, 4);
  while (!(power(hi) >= target)) {
    lo = hi;
    hi *= 2;
    if (hi > limit) return null;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (power(mid) >= target) hi = mid;
    else lo = mid;
  }
  return hi;
}

// ── Survey sample size ────────────────────────────────────────────────────

export interface SurveySampleSize {
  /** Sample size for an infinite population. */
  n0: number;
  /** After the finite population correction; equals n0 when no population is given. */
  n: number;
  /** Yamane's simplified formula; null without a population size. */
  yamane: number | null;
}

/** Cochran's formula for estimating a proportion p within ± margin. */
export function sampleSizeProportion(
  confidence: number,
  margin: number,
  p = 0.5,
  population?: number,
): SurveySampleSize {
  const z = normalInv(1 - (1 - confidence) / 2);
  const n0 = (z * z * p * (1 - p)) / (margin * margin);
  const finite = population && population > 0 ? n0 / (1 + (n0 - 1) / population) : n0;
  return {
    n0,
    n: finite,
    yamane: population && population > 0 ? population / (1 + population * margin * margin) : null,
  };
}

/** Sample size for estimating a mean within ± margin given the standard deviation. */
export function sampleSizeMean(
  confidence: number,
  margin: number,
  sigma: number,
  population?: number,
): SurveySampleSize {
  const z = normalInv(1 - (1 - confidence) / 2);
  const n0 = ((z * sigma) / margin) ** 2;
  const finite = population && population > 0 ? n0 / (1 + (n0 - 1) / population) : n0;
  return { n0, n: finite, yamane: null };
}

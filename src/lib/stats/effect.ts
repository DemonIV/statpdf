import { normalInv, tInv } from "./distributions";

// Effect sizes, conversions between them, and confidence intervals from
// summary statistics.

export type Magnitude = "negligible" | "small" | "medium" | "large";

/** Cohen's (1988) verbal labels. */
export function magnitudeOfD(d: number): Magnitude {
  const a = Math.abs(d);
  return a < 0.2 ? "negligible" : a < 0.5 ? "small" : a < 0.8 ? "medium" : "large";
}

export function magnitudeOfR(r: number): Magnitude {
  const a = Math.abs(r);
  return a < 0.1 ? "negligible" : a < 0.3 ? "small" : a < 0.5 ? "medium" : "large";
}

export function magnitudeOfEta2(eta2: number): Magnitude {
  return eta2 < 0.01 ? "negligible" : eta2 < 0.06 ? "small" : eta2 < 0.14 ? "medium" : "large";
}

/** For w, h (same cut-offs as d on its own scale) and Cramér's V with df = 1. */
export function magnitudeOfW(w: number): Magnitude {
  return magnitudeOfR(w);
}

export interface StandardizedDifference {
  d: number;
  g: number;
  /** Glass's Δ, using the second group's standard deviation. */
  glass: number;
  pooledSd: number;
  seD: number;
  ci: [number, number];
}

export function dFromMeans(
  m1: number,
  s1: number,
  n1: number,
  m2: number,
  s2: number,
  n2: number,
  level = 0.95,
): StandardizedDifference {
  const df = n1 + n2 - 2;
  const pooledSd = Math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / df);
  const d = (m1 - m2) / pooledSd;
  const seD = Math.sqrt((n1 + n2) / (n1 * n2) + (d * d) / (2 * (n1 + n2)));
  const z = normalInv(1 - (1 - level) / 2);
  return {
    d,
    g: d * (1 - 3 / (4 * df - 1)),
    glass: (m1 - m2) / s2,
    pooledSd,
    seD,
    ci: [d - z * seD, d + z * seD],
  };
}

/** d from an independent-samples t statistic. */
export function dFromT(t: number, n1: number, n2: number): number {
  return t * Math.sqrt(1 / n1 + 1 / n2);
}

/** Point-biserial r equivalent of d for two groups. */
export function rFromD(d: number, n1?: number, n2?: number): number {
  const a = n1 && n2 ? (n1 + n2) ** 2 / (n1 * n2) : 4;
  return d / Math.sqrt(d * d + a);
}

export function dFromR(r: number): number {
  return (2 * r) / Math.sqrt(1 - r * r);
}

/** r from a t statistic and its degrees of freedom. */
export function rFromT(t: number, df: number): number {
  return t / Math.sqrt(t * t + df);
}

/** (Partial) eta squared from an F ratio. */
export function eta2FromF(f: number, df1: number, df2: number): number {
  return (f * df1) / (f * df1 + df2);
}

/** Cohen's f from eta squared. */
export function fFromEta2(eta2: number): number {
  return Math.sqrt(eta2 / (1 - eta2));
}

export function eta2FromD(d: number): number {
  const r = rFromD(d);
  return r * r;
}

/** Logit method: d = ln(OR) · √3 / π. */
export function dFromOddsRatio(or: number): number {
  return (Math.log(or) * Math.sqrt(3)) / Math.PI;
}

export function oddsRatioFromD(d: number): number {
  return Math.exp((d * Math.PI) / Math.sqrt(3));
}

// ── Confidence intervals from summary statistics ──────────────────────────

export interface Interval {
  estimate: number;
  se: number;
  lower: number;
  upper: number;
  margin: number;
}

function interval(estimate: number, se: number, crit: number): Interval {
  return { estimate, se, lower: estimate - crit * se, upper: estimate + crit * se, margin: crit * se };
}

/** Mean with unknown population standard deviation (t interval). */
export function ciMean(mean: number, sd: number, n: number, level = 0.95): Interval {
  return interval(mean, sd / Math.sqrt(n), tInv(1 - (1 - level) / 2, n - 1));
}

/** Mean with known population standard deviation (z interval). */
export function ciMeanKnownSigma(mean: number, sigma: number, n: number, level = 0.95): Interval {
  return interval(mean, sigma / Math.sqrt(n), normalInv(1 - (1 - level) / 2));
}

/** Difference between two independent means, Welch's method. */
export function ciMeanDifference(
  m1: number,
  s1: number,
  n1: number,
  m2: number,
  s2: number,
  n2: number,
  level = 0.95,
): Interval & { df: number } {
  const a = (s1 * s1) / n1;
  const b = (s2 * s2) / n2;
  const df = (a + b) ** 2 / ((a * a) / (n1 - 1) + (b * b) / (n2 - 1));
  return { ...interval(m1 - m2, Math.sqrt(a + b), tInv(1 - (1 - level) / 2, df)), df };
}

/** Difference between two independent proportions (Wald, unpooled). */
export function ciProportionDifference(x1: number, n1: number, x2: number, n2: number, level = 0.95): Interval {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  return interval(p1 - p2, se, normalInv(1 - (1 - level) / 2));
}

/** Pearson correlation, Fisher z transformation. */
export function ciCorrelation(r: number, n: number, level = 0.95): Interval {
  const z = Math.atanh(r);
  const se = 1 / Math.sqrt(n - 3);
  const crit = normalInv(1 - (1 - level) / 2);
  const lower = Math.tanh(z - crit * se);
  const upper = Math.tanh(z + crit * se);
  return { estimate: r, se, lower, upper, margin: (upper - lower) / 2 };
}

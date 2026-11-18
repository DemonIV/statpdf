import { betaInv, binomCdf, binomPmf, chi2Sf, normalCdf, normalInv, normalSf } from "./distributions";
import { lchoose } from "./special";
import type { Alternative } from "./ttests";

function zPValue(z: number, alternative: Alternative): number {
  if (alternative === "less") return normalCdf(z);
  if (alternative === "greater") return normalSf(z);
  return Math.min(1, 2 * normalSf(Math.abs(z)));
}

// ── Chi-square test of independence ───────────────────────────────────────

export interface FisherExact {
  pTwoSided: number;
  /** P(first cell ≤ observed) and P(first cell ≥ observed). */
  pLess: number;
  pGreater: number;
}

export interface ChiSquareIndependence {
  rows: number;
  cols: number;
  n: number;
  rowTotals: number[];
  colTotals: number[];
  expected: number[][];
  /** Adjusted standardized residuals. */
  residuals: number[][];
  chi2: number;
  df: number;
  p: number;
  likelihoodRatio: { g2: number; p: number };
  cramersV: number;
  contingencyCoefficient: number;
  minExpected: number;
  /** Number and share of cells with an expected count below 5. */
  lowExpectedCells: number;
  lowExpectedShare: number;
  /** Extras that exist only for 2×2 tables. */
  twoByTwo: {
    phi: number;
    yates: { chi2: number; p: number };
    fisher: FisherExact;
    oddsRatio: number;
    oddsRatioCi: [number, number];
  } | null;
}

/** Fisher's exact test for the 2×2 table [[a, b], [c, d]]. */
export function fisherExact(a: number, b: number, c: number, d: number): FisherExact {
  const r1 = a + b;
  const r2 = c + d;
  const c1 = a + c;
  const n = r1 + r2;
  const logDenominator = lchoose(n, c1);
  const prob = (x: number) => Math.exp(lchoose(r1, x) + lchoose(r2, c1 - x) - logDenominator);
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);
  const observed = prob(a);
  let pTwoSided = 0;
  let pLess = 0;
  let pGreater = 0;
  for (let x = lo; x <= hi; x += 1) {
    const px = prob(x);
    if (px <= observed * (1 + 1e-7)) pTwoSided += px;
    if (x <= a) pLess += px;
    if (x >= a) pGreater += px;
  }
  return { pTwoSided: Math.min(1, pTwoSided), pLess: Math.min(1, pLess), pGreater: Math.min(1, pGreater) };
}

export function chiSquareIndependence(table: readonly (readonly number[])[], level = 0.95): ChiSquareIndependence {
  const rows = table.length;
  const cols = table[0].length;
  const rowTotals = table.map((r) => r.reduce((a, b) => a + b, 0));
  const colTotals = Array.from({ length: cols }, (_, j) => table.reduce((acc, r) => acc + r[j], 0));
  const n = rowTotals.reduce((a, b) => a + b, 0);

  let chi2 = 0;
  let g2 = 0;
  let minExpected = Infinity;
  let lowExpectedCells = 0;
  const expected: number[][] = [];
  const residuals: number[][] = [];
  for (let i = 0; i < rows; i += 1) {
    expected.push([]);
    residuals.push([]);
    for (let j = 0; j < cols; j += 1) {
      const e = (rowTotals[i] * colTotals[j]) / n;
      const o = table[i][j];
      expected[i].push(e);
      chi2 += (o - e) ** 2 / e;
      if (o > 0) g2 += 2 * o * Math.log(o / e);
      minExpected = Math.min(minExpected, e);
      if (e < 5) lowExpectedCells += 1;
      residuals[i].push((o - e) / Math.sqrt(e * (1 - rowTotals[i] / n) * (1 - colTotals[j] / n)));
    }
  }
  const df = (rows - 1) * (cols - 1);

  let twoByTwo: ChiSquareIndependence["twoByTwo"] = null;
  if (rows === 2 && cols === 2) {
    const [[a, b], [c, d]] = table as number[][];
    const product = rowTotals[0] * rowTotals[1] * colTotals[0] * colTotals[1];
    const cross = a * d - b * c;
    const yatesChi2 = (n * Math.max(0, Math.abs(cross) - n / 2) ** 2) / product;
    const z = normalInv(1 - (1 - level) / 2);
    const oddsRatio = (a * d) / (b * c);
    const seLog = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d);
    twoByTwo = {
      phi: cross / Math.sqrt(product),
      yates: { chi2: yatesChi2, p: chi2Sf(yatesChi2, 1) },
      fisher: fisherExact(a, b, c, d),
      oddsRatio,
      oddsRatioCi: [Math.exp(Math.log(oddsRatio) - z * seLog), Math.exp(Math.log(oddsRatio) + z * seLog)],
    };
  }

  return {
    rows,
    cols,
    n,
    rowTotals,
    colTotals,
    expected,
    residuals,
    chi2,
    df,
    p: chi2Sf(chi2, df),
    likelihoodRatio: { g2, p: chi2Sf(g2, df) },
    cramersV: Math.sqrt(chi2 / (n * Math.min(rows - 1, cols - 1))),
    contingencyCoefficient: Math.sqrt(chi2 / (chi2 + n)),
    minExpected,
    lowExpectedCells,
    lowExpectedShare: lowExpectedCells / (rows * cols),
    twoByTwo,
  };
}

// ── Goodness of fit ───────────────────────────────────────────────────────

export interface ChiSquareGoodness {
  n: number;
  k: number;
  expected: number[];
  /** Standardized (Pearson) residuals. */
  residuals: number[];
  chi2: number;
  df: number;
  p: number;
  /** Cohen's w. */
  w: number;
  minExpected: number;
}

/** `proportions` need not sum to one; they are rescaled. Omit them for equal proportions. */
export function chiSquareGoodness(observed: readonly number[], proportions?: readonly number[]): ChiSquareGoodness {
  const k = observed.length;
  const n = observed.reduce((a, b) => a + b, 0);
  const weights = proportions ?? observed.map(() => 1);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const expected = weights.map((w) => (n * w) / weightSum);
  let chi2 = 0;
  const residuals = observed.map((o, i) => {
    chi2 += (o - expected[i]) ** 2 / expected[i];
    return (o - expected[i]) / Math.sqrt(expected[i]);
  });
  return {
    n,
    k,
    expected,
    residuals,
    chi2,
    df: k - 1,
    p: chi2Sf(chi2, k - 1),
    w: Math.sqrt(chi2 / n),
    minExpected: Math.min(...expected),
  };
}

// ── McNemar ───────────────────────────────────────────────────────────────

export interface McNemar {
  /** Discordant pairs: b = yes→no, c = no→yes. */
  b: number;
  c: number;
  chi2: number;
  p: number;
  chi2Corrected: number;
  pCorrected: number;
  pExact: number;
  oddsRatio: number;
}

export function mcnemar(b: number, c: number): McNemar {
  const m = b + c;
  const chi2 = m > 0 ? (b - c) ** 2 / m : 0;
  const chi2Corrected = m > 0 ? Math.max(0, Math.abs(b - c) - 1) ** 2 / m : 0;
  return {
    b,
    c,
    chi2,
    p: chi2Sf(chi2, 1),
    chi2Corrected,
    pCorrected: chi2Sf(chi2Corrected, 1),
    pExact: m > 0 ? Math.min(1, 2 * binomCdf(Math.min(b, c), m, 0.5)) : 1,
    oddsRatio: b / c,
  };
}

// ── Proportions ───────────────────────────────────────────────────────────

/** Wilson score interval for a binomial proportion. */
export function wilsonInterval(x: number, n: number, level = 0.95): [number, number] {
  const z = normalInv(1 - (1 - level) / 2);
  const p = x / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return [Math.max(0, center - half), Math.min(1, center + half)];
}

export function waldInterval(x: number, n: number, level = 0.95): [number, number] {
  const z = normalInv(1 - (1 - level) / 2);
  const p = x / n;
  const half = z * Math.sqrt((p * (1 - p)) / n);
  return [Math.max(0, p - half), Math.min(1, p + half)];
}

/** Clopper-Pearson "exact" interval. */
export function exactInterval(x: number, n: number, level = 0.95): [number, number] {
  const alpha = 1 - level;
  const lower = x === 0 ? 0 : betaInv(alpha / 2, x, n - x + 1);
  const upper = x === n ? 1 : betaInv(1 - alpha / 2, x + 1, n - x);
  return [lower, upper];
}

/** Exact binomial test p-value. Two-sided sums outcomes no more likely than the observed one. */
export function binomialTest(x: number, n: number, p0: number, alternative: Alternative = "two-sided"): number {
  if (alternative === "less") return binomCdf(x, n, p0);
  if (alternative === "greater") return 1 - binomCdf(x - 1, n, p0);
  const observed = binomPmf(x, n, p0);
  let total = 0;
  for (let k = 0; k <= n; k += 1) {
    const pk = binomPmf(k, n, p0);
    if (pk <= observed * (1 + 1e-7)) total += pk;
  }
  return Math.min(1, total);
}

export interface OneProportion {
  x: number;
  n: number;
  pHat: number;
  p0: number;
  z: number;
  p: number;
  pExact: number;
  wilson: [number, number];
  wald: [number, number];
  exact: [number, number];
  /** Cohen's h against p0. */
  h: number;
}

export function oneProportionTest(
  x: number,
  n: number,
  p0: number,
  alternative: Alternative = "two-sided",
  level = 0.95,
): OneProportion {
  const pHat = x / n;
  const z = (pHat - p0) / Math.sqrt((p0 * (1 - p0)) / n);
  return {
    x,
    n,
    pHat,
    p0,
    z,
    p: zPValue(z, alternative),
    pExact: binomialTest(x, n, p0, alternative),
    wilson: wilsonInterval(x, n, level),
    wald: waldInterval(x, n, level),
    exact: exactInterval(x, n, level),
    h: 2 * Math.asin(Math.sqrt(pHat)) - 2 * Math.asin(Math.sqrt(p0)),
  };
}

export interface TwoProportions {
  p1: number;
  p2: number;
  diff: number;
  pooled: number;
  z: number;
  p: number;
  /** Interval for p1 − p2 (unpooled standard error). */
  ci: [number, number];
  h: number;
  /** Risk ratio p1 / p2 and odds ratio. */
  riskRatio: number;
  oddsRatio: number;
}

export function twoProportionTest(
  x1: number,
  n1: number,
  x2: number,
  n2: number,
  alternative: Alternative = "two-sided",
  level = 0.95,
): TwoProportions {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const pooled = (x1 + x2) / (n1 + n2);
  const z = (p1 - p2) / Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  const crit = normalInv(1 - (1 - level) / 2);
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  return {
    p1,
    p2,
    diff: p1 - p2,
    pooled,
    z,
    p: zPValue(z, alternative),
    ci: [p1 - p2 - crit * se, p1 - p2 + crit * se],
    h: 2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2)),
    riskRatio: p1 / p2,
    oddsRatio: (p1 / (1 - p1)) / (p2 / (1 - p2)),
  };
}

// ── Cohen's kappa ─────────────────────────────────────────────────────────

export interface CohenKappa {
  n: number;
  observedAgreement: number;
  expectedAgreement: number;
  kappa: number;
  se: number;
  ci: [number, number];
  /** z test of kappa = 0. */
  z: number;
  p: number;
  /** Linearly weighted kappa, for ordered categories. */
  weightedKappa: number;
}

export function cohenKappa(table: readonly (readonly number[])[], level = 0.95): CohenKappa {
  const k = table.length;
  const rowTotals = table.map((r) => r.reduce((a, b) => a + b, 0));
  const colTotals = Array.from({ length: k }, (_, j) => table.reduce((acc, r) => acc + r[j], 0));
  const n = rowTotals.reduce((a, b) => a + b, 0);

  let po = 0;
  let pe = 0;
  let poW = 0;
  let peW = 0;
  for (let i = 0; i < k; i += 1) {
    po += table[i][i] / n;
    pe += (rowTotals[i] * colTotals[i]) / (n * n);
    for (let j = 0; j < k; j += 1) {
      const w = k > 1 ? 1 - Math.abs(i - j) / (k - 1) : 1;
      poW += (w * table[i][j]) / n;
      peW += (w * rowTotals[i] * colTotals[j]) / (n * n);
    }
  }
  const kappa = (po - pe) / (1 - pe);
  const se = Math.sqrt((po * (1 - po)) / (n * (1 - pe) ** 2));
  // Standard error under the null hypothesis (Fleiss, Cohen & Everitt, 1969)
  let sumNull = 0;
  for (let i = 0; i < k; i += 1) {
    sumNull += (rowTotals[i] * colTotals[i] * (rowTotals[i] + colTotals[i])) / (n * n * n);
  }
  const seNull = Math.sqrt(pe + pe * pe - sumNull) / ((1 - pe) * Math.sqrt(n));
  const zCrit = normalInv(1 - (1 - level) / 2);
  const z = kappa / seNull;
  return {
    n,
    observedAgreement: po,
    expectedAgreement: pe,
    kappa,
    se,
    ci: [kappa - zCrit * se, kappa + zCrit * se],
    z,
    p: Math.min(1, 2 * normalSf(Math.abs(z))),
    weightedKappa: (poW - peW) / (1 - peW),
  };
}

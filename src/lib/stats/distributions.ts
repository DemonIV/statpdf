import { betaI, erfc, gammaP, gammaQ, lchoose, lgamma, simpson, solveMonotone } from "./special";

// Probability distributions used by the tests: density, cumulative
// probability, upper tail ("sf", accurate for tiny p-values) and quantile.

const SQRT_2PI = Math.sqrt(2 * Math.PI);

// ── Normal ────────────────────────────────────────────────────────────────

export function normalPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / SQRT_2PI;
}

export function normalCdf(z: number): number {
  return 0.5 * erfc(-z / Math.SQRT2);
}

/** Upper tail P(Z > z). */
export function normalSf(z: number): number {
  return 0.5 * erfc(z / Math.SQRT2);
}

/**
 * Fast normal CDF (Hart's rational approximation as given by West, 2005),
 * accurate to about 1e-15. Used inside numerical integrals where the
 * incomplete-gamma route would be needlessly slow.
 */
export function phi(x: number): number {
  const ax = Math.abs(x);
  let c: number;
  if (ax > 37) {
    c = 0;
  } else {
    const e = Math.exp((-ax * ax) / 2);
    if (ax < 7.07106781186547) {
      let n = 3.52624965998911e-2 * ax + 0.700383064443688;
      n = n * ax + 6.37396220353165;
      n = n * ax + 33.912866078383;
      n = n * ax + 112.079291497871;
      n = n * ax + 221.213596169931;
      n = n * ax + 220.206867912376;
      let d = 8.83883476483184e-2 * ax + 1.75566716318264;
      d = d * ax + 16.064177579207;
      d = d * ax + 86.7807322029461;
      d = d * ax + 296.564248779674;
      d = d * ax + 637.333633378831;
      d = d * ax + 793.826512519948;
      d = d * ax + 440.413735824752;
      c = (e * n) / d;
    } else {
      let b = ax + 0.65;
      b = ax + 4 / b;
      b = ax + 3 / b;
      b = ax + 2 / b;
      b = ax + 1 / b;
      c = e / b / 2.506628274631;
    }
  }
  return x > 0 ? 1 - c : c;
}

/** Quantile of the standard normal (Acklam's algorithm, then two Halley refinements). */
export function normalInv(p: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  let x: number;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pLow) {
    const q = p - 0.5;
    const r = q * q;
    x =
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x =
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  for (let i = 0; i < 2; i += 1) {
    // Work with whichever tail is smaller to keep full precision.
    const err = p < 0.5 ? normalCdf(x) - p : 1 - p - normalSf(x);
    const u = err * SQRT_2PI * Math.exp((x * x) / 2);
    x -= u / (1 + (x * u) / 2);
  }
  return x;
}

// ── Student t ─────────────────────────────────────────────────────────────

export function tPdf(t: number, df: number): number {
  return Math.exp(
    lgamma((df + 1) / 2) -
      lgamma(df / 2) -
      0.5 * Math.log(df * Math.PI) -
      ((df + 1) / 2) * Math.log1p((t * t) / df),
  );
}

/** Two-tailed probability P(|T| ≥ |t|). */
export function tTwoTailed(t: number, df: number): number {
  if (!Number.isFinite(t)) return Number.isNaN(t) ? NaN : 0;
  return betaI(df / (df + t * t), df / 2, 0.5);
}

export function tSf(t: number, df: number): number {
  if (!Number.isFinite(t)) return Number.isNaN(t) ? NaN : t > 0 ? 0 : 1;
  const tail = 0.5 * tTwoTailed(t, df);
  return t >= 0 ? tail : 1 - tail;
}

export function tCdf(t: number, df: number): number {
  return tSf(-t, df);
}

function expandUpper(f: (x: number) => number, target: number, start: number): number {
  let hi = start;
  for (let i = 0; i < 200 && f(hi) < target; i += 1) hi *= 2;
  return hi;
}

export function tInv(p: number, df: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  if (p < 0.5) return -tInv(1 - p, df);
  const cdf = (t: number) => tCdf(t, df);
  return solveMonotone(cdf, p, 0, expandUpper(cdf, p, 2));
}

// ── Chi-square ────────────────────────────────────────────────────────────

export function chi2Pdf(x: number, df: number): number {
  if (x < 0) return 0;
  if (x === 0) return df < 2 ? Infinity : df === 2 ? 0.5 : 0;
  return Math.exp((df / 2 - 1) * Math.log(x) - x / 2 - (df / 2) * Math.LN2 - lgamma(df / 2));
}

export function chi2Cdf(x: number, df: number): number {
  return gammaP(df / 2, x / 2);
}

export function chi2Sf(x: number, df: number): number {
  return gammaQ(df / 2, x / 2);
}

export function chi2Inv(p: number, df: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return 0;
  if (p === 1) return Infinity;
  const cdf = (x: number) => chi2Cdf(x, df);
  return solveMonotone(cdf, p, 0, expandUpper(cdf, p, df + 10 * Math.sqrt(2 * df) + 10));
}

// ── F ─────────────────────────────────────────────────────────────────────

export function fPdf(x: number, d1: number, d2: number): number {
  if (x < 0) return 0;
  if (x === 0) return d1 < 2 ? Infinity : d1 === 2 ? 1 : 0;
  return Math.exp(
    0.5 * (d1 * Math.log(d1 * x) + d2 * Math.log(d2) - (d1 + d2) * Math.log(d1 * x + d2)) -
      Math.log(x) -
      (lgamma(d1 / 2) + lgamma(d2 / 2) - lgamma((d1 + d2) / 2)),
  );
}

export function fCdf(x: number, d1: number, d2: number): number {
  if (x <= 0) return 0;
  return betaI((d1 * x) / (d1 * x + d2), d1 / 2, d2 / 2);
}

export function fSf(x: number, d1: number, d2: number): number {
  if (x <= 0) return 1;
  return betaI(d2 / (d2 + d1 * x), d2 / 2, d1 / 2);
}

export function fInv(p: number, d1: number, d2: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return 0;
  if (p === 1) return Infinity;
  const cdf = (x: number) => fCdf(x, d1, d2);
  return solveMonotone(cdf, p, 0, expandUpper(cdf, p, 4));
}

// ── Beta (for exact intervals) ────────────────────────────────────────────

export function betaInv(p: number, a: number, b: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return 0;
  if (p === 1) return 1;
  return solveMonotone((x) => betaI(x, a, b), p, 0, 1, 1e-14);
}

// ── Binomial and Poisson ──────────────────────────────────────────────────

export function binomPmf(k: number, n: number, p: number): number {
  if (!Number.isInteger(k) || k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p));
}

/** P(X ≤ k). */
export function binomCdf(k: number, n: number, p: number): number {
  const kk = Math.floor(k);
  if (kk < 0) return 0;
  if (kk >= n) return 1;
  if (p <= 0) return 1;
  if (p >= 1) return 0;
  return betaI(1 - p, n - kk, kk + 1);
}

export function poissonPmf(k: number, lambda: number): number {
  if (!Number.isInteger(k) || k < 0) return 0;
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return Math.exp(k * Math.log(lambda) - lambda - lgamma(k + 1));
}

/** P(X ≤ k). */
export function poissonCdf(k: number, lambda: number): number {
  const kk = Math.floor(k);
  if (kk < 0) return 0;
  if (lambda <= 0) return 1;
  return gammaQ(kk + 1, lambda);
}

// ── Noncentral distributions (power analysis) ─────────────────────────────

/** Sums Poisson(j; mean)-weighted terms outward from the mode until they vanish. */
function poissonMixture(mean: number, term: (j: number) => number): number {
  const mode = Math.floor(mean);
  let total = 0;
  for (let j = mode; j < mode + 100_000; j += 1) {
    const w = poissonPmf(j, mean);
    total += w * term(j);
    if (w < 1e-16 && j > mode + 5) break;
  }
  for (let j = mode - 1; j >= 0; j -= 1) {
    const w = poissonPmf(j, mean);
    total += w * term(j);
    if (w < 1e-16) break;
  }
  return total;
}

export function ncChi2Cdf(x: number, df: number, lambda: number): number {
  if (x <= 0) return 0;
  if (lambda <= 0) return chi2Cdf(x, df);
  return Math.min(1, poissonMixture(lambda / 2, (j) => chi2Cdf(x, df + 2 * j)));
}

export function ncFCdf(x: number, d1: number, d2: number, lambda: number): number {
  if (x <= 0) return 0;
  if (lambda <= 0) return fCdf(x, d1, d2);
  const y = (d1 * x) / (d1 * x + d2);
  return Math.min(1, poissonMixture(lambda / 2, (j) => betaI(y, d1 / 2 + j, d2 / 2)));
}

/**
 * Density of S = sqrt(chi²_df / df), the scale factor that turns a normal
 * into a t (or a normal range into a studentized range), with an integration
 * window that holds essentially all of its mass.
 */
function scaleDensity(df: number) {
  const spread = 10 * Math.sqrt(2 * df) + 30;
  const lo = Math.sqrt(Math.max(0, df - spread) / df);
  const hi = Math.sqrt((df + spread) / df);
  const logConst = Math.LN2 + (df / 2) * Math.log(df) - (df / 2) * Math.LN2 - lgamma(df / 2);
  const density = (s: number): number => {
    if (s <= 0) return df === 1 ? Math.exp(logConst) : 0;
    return Math.exp(logConst + (df - 1) * Math.log(s) - (df * s * s) / 2);
  };
  return { lo, hi, density };
}

/** CDF of the noncentral t distribution, by integrating over the chi scale. */
export function ncTCdf(t: number, df: number, delta: number): number {
  if (delta === 0) return tCdf(t, df);
  if (df > 2e5) return normalCdf(t - delta);
  const { lo, hi, density } = scaleDensity(df);
  const value = simpson((s) => density(s) * phi(t * s - delta), lo, hi, 800);
  return Math.min(1, Math.max(0, value));
}

// ── Studentized range (Tukey HSD, Games-Howell) ───────────────────────────

/** P(range of k independent standard normals ≤ w). */
function normalRangeCdf(w: number, k: number): number {
  if (w <= 0) return 0;
  const f = (z: number) => normalPdf(z) * (phi(z) - phi(z - w)) ** (k - 1);
  return Math.min(1, k * simpson(f, -8.5, 8.5, 240));
}

/** CDF of the studentized range statistic q for k groups and df error degrees of freedom. */
export function ptukey(q: number, k: number, df: number): number {
  if (!(q > 0)) return 0;
  if (k < 2) return NaN;
  if (df > 5000) return normalRangeCdf(q, k);
  const { lo, hi, density } = scaleDensity(df);
  const value = simpson((s) => density(s) * normalRangeCdf(q * s, k), lo, hi, 140);
  return Math.min(1, Math.max(0, value));
}

export function qtukey(p: number, k: number, df: number): number {
  if (!(p > 0) || p >= 1) return NaN;
  const cdf = (q: number) => ptukey(q, k, df);
  return solveMonotone(cdf, p, 0, expandUpper(cdf, p, 6), 1e-7);
}

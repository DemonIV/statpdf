import { mean, sd, sortedCopy } from "./descriptive";
import { chi2Sf, normalCdf, normalInv, normalSf } from "./distributions";

export interface NormalityTest {
  statistic: number;
  p: number;
}

const poly = (coefficients: readonly number[], x: number): number =>
  coefficients.reduceRight((acc, c) => acc * x + c, 0);

/**
 * Shapiro-Wilk W test, Royston's (1995) algorithm AS R94 — the one behind
 * R's shapiro.test and SPSS. Valid for 3 ≤ n ≤ 5000.
 */
export function shapiroWilk(x: readonly number[]): NormalityTest {
  const n = x.length;
  if (n < 3 || n > 5000) return { statistic: NaN, p: NaN };
  const sorted = sortedCopy(x);
  const range = sorted[n - 1] - sorted[0];
  if (!(range > 0)) return { statistic: NaN, p: NaN };

  const half = Math.floor(n / 2);
  // Upper-half coefficients a[0] (largest order statistic) … a[half − 1]
  const a = new Array<number>(half).fill(0);
  if (n === 3) {
    a[0] = Math.SQRT1_2;
  } else {
    const m = Array.from({ length: half }, (_, i) => normalInv((i + 1 - 0.375) / (n + 0.25)));
    const summ2 = 2 * m.reduce((acc, v) => acc + v * v, 0);
    const ssumm2 = Math.sqrt(summ2);
    const rsn = 1 / Math.sqrt(n);
    const a1 = poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], rsn) - m[0] / ssumm2;
    let start: number;
    let fac: number;
    if (n > 5) {
      const a2 = -m[1] / ssumm2 + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], rsn);
      fac = Math.sqrt(
        (summ2 - 2 * m[0] * m[0] - 2 * m[1] * m[1]) / (1 - 2 * a1 * a1 - 2 * a2 * a2),
      );
      a[1] = a2;
      start = 2;
    } else {
      fac = Math.sqrt((summ2 - 2 * m[0] * m[0]) / (1 - 2 * a1 * a1));
      start = 1;
    }
    a[0] = a1;
    for (let i = start; i < half; i += 1) a[i] = -m[i] / fac;
  }

  const avg = mean(sorted);
  let ss = 0;
  for (const v of sorted) ss += (v - avg) ** 2;
  let numerator = 0;
  let sumA2 = 0;
  for (let i = 0; i < half; i += 1) {
    numerator += a[i] * (sorted[n - 1 - i] - sorted[i]);
    sumA2 += 2 * a[i] * a[i];
  }
  // W is the squared correlation between the ordered data and the coefficients.
  const w = Math.min(1, (numerator * numerator) / (ss * sumA2));

  let p: number;
  if (n === 3) {
    const pi6 = 6 / Math.PI;
    const stqr = Math.PI / 3;
    p = Math.max(0, pi6 * (Math.asin(Math.sqrt(w)) - stqr));
  } else {
    const y0 = Math.log(1 - w);
    if (n <= 11) {
      const gamma = poly([-2.273, 0.459], n);
      if (y0 >= gamma) {
        p = 0;
      } else {
        const y = -Math.log(gamma - y0);
        const mu = poly([0.544, -0.39978, 0.025054, -6.714e-4], n);
        const sigma = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
        p = normalSf((y - mu) / sigma);
      }
    } else {
      const xx = Math.log(n);
      const mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], xx);
      const sigma = Math.exp(poly([-0.4803, -0.082676, 0.0030302], xx));
      p = normalSf((y0 - mu) / sigma);
    }
  }
  return { statistic: w, p };
}

/**
 * Kolmogorov-Smirnov test against a normal distribution whose mean and
 * standard deviation are estimated from the data, with the Lilliefors
 * significance correction (Dallal & Wilkinson, 1986), as in SPSS.
 */
export function lilliefors(x: readonly number[]): NormalityTest {
  const n = x.length;
  if (n < 5) return { statistic: NaN, p: NaN };
  const sorted = sortedCopy(x);
  const m = mean(x);
  const s = sd(x);
  if (!(s > 0)) return { statistic: NaN, p: NaN };
  let d = 0;
  sorted.forEach((v, i) => {
    const f = normalCdf((v - m) / s);
    d = Math.max(d, (i + 1) / n - f, f - i / n);
  });

  let kd = d;
  let nd = n;
  if (n > 100) {
    kd = d * (n / 100) ** 0.49;
    nd = 100;
  }
  let p = Math.exp(
    -7.01256 * kd * kd * (nd + 2.78019) +
      2.99587 * kd * Math.sqrt(nd + 2.78019) -
      0.122119 +
      0.974598 / Math.sqrt(nd) +
      1.67997 / nd,
  );
  if (p > 0.1) {
    const kk = (Math.sqrt(n) - 0.01 + 0.85 / Math.sqrt(n)) * d;
    if (kk <= 0.302) p = 1;
    else if (kk <= 0.5) p = 2.76773 - 19.828315 * kk + 80.709644 * kk ** 2 - 138.55152 * kk ** 3 + 81.218052 * kk ** 4;
    else if (kk <= 0.9) p = -4.901232 + 40.662806 * kk - 97.490286 * kk ** 2 + 94.029866 * kk ** 3 - 32.355711 * kk ** 4;
    else if (kk <= 1.31) p = 6.198765 - 19.558097 * kk + 23.186922 * kk ** 2 - 12.234627 * kk ** 3 + 2.423045 * kk ** 4;
    else p = 0;
  }
  return { statistic: d, p: Math.min(1, Math.max(0, p)) };
}

/** Anderson-Darling test for normality with estimated parameters (Stephens' p-value). */
export function andersonDarling(x: readonly number[]): NormalityTest {
  const n = x.length;
  if (n < 8) return { statistic: NaN, p: NaN };
  const sorted = sortedCopy(x);
  const m = mean(x);
  const s = sd(x);
  if (!(s > 0)) return { statistic: NaN, p: NaN };
  let acc = 0;
  for (let i = 0; i < n; i += 1) {
    const lower = Math.log(Math.max(normalCdf((sorted[i] - m) / s), 1e-300));
    const upper = Math.log(Math.max(normalSf((sorted[n - 1 - i] - m) / s), 1e-300));
    acc += (2 * i + 1) * (lower + upper);
  }
  const a2 = -n - acc / n;
  const adj = a2 * (1 + 0.75 / n + 2.25 / (n * n));
  let p: number;
  if (adj < 0.2) p = 1 - Math.exp(-13.436 + 101.14 * adj - 223.73 * adj * adj);
  else if (adj < 0.34) p = 1 - Math.exp(-8.318 + 42.796 * adj - 59.938 * adj * adj);
  else if (adj < 0.6) p = Math.exp(0.9177 - 4.279 * adj - 1.38 * adj * adj);
  else p = Math.exp(1.2937 - 5.709 * adj + 0.0186 * adj * adj);
  return { statistic: a2, p: Math.min(1, Math.max(0, p)) };
}

function centralMoments(x: readonly number[]) {
  const n = x.length;
  const m = mean(x);
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  for (const v of x) {
    const d = v - m;
    m2 += d * d;
    m3 += d * d * d;
    m4 += d * d * d * d;
  }
  return { n, m2: m2 / n, m3: m3 / n, m4: m4 / n };
}

/** Jarque-Bera test: joint test of skewness and kurtosis, chi-square with 2 df. */
export function jarqueBera(x: readonly number[]): NormalityTest {
  const { n, m2, m3, m4 } = centralMoments(x);
  if (n < 8 || !(m2 > 0)) return { statistic: NaN, p: NaN };
  const skew = m3 / m2 ** 1.5;
  const kurt = m4 / (m2 * m2);
  const jb = (n / 6) * (skew * skew + (kurt - 3) ** 2 / 4);
  return { statistic: jb, p: chi2Sf(jb, 2) };
}

/**
 * D'Agostino-Pearson omnibus K² test (the test behind scipy.stats.normaltest).
 * Needs n ≥ 20 for the kurtosis component to be trustworthy.
 */
export function dagostinoPearson(x: readonly number[]): NormalityTest {
  const { n, m2, m3, m4 } = centralMoments(x);
  if (n < 20 || !(m2 > 0)) return { statistic: NaN, p: NaN };
  const b1 = m3 / m2 ** 1.5;
  const b2 = m4 / (m2 * m2);

  // Skewness test (D'Agostino, 1970)
  const y = b1 * Math.sqrt(((n + 1) * (n + 3)) / (6 * (n - 2)));
  const beta2 = (3 * (n * n + 27 * n - 70) * (n + 1) * (n + 3)) / ((n - 2) * (n + 5) * (n + 7) * (n + 9));
  const w2 = -1 + Math.sqrt(2 * (beta2 - 1));
  const delta = 1 / Math.sqrt(0.5 * Math.log(w2));
  const alpha = Math.sqrt(2 / (w2 - 1));
  const ya = y === 0 ? 1e-300 : y / alpha;
  const zSkew = delta * Math.log(ya + Math.sqrt(ya * ya + 1));

  // Kurtosis test (Anscombe & Glynn, 1983)
  const e = (3 * (n - 1)) / (n + 1);
  const varB2 = (24 * n * (n - 2) * (n - 3)) / ((n + 1) ** 2 * (n + 3) * (n + 5));
  const xk = (b2 - e) / Math.sqrt(varB2);
  const sqrtBeta1 =
    ((6 * (n * n - 5 * n + 2)) / ((n + 7) * (n + 9))) * Math.sqrt((6 * (n + 3) * (n + 5)) / (n * (n - 2) * (n - 3)));
  const a = 6 + (8 / sqrtBeta1) * (2 / sqrtBeta1 + Math.sqrt(1 + 4 / (sqrtBeta1 * sqrtBeta1)));
  const term1 = 1 - 2 / (9 * a);
  const denom = 1 + xk * Math.sqrt(2 / (a - 4));
  const term2 = Math.sign(denom) * Math.cbrt((1 - 2 / a) / Math.abs(denom));
  const zKurt = (term1 - term2) / Math.sqrt(2 / (9 * a));

  const k2 = zSkew * zSkew + zKurt * zKurt;
  return { statistic: k2, p: chi2Sf(k2, 2) };
}

/** Points of a normal Q-Q plot: theoretical quantile against the ordered data. */
export function qqPoints(x: readonly number[]): { theoretical: number; sample: number }[] {
  const n = x.length;
  const sorted = sortedCopy(x);
  // Blom's plotting positions
  return sorted.map((sample, i) => ({ theoretical: normalInv((i + 1 - 0.375) / (n + 0.25)), sample }));
}

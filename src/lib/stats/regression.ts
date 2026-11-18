import { mean, pearsonR, sd, sumSquares } from "./descriptive";
import { chi2Sf, fSf, normalInv, tInv, tTwoTailed } from "./distributions";
import { invert, multiplyVector, type Matrix } from "./matrix";

export interface Coefficient {
  name: string;
  b: number;
  se: number;
  /** Standardized coefficient; NaN for the intercept. */
  beta: number;
  t: number;
  p: number;
  ciLower: number;
  ciUpper: number;
  tolerance: number;
  vif: number;
}

export interface LinearRegression {
  n: number;
  /** Number of predictors. */
  k: number;
  intercept: Coefficient;
  coefficients: Coefficient[];
  r: number;
  rSquared: number;
  adjustedRSquared: number;
  /** Standard error of the estimate. */
  see: number;
  ssRegression: number;
  ssResidual: number;
  ssTotal: number;
  dfRegression: number;
  dfResidual: number;
  msRegression: number;
  msResidual: number;
  F: number;
  pF: number;
  durbinWatson: number;
  fitted: number[];
  residuals: number[];
}

export class RegressionError extends Error {
  constructor(public readonly reason: "collinear" | "too-few-cases" | "constant" | "not-binary" | "separation") {
    super(reason);
  }
}

/**
 * Ordinary least squares with any number of predictors.
 * `columns[j]` holds predictor j for every case. The fit is done on the
 * correlation matrix, which is numerically stable and yields standardized
 * coefficients and VIFs directly.
 */
export function linearRegression(
  columns: readonly (readonly number[])[],
  y: readonly number[],
  names: readonly string[],
  level = 0.95,
): LinearRegression {
  const n = y.length;
  const k = columns.length;
  if (n < k + 2) throw new RegressionError("too-few-cases");

  const means = columns.map((c) => mean(c));
  const sds = columns.map((c) => sd(c));
  const my = mean(y);
  const sy = sd(y);
  if (!(sy > 0) || sds.some((s) => !(s > 0))) throw new RegressionError("constant");

  const rxx: Matrix = columns.map((ci, i) => columns.map((cj, j) => (i === j ? 1 : pearsonR(ci, cj))));
  const rxy = columns.map((c) => pearsonR(c, y));
  const rxxInverse = invert(rxx);
  if (!rxxInverse) throw new RegressionError("collinear");

  const betas = multiplyVector(rxxInverse, rxy);
  const rSquared = Math.min(1, betas.reduce((acc, b, j) => acc + b * rxy[j], 0));
  const slopes = betas.map((b, j) => (b * sy) / sds[j]);
  const interceptValue = my - slopes.reduce((acc, b, j) => acc + b * means[j], 0);

  const fitted = y.map((_, i) => interceptValue + slopes.reduce((acc, b, j) => acc + b * columns[j][i], 0));
  const residuals = y.map((v, i) => v - fitted[i]);
  const ssTotal = sumSquares(y, my);
  const ssResidual = residuals.reduce((acc, e) => acc + e * e, 0);
  const ssRegression = ssTotal - ssResidual;
  const dfRegression = k;
  const dfResidual = n - k - 1;
  const msResidual = ssResidual / dfResidual;
  const msRegression = ssRegression / dfRegression;
  const F = msRegression / msResidual;
  const tCrit = tInv(1 - (1 - level) / 2, dfResidual);

  const coefficient = (name: string, b: number, se: number, beta: number, vif: number): Coefficient => {
    const t = b / se;
    return {
      name,
      b,
      se,
      beta,
      t,
      p: tTwoTailed(t, dfResidual),
      ciLower: b - tCrit * se,
      ciUpper: b + tCrit * se,
      tolerance: 1 / vif,
      vif,
    };
  };

  // (XcᵀXc)⁻¹ in raw units, from the inverse correlation matrix
  const c = (i: number, j: number) => rxxInverse[i][j] / ((n - 1) * sds[i] * sds[j]);
  const coefficients = slopes.map((b, j) =>
    coefficient(names[j] ?? `X${j + 1}`, b, Math.sqrt(msResidual * c(j, j)), betas[j], rxxInverse[j][j]),
  );
  let quad = 0;
  for (let i = 0; i < k; i += 1) for (let j = 0; j < k; j += 1) quad += means[i] * c(i, j) * means[j];
  const intercept = coefficient("(Intercept)", interceptValue, Math.sqrt(msResidual * (1 / n + quad)), NaN, NaN);

  let dwNumerator = 0;
  for (let i = 1; i < n; i += 1) dwNumerator += (residuals[i] - residuals[i - 1]) ** 2;

  return {
    n,
    k,
    intercept,
    coefficients,
    r: Math.sqrt(rSquared),
    rSquared,
    adjustedRSquared: 1 - ((1 - rSquared) * (n - 1)) / dfResidual,
    see: Math.sqrt(msResidual),
    ssRegression,
    ssResidual,
    ssTotal,
    dfRegression,
    dfResidual,
    msRegression,
    msResidual,
    F,
    pF: fSf(F, dfRegression, dfResidual),
    durbinWatson: dwNumerator / ssResidual,
    fitted,
    residuals,
  };
}

export interface Prediction {
  x: number;
  fit: number;
  /** Interval for the mean response. */
  confidence: [number, number];
  /** Interval for a single new observation. */
  prediction: [number, number];
}

/** Point prediction and intervals for simple (one-predictor) regression. */
export function predictSimple(
  model: LinearRegression,
  x: readonly number[],
  x0: number,
  level = 0.95,
): Prediction {
  const mx = mean(x);
  const sxx = sumSquares(x, mx);
  const fit = model.intercept.b + model.coefficients[0].b * x0;
  const tCrit = tInv(1 - (1 - level) / 2, model.dfResidual);
  const leverage = 1 / model.n + (x0 - mx) ** 2 / sxx;
  const seMean = Math.sqrt(model.msResidual * leverage);
  const seNew = Math.sqrt(model.msResidual * (1 + leverage));
  return {
    x: x0,
    fit,
    confidence: [fit - tCrit * seMean, fit + tCrit * seMean],
    prediction: [fit - tCrit * seNew, fit + tCrit * seNew],
  };
}

// ── Logistic regression ───────────────────────────────────────────────────

export interface LogisticCoefficient {
  name: string;
  b: number;
  se: number;
  wald: number;
  p: number;
  oddsRatio: number;
  orLower: number;
  orUpper: number;
}

export interface LogisticRegression {
  n: number;
  k: number;
  events: number;
  intercept: LogisticCoefficient;
  coefficients: LogisticCoefficient[];
  logLikelihood: number;
  nullLogLikelihood: number;
  /** −2LL of the fitted model. */
  deviance: number;
  chi2: number;
  df: number;
  p: number;
  coxSnell: number;
  nagelkerke: number;
  mcFadden: number;
  aic: number;
  iterations: number;
  /** Counts at a .50 cut-off. */
  classification: { tn: number; fp: number; fn: number; tp: number; accuracy: number; sensitivity: number; specificity: number };
  probabilities: number[];
}

/** Binary logistic regression by Newton-Raphson (IRLS). `y` must be 0/1. */
export function logisticRegression(
  columns: readonly (readonly number[])[],
  y: readonly number[],
  names: readonly string[],
  level = 0.95,
): LogisticRegression {
  const n = y.length;
  const k = columns.length;
  if (y.some((v) => v !== 0 && v !== 1)) throw new RegressionError("not-binary");
  const events = y.reduce((a, b) => a + b, 0);
  if (events === 0 || events === n) throw new RegressionError("constant");
  if (n < k + 2) throw new RegressionError("too-few-cases");

  const means = columns.map((c) => mean(c));
  const sds = columns.map((c) => sd(c));
  if (sds.some((s) => !(s > 0))) throw new RegressionError("constant");
  // Standardized design keeps the Hessian well conditioned.
  const design: Matrix = y.map((_, i) => [1, ...columns.map((c, j) => (c[i] - means[j]) / sds[j])]);
  const size = k + 1;

  let beta = new Array<number>(size).fill(0);
  beta[0] = Math.log(events / (n - events));
  let covarianceMatrix: Matrix | null = null;
  let probabilities: number[] = [];
  let iterations = 0;
  let converged = false;

  for (iterations = 1; iterations <= 100; iterations += 1) {
    probabilities = design.map((row) => {
      const eta = row.reduce((acc, v, j) => acc + v * beta[j], 0);
      return 1 / (1 + Math.exp(-eta));
    });
    const gradient = new Array<number>(size).fill(0);
    const hessian: Matrix = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    for (let i = 0; i < n; i += 1) {
      const w = probabilities[i] * (1 - probabilities[i]);
      const resid = y[i] - probabilities[i];
      for (let a = 0; a < size; a += 1) {
        gradient[a] += design[i][a] * resid;
        for (let b = a; b < size; b += 1) hessian[a][b] += design[i][a] * design[i][b] * w;
      }
    }
    for (let a = 0; a < size; a += 1) for (let b = 0; b < a; b += 1) hessian[a][b] = hessian[b][a];
    covarianceMatrix = invert(hessian);
    if (!covarianceMatrix) throw new RegressionError("collinear");
    const step = multiplyVector(covarianceMatrix, gradient);
    beta = beta.map((v, j) => v + step[j]);
    if (beta.some((v) => !Number.isFinite(v) || Math.abs(v) > 40)) throw new RegressionError("separation");
    if (Math.max(...step.map((s) => Math.abs(s))) < 1e-9) {
      converged = true;
      break;
    }
  }
  if (!converged || !covarianceMatrix) throw new RegressionError("separation");

  probabilities = design.map((row) => {
    const eta = row.reduce((acc, v, j) => acc + v * beta[j], 0);
    return 1 / (1 + Math.exp(-eta));
  });
  let logLikelihood = 0;
  for (let i = 0; i < n; i += 1) {
    const p = Math.min(Math.max(probabilities[i], 1e-300), 1 - 1e-16);
    logLikelihood += y[i] === 1 ? Math.log(p) : Math.log(1 - p);
  }
  const nullLogLikelihood = events * Math.log(events / n) + (n - events) * Math.log(1 - events / n);

  const zCrit = normalInv(1 - (1 - level) / 2);
  const make = (name: string, b: number, se: number): LogisticCoefficient => {
    const wald = (b / se) ** 2;
    return {
      name,
      b,
      se,
      wald,
      p: chi2Sf(wald, 1),
      oddsRatio: Math.exp(b),
      orLower: Math.exp(b - zCrit * se),
      orUpper: Math.exp(b + zCrit * se),
    };
  };
  // Back-transform from the standardized scale to the raw scale.
  const coefficients = columns.map((_, j) =>
    make(names[j] ?? `X${j + 1}`, beta[j + 1] / sds[j], Math.sqrt(covarianceMatrix![j + 1][j + 1]) / sds[j]),
  );
  const weights = [1, ...means.map((m, j) => -m / sds[j])];
  let interceptVariance = 0;
  for (let a = 0; a < size; a += 1) {
    for (let b = 0; b < size; b += 1) interceptVariance += weights[a] * covarianceMatrix[a][b] * weights[b];
  }
  const interceptValue = beta.reduce((acc, v, j) => acc + v * weights[j], 0);

  let tn = 0;
  let fp = 0;
  let fn = 0;
  let tp = 0;
  probabilities.forEach((p, i) => {
    const predicted = p >= 0.5 ? 1 : 0;
    if (y[i] === 1 && predicted === 1) tp += 1;
    else if (y[i] === 1) fn += 1;
    else if (predicted === 1) fp += 1;
    else tn += 1;
  });

  const chi2 = 2 * (logLikelihood - nullLogLikelihood);
  const coxSnell = 1 - Math.exp((2 * (nullLogLikelihood - logLikelihood)) / n);
  return {
    n,
    k,
    events,
    intercept: make("(Intercept)", interceptValue, Math.sqrt(interceptVariance)),
    coefficients,
    logLikelihood,
    nullLogLikelihood,
    deviance: -2 * logLikelihood,
    chi2,
    df: k,
    p: chi2Sf(chi2, k),
    coxSnell,
    nagelkerke: coxSnell / (1 - Math.exp((2 * nullLogLikelihood) / n)),
    mcFadden: 1 - logLikelihood / nullLogLikelihood,
    aic: -2 * logLikelihood + 2 * size,
    iterations,
    classification: {
      tn,
      fp,
      fn,
      tp,
      accuracy: (tn + tp) / n,
      sensitivity: tp / (tp + fn),
      specificity: tn / (tn + fp),
    },
    probabilities,
  };
}

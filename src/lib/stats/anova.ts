import { covariance, mean, sd, sumSquares, variance } from "./descriptive";
import { chi2Sf, fSf, ptukey, qtukey, tInv, tTwoTailed } from "./distributions";
import { determinant, leastSquares, type Matrix } from "./matrix";
import { leveneTest, pairedT, type LeveneResult } from "./ttests";

export interface GroupSummary {
  n: number;
  mean: number;
  sd: number;
  se: number;
  ciLower: number;
  ciUpper: number;
}

export interface Pairwise {
  /** Indexes of the two groups (or measurements) compared. */
  a: number;
  b: number;
  diff: number;
  /** Standard error of the difference. */
  se: number;
  /** q for Tukey and Games-Howell, t for Bonferroni. */
  statistic: number;
  df: number;
  /** Adjusted p-value. */
  p: number;
  ciLower: number;
  ciUpper: number;
}

export interface OneWayAnova {
  k: number;
  n: number;
  groups: GroupSummary[];
  grandMean: number;
  ssBetween: number;
  ssWithin: number;
  ssTotal: number;
  dfBetween: number;
  dfWithin: number;
  msBetween: number;
  msWithin: number;
  F: number;
  p: number;
  etaSquared: number;
  omegaSquared: number;
  levene: LeveneResult;
  welch: { F: number; df1: number; df2: number; p: number };
  tukey: Pairwise[];
  gamesHowell: Pairwise[];
  bonferroni: Pairwise[];
}

function summarizeGroup(g: readonly number[], level: number): GroupSummary {
  const n = g.length;
  const m = mean(g);
  const s = sd(g);
  const se = s / Math.sqrt(n);
  const crit = n > 1 ? tInv(1 - (1 - level) / 2, n - 1) : NaN;
  return { n, mean: m, sd: s, se, ciLower: m - crit * se, ciUpper: m + crit * se };
}

/** One-way between-subjects ANOVA with Welch's F and three post hoc procedures. */
export function oneWayAnova(groups: readonly (readonly number[])[], level = 0.95): OneWayAnova {
  const k = groups.length;
  const summaries = groups.map((g) => summarizeGroup(g, level));
  const n = summaries.reduce((acc, g) => acc + g.n, 0);
  const grandMean = mean(groups.flat());

  let ssBetween = 0;
  let ssWithin = 0;
  groups.forEach((g, i) => {
    ssBetween += g.length * (summaries[i].mean - grandMean) ** 2;
    ssWithin += sumSquares(g, summaries[i].mean);
  });
  const ssTotal = ssBetween + ssWithin;
  const dfBetween = k - 1;
  const dfWithin = n - k;
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  const F = msBetween / msWithin;

  // Welch's F for unequal variances
  const weights = summaries.map((g) => g.n / (g.sd * g.sd));
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const weightedMean = summaries.reduce((acc, g, i) => acc + weights[i] * g.mean, 0) / weightSum;
  const numerator =
    summaries.reduce((acc, g, i) => acc + weights[i] * (g.mean - weightedMean) ** 2, 0) / (k - 1);
  const lambda = summaries.reduce(
    (acc, g, i) => acc + (1 - weights[i] / weightSum) ** 2 / (g.n - 1),
    0,
  );
  const welchF = numerator / (1 + ((2 * (k - 2)) / (k * k - 1)) * lambda);
  const welchDf2 = (k * k - 1) / (3 * lambda);

  const alpha = 1 - level;
  const comparisons = (k * (k - 1)) / 2;
  const tukey: Pairwise[] = [];
  const gamesHowell: Pairwise[] = [];
  const bonferroni: Pairwise[] = [];
  const qCritTukey = dfWithin > 0 ? qtukey(level, k, dfWithin) : NaN;
  const tCritBonferroni = tInv(1 - alpha / comparisons / 2, dfWithin);

  for (let a = 0; a < k; a += 1) {
    for (let b = a + 1; b < k; b += 1) {
      const ga = summaries[a];
      const gb = summaries[b];
      const diff = ga.mean - gb.mean;

      const sePooled = Math.sqrt(msWithin * (1 / ga.n + 1 / gb.n));
      const q = Math.abs(diff) / (sePooled / Math.SQRT2);
      const half = (qCritTukey * sePooled) / Math.SQRT2;
      tukey.push({
        a,
        b,
        diff,
        se: sePooled,
        statistic: q,
        df: dfWithin,
        p: Math.max(0, 1 - ptukey(q, k, dfWithin)),
        ciLower: diff - half,
        ciUpper: diff + half,
      });

      const t = diff / sePooled;
      bonferroni.push({
        a,
        b,
        diff,
        se: sePooled,
        statistic: t,
        df: dfWithin,
        p: Math.min(1, tTwoTailed(t, dfWithin) * comparisons),
        ciLower: diff - tCritBonferroni * sePooled,
        ciUpper: diff + tCritBonferroni * sePooled,
      });

      const va = (ga.sd * ga.sd) / ga.n;
      const vb = (gb.sd * gb.sd) / gb.n;
      const seSeparate = Math.sqrt(va + vb);
      const dfGh = (va + vb) ** 2 / ((va * va) / (ga.n - 1) + (vb * vb) / (gb.n - 1));
      const qGh = Math.abs(diff) / (seSeparate / Math.SQRT2);
      const halfGh = (qtukey(level, k, dfGh) * seSeparate) / Math.SQRT2;
      gamesHowell.push({
        a,
        b,
        diff,
        se: seSeparate,
        statistic: qGh,
        df: dfGh,
        p: Math.max(0, 1 - ptukey(qGh, k, dfGh)),
        ciLower: diff - halfGh,
        ciUpper: diff + halfGh,
      });
    }
  }

  return {
    k,
    n,
    groups: summaries,
    grandMean,
    ssBetween,
    ssWithin,
    ssTotal,
    dfBetween,
    dfWithin,
    msBetween,
    msWithin,
    F,
    p: fSf(F, dfBetween, dfWithin),
    etaSquared: ssBetween / ssTotal,
    omegaSquared: (ssBetween - dfBetween * msWithin) / (ssTotal + msWithin),
    levene: leveneTest(groups),
    welch: { F: welchF, df1: k - 1, df2: welchDf2, p: fSf(welchF, k - 1, welchDf2) },
    tukey,
    gamesHowell,
    bonferroni,
  };
}

// ── Repeated measures ─────────────────────────────────────────────────────

export interface RepeatedMeasuresAnova {
  n: number;
  k: number;
  conditions: GroupSummary[];
  ssConditions: number;
  ssSubjects: number;
  ssError: number;
  dfConditions: number;
  dfError: number;
  msConditions: number;
  msError: number;
  F: number;
  /** p-value with sphericity assumed. */
  p: number;
  partialEtaSquared: number;
  mauchly: { W: number; chi2: number; df: number; p: number } | null;
  epsilonGG: number;
  epsilonHF: number;
  epsilonLowerBound: number;
  pGG: number;
  pHF: number;
  /** Bonferroni-adjusted paired comparisons. */
  pairwise: Pairwise[];
}

/** One-way within-subjects ANOVA. `data[i][j]` is subject i under condition j. */
export function repeatedMeasuresAnova(data: readonly (readonly number[])[], level = 0.95): RepeatedMeasuresAnova {
  const n = data.length;
  const k = data[0].length;
  const columns = Array.from({ length: k }, (_, j) => data.map((row) => row[j]));
  const grand = mean(data.flat());
  const conditionMeans = columns.map((c) => mean(c));
  const subjectMeans = data.map((row) => mean(row));

  const ssTotal = sumSquares(data.flat(), grand);
  const ssConditions = n * conditionMeans.reduce((acc, m) => acc + (m - grand) ** 2, 0);
  const ssSubjects = k * subjectMeans.reduce((acc, m) => acc + (m - grand) ** 2, 0);
  const ssError = ssTotal - ssConditions - ssSubjects;
  const dfConditions = k - 1;
  const dfError = (k - 1) * (n - 1);
  const msConditions = ssConditions / dfConditions;
  const msError = ssError / dfError;
  const F = msConditions / msError;

  // Sphericity: work with orthonormal (Helmert) contrasts of the conditions.
  const cov: Matrix = columns.map((ci) => columns.map((cj) => covariance(ci, cj)));
  const contrasts: Matrix = Array.from({ length: k - 1 }, (_, i) => {
    const norm = Math.sqrt((i + 1) * (i + 2));
    return Array.from({ length: k }, (_, j) => (j <= i ? 1 / norm : j === i + 1 ? -(i + 1) / norm : 0));
  });
  const transformed: Matrix = contrasts.map((ci) =>
    contrasts.map((cj) => {
      let acc = 0;
      for (let a = 0; a < k; a += 1) for (let b = 0; b < k; b += 1) acc += ci[a] * cov[a][b] * cj[b];
      return acc;
    }),
  );
  const trace = transformed.reduce((acc, row, i) => acc + row[i], 0);
  let traceSquare = 0;
  for (const row of transformed) for (const v of row) traceSquare += v * v;
  const epsilonGG = Math.min(1, (trace * trace) / ((k - 1) * traceSquare));
  const epsilonHF = Math.min(
    1,
    Math.max(epsilonGG, (n * (k - 1) * epsilonGG - 2) / ((k - 1) * (n - 1 - (k - 1) * epsilonGG))),
  );

  let mauchly: RepeatedMeasuresAnova["mauchly"] = null;
  if (k > 2) {
    const W = determinant(transformed) / (trace / (k - 1)) ** (k - 1);
    const df = (k * (k - 1)) / 2 - 1;
    const factor = n - 1 - (2 * (k - 1) ** 2 + (k - 1) + 2) / (6 * (k - 1));
    const chi2 = -factor * Math.log(W);
    mauchly = { W, chi2, df, p: chi2Sf(chi2, df) };
  }

  const comparisons = (k * (k - 1)) / 2;
  const pairwise: Pairwise[] = [];
  for (let a = 0; a < k; a += 1) {
    for (let b = a + 1; b < k; b += 1) {
      const t = pairedT(columns[a], columns[b], "two-sided", 1 - (1 - level) / comparisons);
      pairwise.push({
        a,
        b,
        diff: t.meanDiff,
        se: t.se,
        statistic: t.t,
        df: t.df,
        p: Math.min(1, t.p * comparisons),
        ciLower: t.ci[0],
        ciUpper: t.ci[1],
      });
    }
  }

  return {
    n,
    k,
    conditions: columns.map((c) => summarizeGroup(c, level)),
    ssConditions,
    ssSubjects,
    ssError,
    dfConditions,
    dfError,
    msConditions,
    msError,
    F,
    p: fSf(F, dfConditions, dfError),
    partialEtaSquared: ssConditions / (ssConditions + ssError),
    mauchly,
    epsilonGG,
    epsilonHF,
    epsilonLowerBound: 1 / (k - 1),
    pGG: fSf(F, epsilonGG * dfConditions, epsilonGG * dfError),
    pHF: fSf(F, epsilonHF * dfConditions, epsilonHF * dfError),
    pairwise,
  };
}

// ── Two-way between-subjects ──────────────────────────────────────────────

export interface AnovaEffect {
  ss: number;
  df: number;
  ms: number;
  F: number;
  p: number;
  partialEtaSquared: number;
}

export interface TwoWayAnova {
  n: number;
  levelsA: string[];
  levelsB: string[];
  /** cells[i][j] for level i of A and level j of B. */
  cells: { n: number; mean: number; sd: number }[][];
  /** Estimated marginal means: unweighted means of the cell means. */
  marginalA: number[];
  marginalB: number[];
  a: AnovaEffect;
  b: AnovaEffect;
  interaction: AnovaEffect;
  ssError: number;
  dfError: number;
  msError: number;
  ssTotal: number;
  dfTotal: number;
  model: AnovaEffect;
  rSquared: number;
  adjustedRSquared: number;
  balanced: boolean;
}

export class AnovaDesignError extends Error {
  constructor(public readonly reason: "empty-cell" | "no-error-df" | "too-few-levels") {
    super(reason);
  }
}

function effectCodes(level: number, levels: number): number[] {
  return Array.from({ length: levels - 1 }, (_, c) => (level === c ? 1 : level === levels - 1 ? -1 : 0));
}

/** Two-way factorial ANOVA with Type III sums of squares (effect coding). */
export function twoWayAnova(
  factorA: readonly string[],
  factorB: readonly string[],
  y: readonly number[],
): TwoWayAnova {
  const levelsA = [...new Set(factorA)];
  const levelsB = [...new Set(factorB)];
  const I = levelsA.length;
  const J = levelsB.length;
  if (I < 2 || J < 2) throw new AnovaDesignError("too-few-levels");
  const n = y.length;

  const buckets: number[][][] = Array.from({ length: I }, () => Array.from({ length: J }, () => []));
  const ia = factorA.map((v) => levelsA.indexOf(v));
  const ib = factorB.map((v) => levelsB.indexOf(v));
  y.forEach((value, r) => buckets[ia[r]][ib[r]].push(value));
  if (buckets.some((row) => row.some((cell) => cell.length === 0))) {
    throw new AnovaDesignError("empty-cell");
  }
  const dfError = n - I * J;
  if (dfError <= 0) throw new AnovaDesignError("no-error-df");

  const rows = y.map((_, r) => {
    const a = effectCodes(ia[r], I);
    const b = effectCodes(ib[r], J);
    const ab: number[] = [];
    for (const av of a) for (const bv of b) ab.push(av * bv);
    return { a, b, ab };
  });
  const design = (useA: boolean, useB: boolean, useAB: boolean): Matrix =>
    rows.map((row) => [1, ...(useA ? row.a : []), ...(useB ? row.b : []), ...(useAB ? row.ab : [])]);
  const sseOf = (useA: boolean, useB: boolean, useAB: boolean): number => {
    const fit = leastSquares(design(useA, useB, useAB), y);
    if (!fit) throw new AnovaDesignError("empty-cell");
    return fit.sse;
  };

  const ssError = sseOf(true, true, true);
  const msError = ssError / dfError;
  const effect = (ss: number, df: number): AnovaEffect => {
    const ms = ss / df;
    const F = ms / msError;
    return { ss, df, ms, F, p: fSf(F, df, dfError), partialEtaSquared: ss / (ss + ssError) };
  };

  const ssTotal = sumSquares(y);
  const cells = buckets.map((row) =>
    row.map((cell) => ({ n: cell.length, mean: mean(cell), sd: cell.length > 1 ? sd(cell) : NaN })),
  );
  const sizes = cells.flat().map((c) => c.n);
  const dfModel = I * J - 1;

  return {
    n,
    levelsA,
    levelsB,
    cells,
    marginalA: cells.map((row) => mean(row.map((c) => c.mean))),
    marginalB: Array.from({ length: J }, (_, j) => mean(cells.map((row) => row[j].mean))),
    a: effect(sseOf(false, true, true) - ssError, I - 1),
    b: effect(sseOf(true, false, true) - ssError, J - 1),
    interaction: effect(sseOf(true, true, false) - ssError, (I - 1) * (J - 1)),
    ssError,
    dfError,
    msError,
    ssTotal,
    dfTotal: n - 1,
    model: effect(ssTotal - ssError, dfModel),
    rSquared: 1 - ssError / ssTotal,
    adjustedRSquared: 1 - (ssError / dfError) / (ssTotal / (n - 1)),
    balanced: sizes.every((s) => s === sizes[0]),
  };
}

/** Variance of each group, exposed for reporting homogeneity. */
export function groupVariances(groups: readonly (readonly number[])[]): number[] {
  return groups.map((g) => variance(g));
}

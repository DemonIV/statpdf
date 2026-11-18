import { pearsonR, rank } from "./descriptive";
import { normalInv, normalSf, tTwoTailed } from "./distributions";

export interface CorrelationResult {
  n: number;
  /** r, rho or tau. */
  coefficient: number;
  /** t for Pearson and Spearman, z for Kendall. */
  statistic: number;
  df: number;
  p: number;
  ci: [number, number];
}

function fisherInterval(r: number, se: number, level: number): [number, number] {
  if (!Number.isFinite(se) || Math.abs(r) >= 1) return [NaN, NaN];
  const z = Math.atanh(r);
  const crit = normalInv(1 - (1 - level) / 2);
  return [Math.tanh(z - crit * se), Math.tanh(z + crit * se)];
}

/** Pearson product-moment correlation with a Fisher-z confidence interval. */
export function pearson(x: readonly number[], y: readonly number[], level = 0.95): CorrelationResult {
  const n = x.length;
  const r = pearsonR(x, y);
  const df = n - 2;
  const t = r * Math.sqrt(df / (1 - r * r));
  return {
    n,
    coefficient: r,
    statistic: t,
    df,
    p: tTwoTailed(t, df),
    ci: fisherInterval(r, n > 3 ? 1 / Math.sqrt(n - 3) : NaN, level),
  };
}

/** Spearman rank correlation; ties get average ranks. */
export function spearman(x: readonly number[], y: readonly number[], level = 0.95): CorrelationResult {
  const n = x.length;
  const rho = pearsonR(rank(x).ranks, rank(y).ranks);
  const df = n - 2;
  const t = rho * Math.sqrt(df / (1 - rho * rho));
  // Bonett & Wright (2000) standard error for the Fisher-z interval
  const se = n > 3 ? Math.sqrt((1 + (rho * rho) / 2) / (n - 3)) : NaN;
  return { n, coefficient: rho, statistic: t, df, p: tTwoTailed(t, df), ci: fisherInterval(rho, se, level) };
}

/** Kendall's tau-b with the tie-adjusted normal approximation. */
export function kendall(x: readonly number[], y: readonly number[], level = 0.95): CorrelationResult {
  const n = x.length;
  let concordant = 0;
  let discordant = 0;
  for (let i = 0; i < n - 1; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const s = Math.sign(x[i] - x[j]) * Math.sign(y[i] - y[j]);
      if (s > 0) concordant += 1;
      else if (s < 0) discordant += 1;
    }
  }
  const tx = rank(x).ties;
  const ty = rank(y).ties;
  const pairs = (n * (n - 1)) / 2;
  const n1 = tx.reduce((acc, t) => acc + (t * (t - 1)) / 2, 0);
  const n2 = ty.reduce((acc, t) => acc + (t * (t - 1)) / 2, 0);
  const s = concordant - discordant;
  const tau = s / Math.sqrt((pairs - n1) * (pairs - n2));

  const v0 = n * (n - 1) * (2 * n + 5);
  const vt = tx.reduce((acc, t) => acc + t * (t - 1) * (2 * t + 5), 0);
  const vu = ty.reduce((acc, t) => acc + t * (t - 1) * (2 * t + 5), 0);
  const v1 =
    (tx.reduce((acc, t) => acc + t * (t - 1), 0) * ty.reduce((acc, t) => acc + t * (t - 1), 0)) /
    (2 * n * (n - 1));
  const v2 =
    n > 2
      ? (tx.reduce((acc, t) => acc + t * (t - 1) * (t - 2), 0) *
          ty.reduce((acc, t) => acc + t * (t - 1) * (t - 2), 0)) /
        (9 * n * (n - 1) * (n - 2))
      : 0;
  const z = s / Math.sqrt((v0 - vt - vu) / 18 + v1 + v2);
  // Fieller, Hartley & Pearson (1957) standard error on the Fisher-z scale
  const se = n > 4 ? Math.sqrt(0.437 / (n - 4)) : NaN;
  return {
    n,
    coefficient: tau,
    statistic: z,
    df: NaN,
    p: Math.min(1, 2 * normalSf(Math.abs(z))),
    ci: fisherInterval(tau, se, level),
  };
}

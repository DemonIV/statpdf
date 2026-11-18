import { describe, expect, it } from "vitest";
import { oneWayAnova, repeatedMeasuresAnova, twoWayAnova } from "../anova";
import {
  binomialTest,
  chiSquareGoodness,
  chiSquareIndependence,
  cohenKappa,
  exactInterval,
  mcnemar,
  wilsonInterval,
} from "../categorical";
import { kendall, pearson, spearman } from "../correlation";
import { describe as describeData } from "../descriptive";
import * as dist from "../distributions";
import { friedman, kruskalWallis, mannWhitney, wilcoxonSignedRank } from "../nonparametric";
import { andersonDarling, dagostinoPearson, jarqueBera, lilliefors, shapiroWilk } from "../normality";
import {
  powerAnova,
  powerChiSquare,
  powerCorrelation,
  powerIndependentT,
  powerPairedT,
  powerRegression,
  requiredN,
  sampleSizeProportion,
} from "../power";
import { linearRegression, logisticRegression } from "../regression";
import { cronbachAlpha } from "../reliability";
import { betaI, gammaP, lgamma } from "../special";
import { independentT, leveneTest, oneSampleT, pairedT, summarize } from "../ttests";
import reference from "./reference.json";

// Every expected value in reference.json was produced by SciPy/NumPy
// (scripts/stats_reference.py), independently of this implementation.

function expectClose(actual: number, expected: number, rel = 1e-9, abs = 1e-12): void {
  const tolerance = Math.max(abs, Math.abs(expected) * rel);
  if (!(Math.abs(actual - expected) <= tolerance)) {
    throw new Error(`expected ${expected}, got ${actual} (tolerance ${tolerance})`);
  }
}

const ref = reference as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

describe("distributions", () => {
  const d = ref.dist;
  it("normal", () => {
    for (const [z, v] of d.normalCdf) expectClose(dist.normalCdf(z), v, 1e-12, 1e-15);
    for (const [z, v] of d.normalSf) expectClose(dist.normalSf(z), v, 1e-11, 1e-300);
    for (const [p, v] of d.normalInv) expectClose(dist.normalInv(p), v, 1e-10);
    for (const [z] of d.normalCdf) expectClose(dist.phi(z), dist.normalCdf(z), 1e-9, 2e-15);
  });
  it("Student t", () => {
    for (const [t, df, v] of d.tCdf) expectClose(dist.tCdf(t, df), v, 1e-11);
    for (const [t, df, v] of d.tTwoTailed) expectClose(dist.tTwoTailed(t, df), v, 1e-10);
    for (const [p, df, v] of d.tInv) expectClose(dist.tInv(p, df), v, 1e-8);
  });
  it("chi-square", () => {
    for (const [x, df, v] of d.chi2Cdf) expectClose(dist.chi2Cdf(x, df), v, 1e-11);
    for (const [x, df, v] of d.chi2Sf) expectClose(dist.chi2Sf(x, df), v, 1e-10);
    for (const [p, df, v] of d.chi2Inv) expectClose(dist.chi2Inv(p, df), v, 1e-8);
  });
  it("F", () => {
    for (const [x, a, b, v] of d.fCdf) expectClose(dist.fCdf(x, a, b), v, 1e-11);
    for (const [x, a, b, v] of d.fSf) expectClose(dist.fSf(x, a, b), v, 1e-10);
    for (const [p, a, b, v] of d.fInv) expectClose(dist.fInv(p, a, b), v, 1e-8);
  });
  it("binomial and Poisson", () => {
    for (const [k, n, p, v] of d.binomPmf) expectClose(dist.binomPmf(k, n, p), v, 1e-10);
    for (const [k, n, p, v] of d.binomCdf) expectClose(dist.binomCdf(k, n, p), v, 1e-11);
    for (const [k, lam, v] of d.poissonCdf) expectClose(dist.poissonCdf(k, lam), v, 1e-11);
  });
  it("noncentral t, chi-square and F", () => {
    for (const [t, df, delta, v] of d.ncTCdf) expectClose(dist.ncTCdf(t, df, delta), v, 1e-7, 1e-9);
    for (const [x, df, lam, v] of d.ncChi2Cdf) expectClose(dist.ncChi2Cdf(x, df, lam), v, 1e-10);
    for (const [x, a, b, lam, v] of d.ncFCdf) expectClose(dist.ncFCdf(x, a, b, lam), v, 1e-10);
  });
  it("studentized range", () => {
    for (const [q, k, df, v] of d.ptukey) expectClose(dist.ptukey(q, k, df), v, 1e-6, 1e-7);
    for (const [p, k, df, v] of d.qtukey) expectClose(dist.qtukey(p, k, df), v, 1e-5);
    // Two groups: the studentized range is |t|·√2.
    expectClose(dist.ptukey(3.2, 2, 15), 1 - 2 * dist.tSf(3.2 / Math.SQRT2, 15), 1e-6);
  });
  it("special functions", () => {
    for (const [x, v] of d.lgamma) expectClose(lgamma(x), v, 1e-13, 1e-13);
    for (const [x, a, b, v] of d.betaI) expectClose(betaI(x, a, b), v, 1e-11);
    for (const [a, x, v] of d.gammaP) expectClose(gammaP(a, x), v, 1e-11);
  });
});

describe("descriptive statistics", () => {
  it("matches NumPy/SciPy", () => {
    const r = ref.descriptive;
    const s = describeData(r.data);
    expectClose(s.mean, r.mean);
    expectClose(s.variance, r.variance);
    expectClose(s.sd, r.sd);
    expectClose(s.median, r.median);
    expectClose(s.q1, r.q1);
    expectClose(s.q3, r.q3);
    expectClose(s.skewness, r.skewness);
    expectClose(s.kurtosis, r.kurtosis);
    expectClose(s.ciLower, r.ci[0], 1e-8);
    expectClose(s.ciUpper, r.ci[1], 1e-8);
  });
});

describe("t tests", () => {
  const r = ref.ttests;
  it("one sample", () => {
    const t = oneSampleT(summarize(r.g1), r.one.mu);
    expectClose(t.t, r.one.t);
    expectClose(t.df, r.one.df);
    expectClose(t.p, r.one.p);
    // SciPy's interval is for the mean; ours is for the difference from mu.
    expectClose(t.ci[0] + r.one.mu, r.one.ci[0], 1e-8);
    expectClose(t.ci[1] + r.one.mu, r.one.ci[1], 1e-8);
    expectClose(oneSampleT(summarize(r.g1), r.one.mu, "greater").p, r.oneGreater);
  });
  it("independent samples (Student and Welch)", () => {
    const t = independentT(summarize(r.g1), summarize(r.g2));
    expectClose(t.student.t, r.student.t);
    expectClose(t.student.df, r.student.df);
    expectClose(t.student.p, r.student.p);
    expectClose(t.student.ci[0], r.student.ci[0], 1e-8);
    expectClose(t.student.ci[1], r.student.ci[1], 1e-8);
    expectClose(t.welch.t, r.welch.t);
    expectClose(t.welch.df, r.welch.df);
    expectClose(t.welch.p, r.welch.p);
    expectClose(t.welch.ci[0], r.welch.ci[0], 1e-8);
    expectClose(t.welch.ci[1], r.welch.ci[1], 1e-8);
    expectClose(independentT(summarize(r.g1), summarize(r.g2), "less").student.p, r.studentLess);
  });
  it("paired samples", () => {
    const t = pairedT(r.pre, r.post);
    expectClose(t.t, r.paired.t);
    expectClose(t.p, r.paired.p);
    expectClose(t.ci[0], r.paired.ci[0], 1e-8);
    expectClose(t.ci[1], r.paired.ci[1], 1e-8);
  });
  it("Levene", () => {
    const groups = [r.g1, r.g2, r.g3];
    expectClose(leveneTest(groups, "mean").F, r.levene.F);
    expectClose(leveneTest(groups, "mean").p, r.levene.p);
    expectClose(leveneTest(groups, "median").F, r.leveneMedian.F);
    expectClose(leveneTest(groups, "median").p, r.leveneMedian.p);
  });
});

describe("analysis of variance", () => {
  const t = ref.ttests;
  it("one-way with Tukey HSD", () => {
    const a = oneWayAnova([t.g1, t.g2, t.g3]);
    expectClose(a.F, ref.anova.F);
    expectClose(a.p, ref.anova.p);
    a.tukey.forEach((pair, i) => {
      expectClose(pair.p, ref.anova.tukeyP[i], 1e-5, 1e-7);
      expectClose(pair.ciLower, ref.anova.tukeyLow[i], 1e-5);
      expectClose(pair.ciUpper, ref.anova.tukeyHigh[i], 1e-5);
    });
  });
  it("reduces to the t tests for two groups", () => {
    const a = oneWayAnova([t.g1, t.g2]);
    const tt = independentT(summarize(t.g1), summarize(t.g2));
    expectClose(a.F, tt.student.t ** 2);
    expectClose(a.p, tt.student.p);
    expectClose(a.welch.F, tt.welch.t ** 2);
    expectClose(a.welch.df2, tt.welch.df);
    expectClose(a.welch.p, tt.welch.p);
    expectClose(a.tukey[0].p, tt.student.p, 1e-5, 1e-7);
    expectClose(a.gamesHowell[0].p, tt.welch.p, 1e-5, 1e-7);
    expectClose(a.bonferroni[0].p, tt.student.p);
  });
  it("repeated measures with sphericity corrections", () => {
    const r = ref.rm;
    const a = repeatedMeasuresAnova(r.data);
    expectClose(a.F, r.F);
    expectClose(a.p, r.p);
    expectClose(a.ssConditions, r.ssConditions);
    expectClose(a.ssError, r.ssError, 1e-8);
    expectClose(a.epsilonGG, r.epsilonGG, 1e-8);
    expectClose(a.epsilonHF, r.epsilonHF, 1e-8);
    expectClose(a.mauchly!.W, r.W, 1e-8);
    expectClose(a.mauchly!.chi2, r.chi2, 1e-8);
    expectClose(a.mauchly!.p, r.pMauchly, 1e-8);
    expectClose(a.pGG, r.pGG, 1e-8);
  });
  it("repeated measures with two conditions equals the paired t test", () => {
    const a = repeatedMeasuresAnova(t.pre.map((v: number, i: number) => [v, t.post[i]]));
    const p = pairedT(t.pre, t.post);
    expectClose(a.F, p.t ** 2, 1e-8);
    expectClose(a.p, p.p, 1e-8);
  });
  it("two-way with Type III sums of squares (unbalanced)", () => {
    const r = ref.twoWay;
    const a = twoWayAnova(r.a, r.b, r.y);
    expectClose(a.ssError, r.ssError, 1e-8);
    expect(a.dfError).toBe(r.dfError);
    for (const [mine, theirs] of [
      [a.a, r.effectA],
      [a.b, r.effectB],
      [a.interaction, r.effectAB],
    ] as const) {
      expectClose(mine.ss, theirs.ss, 1e-7);
      expect(mine.df).toBe(theirs.df);
      expectClose(mine.F, theirs.F, 1e-7);
      expectClose(mine.p, theirs.p, 1e-7);
    }
    expect(a.balanced).toBe(false);
  });
});

describe("nonparametric tests", () => {
  const t = ref.ttests;
  const r = ref.nonparametric;
  it("Mann-Whitney U", () => {
    const m = mannWhitney(t.g1, t.g2);
    expectClose(m.u1, r.mannWhitney.U1);
    expectClose(m.p, r.mannWhitney.p, 1e-9);
    expectClose(m.pCorrected, r.mannWhitney.pCorrected, 1e-9);
    const exact = mannWhitney(r.u1, r.u2);
    expectClose(exact.u1, r.mannWhitneyExact.U1);
    expectClose(exact.pExact!, r.mannWhitneyExact.p, 1e-10);
    expectClose(mannWhitney(r.u1, r.u2, "less").pExact!, r.mannWhitneyExact.pLess, 1e-10);
  });
  it("Wilcoxon signed-rank", () => {
    const w = wilcoxonSignedRank(t.pre, t.post);
    expectClose(w.p, r.wilcoxon.p, 1e-9);
    expectClose(w.pCorrected, r.wilcoxon.pCorrected, 1e-9);
    const exact = wilcoxonSignedRank(r.wpre, r.wpost);
    expectClose(Math.min(exact.wPositive, exact.wNegative), r.wilcoxon.statistic);
    expectClose(exact.pExact!, r.wilcoxon.pExact, 1e-10);
    expectClose(wilcoxonSignedRank(r.wpre, r.wpost, "greater").pExact!, r.wilcoxon.pExactGreater, 1e-10);
  });
  it("Kruskal-Wallis", () => {
    const k = kruskalWallis([t.g1, t.g2, t.g3]);
    expectClose(k.H, r.kruskal.H);
    expectClose(k.p, r.kruskal.p);
  });
  it("Friedman", () => {
    const f = friedman(ref.rm.data);
    expectClose(f.chi2, r.friedman.chi2);
    expectClose(f.p, r.friedman.p);
  });
});

describe("categorical tests", () => {
  const r = ref.categorical;
  it("chi-square test of independence", () => {
    const c = chiSquareIndependence(r.table);
    expectClose(c.chi2, r.chi2);
    expectClose(c.p, r.p);
    expect(c.df).toBe(r.df);
    c.expected.forEach((row, i) => row.forEach((e, j) => expectClose(e, r.expected[i][j])));
    expectClose(c.likelihoodRatio.g2, r.g2);
    expectClose(c.likelihoodRatio.p, r.pG2);
  });
  it("2×2 tables: Yates and Fisher", () => {
    const c = chiSquareIndependence(r.table22);
    expectClose(c.chi2, r.chi2_22);
    expectClose(c.p, r.p_22);
    expectClose(c.twoByTwo!.yates.chi2, r.yates);
    expectClose(c.twoByTwo!.yates.p, r.pYates);
    expectClose(c.twoByTwo!.fisher.pTwoSided, r.fisher, 1e-10);
    expectClose(c.twoByTwo!.fisher.pGreater, r.fisherGreater, 1e-10);
  });
  it("goodness of fit", () => {
    const g = chiSquareGoodness(r.gof.observed, r.gof.props);
    expectClose(g.chi2, r.gof.chi2);
    expectClose(g.p, r.gof.p);
  });
  it("binomial test and intervals", () => {
    const b = r.binom;
    expectClose(binomialTest(b.x, b.n, b.p0), b.p, 1e-10);
    expectClose(binomialTest(b.x, b.n, b.p0, "less"), b.pLess, 1e-10);
    const w = wilsonInterval(b.x, b.n);
    expectClose(w[0], b.wilson[0], 1e-9);
    expectClose(w[1], b.wilson[1], 1e-9);
    const e = exactInterval(b.x, b.n);
    expectClose(e[0], b.exact[0], 1e-8);
    expectClose(e[1], b.exact[1], 1e-8);
  });
  it("McNemar exact", () => {
    expectClose(mcnemar(r.mcnemarExact.b, r.mcnemarExact.c).pExact, r.mcnemarExact.p, 1e-10);
  });
  it("Cohen's kappa (worked example: po = .70, pe = .50)", () => {
    const k = cohenKappa([
      [20, 5],
      [10, 15],
    ]);
    expectClose(k.observedAgreement, 0.7);
    expectClose(k.expectedAgreement, 0.5);
    expectClose(k.kappa, 0.4);
  });
});

describe("correlation", () => {
  const r = ref.correlation;
  it("Pearson", () => {
    const p = pearson(r.x, r.y);
    expectClose(p.coefficient, r.pearson.r);
    expectClose(p.p, r.pearson.p);
    expectClose(p.ci[0], r.pearson.ci[0], 1e-8);
    expectClose(p.ci[1], r.pearson.ci[1], 1e-8);
  });
  it("Spearman", () => {
    const s = spearman(r.a, r.b);
    expectClose(s.coefficient, r.spearman.rho);
    expectClose(s.p, r.spearman.p);
  });
  it("Kendall tau-b, without and with ties", () => {
    const k = kendall(r.a, r.b);
    expectClose(k.coefficient, r.kendall.tau);
    expectClose(k.p, r.kendall.p, 1e-9);
    const kt = kendall(r.kendallTies.a, r.kendallTies.b);
    expectClose(kt.coefficient, r.kendallTies.tau);
    expectClose(kt.p, r.kendallTies.p, 1e-9);
  });
});

describe("regression", () => {
  it("simple linear", () => {
    const c = ref.correlation;
    const s = ref.regression.simple;
    const m = linearRegression([c.x], c.y, ["x"]);
    expectClose(m.coefficients[0].b, s.slope, 1e-9);
    expectClose(m.intercept.b, s.intercept, 1e-9);
    expectClose(m.r, Math.abs(s.r), 1e-9);
    expectClose(m.coefficients[0].p, s.p, 1e-8);
    expectClose(m.coefficients[0].se, s.seSlope, 1e-8);
    expectClose(m.intercept.se, s.seIntercept, 1e-8);
  });
  it("multiple linear", () => {
    const r = ref.regression.multiple;
    const m = linearRegression([r.x1, r.x2, r.x3], r.y, ["x1", "x2", "x3"]);
    expectClose(m.intercept.b, r.b[0], 1e-7);
    expectClose(m.intercept.se, r.se[0], 1e-7);
    m.coefficients.forEach((c, j) => {
      expectClose(c.b, r.b[j + 1], 1e-7);
      expectClose(c.se, r.se[j + 1], 1e-7);
      expectClose(c.vif, r.vif[j], 1e-7);
    });
    expectClose(m.rSquared, r.r2, 1e-9);
    expectClose(m.F, r.F, 1e-7);
    expectClose(m.durbinWatson, r.dw, 1e-7);
  });
  it("logistic", () => {
    const r = ref.logistic;
    const m = logisticRegression([r.x1, r.x2], r.y, ["x1", "x2"]);
    expectClose(m.intercept.b, r.b[0], 1e-6);
    expectClose(m.intercept.se, r.se[0], 1e-6);
    m.coefficients.forEach((c, j) => {
      expectClose(c.b, r.b[j + 1], 1e-6);
      expectClose(c.se, r.se[j + 1], 1e-6);
    });
    expectClose(m.logLikelihood, r.ll, 1e-8);
    expectClose(m.nullLogLikelihood, r.ll0, 1e-10);
  });
});

describe("normality tests", () => {
  const cases = ref.normality as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  it("Shapiro-Wilk (Royston)", () => {
    for (const c of Object.values(cases)) {
      const s = shapiroWilk(c.data);
      expectClose(s.statistic, c.W, 1e-7);
      expectClose(s.p, c.pW, 1e-5, 1e-9);
    }
  });
  it("Jarque-Bera and D'Agostino-Pearson", () => {
    for (const c of Object.values(cases)) {
      if (c.JB !== undefined) {
        expectClose(jarqueBera(c.data).statistic, c.JB, 1e-9);
        expectClose(jarqueBera(c.data).p, c.pJB, 1e-9);
      }
      if (c.K2 !== undefined) {
        expectClose(dagostinoPearson(c.data).statistic, c.K2, 1e-8);
        expectClose(dagostinoPearson(c.data).p, c.pK2, 1e-8);
      }
    }
  });
  it("Lilliefors and Anderson-Darling statistics, p-values against Monte Carlo", () => {
    for (const c of Object.values(cases)) {
      if (c.D === undefined) continue;
      const l = lilliefors(c.data);
      expectClose(l.statistic, c.D, 1e-9);
      expect(Math.abs(l.p - c.pLillieMC)).toBeLessThan(0.02);
      const a = andersonDarling(c.data);
      expectClose(a.statistic, c.A2, 1e-8);
      expect(Math.abs(a.p - c.pADMC)).toBeLessThan(0.02);
    }
  });
});

describe("reliability", () => {
  it("Cronbach's alpha and item statistics", () => {
    const r = ref.reliability;
    const columns = r.items[0].map((_: number, j: number) => r.items.map((row: number[]) => row[j]));
    const a = cronbachAlpha(columns, []);
    expectClose(a.alpha, r.alpha);
    expectClose(a.standardizedAlpha, r.standardized);
    a.items.forEach((item, j) => {
      expectClose(item.correctedItemTotal, r.itemTotal[j]);
      expectClose(item.alphaIfDeleted, r.alphaIfDeleted[j]);
    });
  });
});

describe("power analysis", () => {
  const r = ref.power;
  it("t tests (noncentral t)", () => {
    for (const [d, n, v] of r.independentT) expectClose(powerIndependentT(d, n, n), v, 1e-6);
    for (const [d, n, v] of r.independentTOneTail) expectClose(powerIndependentT(d, n, n, 0.05, 1), v, 1e-6);
    for (const [dz, n, v] of r.pairedT) expectClose(powerPairedT(dz, n), v, 1e-6);
  });
  it("ANOVA, regression and chi-square (noncentral F and chi-square)", () => {
    for (const [f, k, n, v] of r.anova) expectClose(powerAnova(f, k, n), v, 1e-8);
    for (const [f2, u, n, v] of r.regression) expectClose(powerRegression(f2, u, n), v, 1e-8);
    for (const [w, df, n, v] of r.chiSquare) expectClose(powerChiSquare(w, df, n), v, 1e-8);
  });
  it("required sample sizes match the classic G*Power answers", () => {
    // d = 0.5, alpha = .05, power = .80, two-tailed → 64 per group
    expect(requiredN((n) => powerIndependentT(0.5, n, n), 0.8, 2)).toBe(64);
    // dz = 0.5 → 34 pairs
    expect(requiredN((n) => powerPairedT(0.5, n), 0.8, 2)).toBe(34);
    // f = 0.25, 3 equal groups → 53 per group, N = 159
    expect(requiredN((perGroup) => powerAnova(0.25, 3, 3 * perGroup), 0.8, 2)).toBe(53);
    // r = .30 → 84 or 85 depending on the approximation
    const nR = requiredN((n) => powerCorrelation(0.3, n), 0.8, 4)!;
    expect(nR).toBeGreaterThanOrEqual(84);
    expect(nR).toBeLessThanOrEqual(85);
  });
  it("survey sample size (Cochran)", () => {
    const s = sampleSizeProportion(0.95, 0.05, 0.5, 10_000);
    expect(Math.ceil(s.n0)).toBe(385);
    expect(Math.ceil(s.n)).toBe(370);
    expect(Math.ceil(s.yamane!)).toBe(385);
  });
});

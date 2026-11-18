"""Generates reference values for the statistics engine tests.

Every number is computed with SciPy/NumPy, independently of the TypeScript
implementation. Run it again only when test cases are added:

    python scripts/stats_reference.py

It writes src/lib/stats/__tests__/reference.json, which is committed so the
test suite itself needs no Python.
"""

import json
import math
from pathlib import Path

import numpy as np
from scipy import optimize, special, stats

OUT = Path(__file__).resolve().parent.parent / "src" / "lib" / "stats" / "__tests__" / "reference.json"

g1 = [23, 25, 28, 31, 27, 24, 29, 30, 26, 22, 33, 28]
g2 = [30, 32, 35, 29, 31, 36, 33, 34, 28, 37]
g3 = [20, 22, 19, 24, 21, 23, 18, 25, 22, 20, 21]
x = [2.1, 3.4, 1.9, 5.6, 4.4, 3.8, 6.1, 2.7, 4.9, 5.2, 3.3, 4.1]
y = [1.8, 3.9, 2.2, 6.0, 4.1, 3.5, 6.8, 2.5, 5.5, 4.8, 3.0, 4.6]
# no ties, for the exact rank tests
u1 = [1.1, 2.4, 3.7, 5.2, 6.9, 8.3, 9.6]
u2 = [4.5, 7.1, 10.2, 11.8, 12.4, 13.9, 15.3, 16.6]
pre = [12.5, 14.1, 11.8, 15.9, 13.2, 16.4, 12.9, 14.8, 13.7, 15.1]
post = [13.9, 14.6, 13.1, 17.8, 13.0, 18.2, 14.4, 16.9, 13.2, 17.3]
skewed = [1.2, 1.5, 1.7, 2.1, 2.2, 2.4, 2.9, 3.1, 3.3, 3.8, 4.4, 5.0, 5.9, 7.3, 9.8, 12.4, 15.1, 21.7, 30.2, 44.5,
          1.9, 2.6, 3.5, 4.1, 6.6]
classic = [148, 154, 158, 160, 161, 162, 166, 170, 182, 195, 236]
rm = [
    [45, 50, 55], [42, 42, 45], [36, 41, 43], [39, 35, 40], [51, 55, 59],
    [44, 49, 56], [48, 47, 52], [40, 46, 49], [38, 41, 47], [47, 52, 54],
]
table = [[20, 15, 30], [25, 30, 10], [12, 22, 18]]
table22 = [[12, 5], [3, 9]]
items = [
    [4, 5, 4, 3, 4], [3, 3, 4, 2, 3], [5, 5, 5, 4, 5], [2, 3, 2, 2, 1], [4, 4, 5, 3, 4],
    [3, 2, 3, 3, 2], [5, 4, 4, 5, 5], [1, 2, 2, 1, 2], [4, 4, 3, 4, 4], [3, 4, 3, 2, 3],
    [2, 2, 3, 3, 2], [5, 5, 4, 4, 4],
]
mx1 = [5.1, 6.2, 7.4, 4.8, 9.1, 8.3, 5.9, 7.7, 6.6, 8.8, 4.2, 9.5, 7.0, 6.1, 5.4]
mx2 = [22, 31, 28, 19, 40, 35, 30, 27, 33, 38, 21, 45, 29, 26, 24]
mx3 = [1.2, 0.8, 1.9, 1.1, 0.5, 1.4, 2.2, 0.9, 1.7, 0.6, 2.0, 1.0, 1.5, 1.3, 1.8]
my = [14.2, 18.9, 19.5, 12.1, 27.3, 23.8, 17.2, 20.1, 20.9, 25.7, 12.9, 29.4, 19.8, 17.5, 15.3]
ly = [0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0]
lx1 = [2.1, 3.0, 4.8, 2.5, 5.9, 5.1, 3.3, 4.4, 3.9, 6.2, 1.8, 6.6, 4.0, 3.1, 4.6, 5.5, 2.9, 3.7, 5.0, 4.2]
lx2 = [1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1]
tw_a = ["a1"] * 9 + ["a2"] * 10
tw_b = ["b1", "b1", "b1", "b2", "b2", "b2", "b3", "b3", "b3"] + ["b1", "b1", "b1", "b1", "b2", "b2", "b2", "b3", "b3", "b3"]
tw_y = [10.1, 11.4, 9.8, 12.9, 14.2, 13.1, 15.8, 17.1, 16.2, 11.9, 12.6, 13.4, 12.2, 12.8, 13.9, 14.4, 13.2, 12.1, 14.0]

ref = {}


def f(v):
    return float(v)


# ── distributions ────────────────────────────────────────────────────────
ref["dist"] = {
    "normalCdf": [[z, f(stats.norm.cdf(z))] for z in [-6.5, -3.2, -1.0, 0.0, 0.3, 1.96, 4.7]],
    "normalSf": [[z, f(stats.norm.sf(z))] for z in [-2.0, 0.5, 3.0, 8.0, 12.0]],
    "normalInv": [[p, f(stats.norm.ppf(p))] for p in [1e-12, 1e-5, 0.01, 0.2, 0.5, 0.8, 0.975, 0.9999]],
    "tCdf": [[t, df, f(stats.t.cdf(t, df))] for t, df in [(-2.5, 3), (0.7, 1), (2.228, 10), (1.5, 45.5), (4.0, 200)]],
    "tTwoTailed": [[t, df, f(2 * stats.t.sf(abs(t), df))] for t, df in [(2.5, 20), (-1.1, 4), (8.0, 15), (0.2, 300)]],
    "tInv": [[p, df, f(stats.t.ppf(p, df))] for p, df in [(0.975, 10), (0.95, 1), (0.995, 120), (0.1, 7), (0.999, 2.5)]],
    "chi2Cdf": [[v, df, f(stats.chi2.cdf(v, df))] for v, df in [(0.5, 1), (5, 3), (18.3, 10), (120, 100)]],
    "chi2Sf": [[v, df, f(stats.chi2.sf(v, df))] for v, df in [(3.84, 1), (30, 5), (200, 100), (0.1, 2)]],
    "chi2Inv": [[p, df, f(stats.chi2.ppf(p, df))] for p, df in [(0.95, 1), (0.95, 10), (0.01, 4), (0.999, 60)]],
    "fCdf": [[v, a, b, f(stats.f.cdf(v, a, b))] for v, a, b in [(2.5, 4, 30), (0.4, 2, 9), (5.0, 1, 10), (1.2, 12, 120)]],
    "fSf": [[v, a, b, f(stats.f.sf(v, a, b))] for v, a, b in [(4.96, 1, 10), (15.0, 3, 20), (1.0, 5, 5), (60.0, 2, 40)]],
    "fInv": [[p, a, b, f(stats.f.ppf(p, a, b))] for p, a, b in [(0.95, 3, 20), (0.95, 1, 10), (0.99, 5, 8), (0.9, 10, 100)]],
    "binomPmf": [[k, n, p, f(stats.binom.pmf(k, n, p))] for k, n, p in [(3, 10, 0.5), (0, 20, 0.05), (45, 60, 0.7)]],
    "binomCdf": [[k, n, p, f(stats.binom.cdf(k, n, p))] for k, n, p in [(4, 20, 0.3), (12, 30, 0.37), (99, 200, 0.5)]],
    "poissonCdf": [[k, lam, f(stats.poisson.cdf(k, lam))] for k, lam in [(4, 3), (0, 2), (25, 20.5)]],
    "ncTCdf": [[t, df, d, f(stats.nct.cdf(t, df, d))] for t, df, d in [(2, 10, 1), (-1, 5, 2), (2.0, 58, 2.8), (1.7, 3, 0.5), (2.1, 400, 3.0)]],
    "ncChi2Cdf": [[v, df, lam, f(stats.ncx2.cdf(v, df, lam))] for v, df, lam in [(5, 3, 2), (20, 4, 12.5), (3.84, 1, 7.85)]],
    "ncFCdf": [[v, a, b, lam, f(stats.ncf.cdf(v, a, b, lam))] for v, a, b, lam in [(3, 2, 20, 5), (2.7, 3, 76, 10.0), (4.0, 1, 30, 8.0)]],
    "ptukey": [[q, k, df, f(stats.studentized_range.cdf(q, k, df))] for q, k, df in [(3.877, 3, 10), (3.958, 4, 20), (2.0, 5, 60), (5.5, 6, 12), (3.3, 3, 4000)]],
    "qtukey": [[p, k, df, f(stats.studentized_range.ppf(p, k, df))] for p, k, df in [(0.95, 3, 10), (0.95, 5, 24), (0.99, 4, 16)]],
    "lgamma": [[v, f(special.gammaln(v))] for v in [0.1, 0.5, 1.0, 3.7, 10.0, 100.5, 5000.25]],
    "betaI": [[xx, a, b, f(special.betainc(a, b, xx))] for xx, a, b in [(0.3, 2, 5), (0.5, 3, 3), (0.99, 0.5, 40), (0.02, 150, 0.7)]],
    "gammaP": [[a, xx, f(special.gammainc(a, xx))] for a, xx in [(2.5, 3), (0.5, 0.2), (80, 60), (0.3, 9)]],
}

# ── descriptive ──────────────────────────────────────────────────────────
ax = np.array(skewed)
ref["descriptive"] = {
    "data": skewed,
    "mean": f(ax.mean()),
    "variance": f(ax.var(ddof=1)),
    "sd": f(ax.std(ddof=1)),
    "median": f(np.median(ax)),
    "q1": f(np.percentile(ax, 25)),
    "q3": f(np.percentile(ax, 75)),
    "skewness": f(stats.skew(ax, bias=False)),
    "kurtosis": f(stats.kurtosis(ax, bias=False)),
    "ci": [f(v) for v in stats.t.interval(0.95, len(ax) - 1, loc=ax.mean(), scale=stats.sem(ax))],
}

# ── t tests ──────────────────────────────────────────────────────────────
r1 = stats.ttest_1samp(g1, 25)
ri = stats.ttest_ind(g1, g2, equal_var=True)
rw = stats.ttest_ind(g1, g2, equal_var=False)
rp = stats.ttest_rel(pre, post)
lev = stats.levene(g1, g2, g3, center="mean")
levm = stats.levene(g1, g2, g3, center="median")
ref["ttests"] = {
    "g1": g1, "g2": g2, "g3": g3, "pre": pre, "post": post,
    "one": {"mu": 25, "t": f(r1.statistic), "p": f(r1.pvalue), "df": f(r1.df),
            "ci": [f(v) for v in r1.confidence_interval(0.95)]},
    "oneGreater": f(stats.ttest_1samp(g1, 25, alternative="greater").pvalue),
    "student": {"t": f(ri.statistic), "p": f(ri.pvalue), "df": f(ri.df),
                "ci": [f(v) for v in ri.confidence_interval(0.95)]},
    "welch": {"t": f(rw.statistic), "p": f(rw.pvalue), "df": f(rw.df),
              "ci": [f(v) for v in rw.confidence_interval(0.95)]},
    "studentLess": f(stats.ttest_ind(g1, g2, alternative="less").pvalue),
    "paired": {"t": f(rp.statistic), "p": f(rp.pvalue), "df": f(rp.df),
               "ci": [f(v) for v in rp.confidence_interval(0.95)]},
    "levene": {"F": f(lev.statistic), "p": f(lev.pvalue)},
    "leveneMedian": {"F": f(levm.statistic), "p": f(levm.pvalue)},
}

# ── one-way ANOVA ────────────────────────────────────────────────────────
fa = stats.f_oneway(g1, g2, g3)
tk = stats.tukey_hsd(g1, g2, g3)
tk_ci = tk.confidence_interval(0.95)
ref["anova"] = {
    "F": f(fa.statistic), "p": f(fa.pvalue),
    "tukeyP": [f(tk.pvalue[0][1]), f(tk.pvalue[0][2]), f(tk.pvalue[1][2])],
    "tukeyLow": [f(tk_ci.low[0][1]), f(tk_ci.low[0][2]), f(tk_ci.low[1][2])],
    "tukeyHigh": [f(tk_ci.high[0][1]), f(tk_ci.high[0][2]), f(tk_ci.high[1][2])],
}

# ── repeated measures (independent route: eigenvalues) ───────────────────
R = np.array(rm, dtype=float)
n_s, k_c = R.shape
grand = R.mean()
ss_c = n_s * ((R.mean(axis=0) - grand) ** 2).sum()
ss_s = k_c * ((R.mean(axis=1) - grand) ** 2).sum()
ss_e = ((R - grand) ** 2).sum() - ss_c - ss_s
F_rm = (ss_c / (k_c - 1)) / (ss_e / ((k_c - 1) * (n_s - 1)))
S = np.cov(R, rowvar=False)
C = np.eye(k_c) - np.ones((k_c, k_c)) / k_c
lam = np.sort(np.linalg.eigvalsh(C @ S @ C))[1:]
eps_gg = lam.sum() ** 2 / ((k_c - 1) * (lam ** 2).sum())
W = lam.prod() / (lam.sum() / (k_c - 1)) ** (k_c - 1)
chi_m = -(n_s - 1 - (2 * (k_c - 1) ** 2 + (k_c - 1) + 2) / (6 * (k_c - 1))) * math.log(W)
df_m = k_c * (k_c - 1) / 2 - 1
eps_hf = min(1.0, (n_s * (k_c - 1) * eps_gg - 2) / ((k_c - 1) * (n_s - 1 - (k_c - 1) * eps_gg)))
ref["rm"] = {
    "data": rm, "F": f(F_rm), "p": f(stats.f.sf(F_rm, k_c - 1, (k_c - 1) * (n_s - 1))),
    "ssConditions": f(ss_c), "ssError": f(ss_e),
    "epsilonGG": f(eps_gg), "epsilonHF": f(eps_hf), "W": f(W), "chi2": f(chi_m),
    "pMauchly": f(stats.chi2.sf(chi_m, df_m)),
    "pGG": f(stats.f.sf(F_rm, eps_gg * (k_c - 1), eps_gg * (k_c - 1) * (n_s - 1))),
}

# ── two-way ANOVA, Type III via sum-to-zero coding ───────────────────────
def codes(levels, value):
    idx = levels.index(value)
    return [1.0 if idx == c else (-1.0 if idx == len(levels) - 1 else 0.0) for c in range(len(levels) - 1)]


la = sorted(set(tw_a), key=tw_a.index)
lb = sorted(set(tw_b), key=tw_b.index)
A = np.array([codes(la, v) for v in tw_a])
B = np.array([codes(lb, v) for v in tw_b])
AB = np.array([[a * b for a in ra for b in rb] for ra, rb in zip(A, B)])
Y = np.array(tw_y)
one = np.ones((len(Y), 1))


def sse(*parts):
    X = np.hstack([one, *parts])
    beta, *_ = np.linalg.lstsq(X, Y, rcond=None)
    return float(((Y - X @ beta) ** 2).sum())


sse_full = sse(A, B, AB)
df_e = len(Y) - len(la) * len(lb)
mse = sse_full / df_e


def eff(ss, df):
    F = (ss / df) / mse
    return {"ss": f(ss), "df": df, "F": f(F), "p": f(stats.f.sf(F, df, df_e))}


ref["twoWay"] = {
    "a": tw_a, "b": tw_b, "y": tw_y,
    "ssError": f(sse_full), "dfError": df_e,
    "effectA": eff(sse(B, AB) - sse_full, len(la) - 1),
    "effectB": eff(sse(A, AB) - sse_full, len(lb) - 1),
    "effectAB": eff(sse(A, B) - sse_full, (len(la) - 1) * (len(lb) - 1)),
}

# ── nonparametric ────────────────────────────────────────────────────────
mw = stats.mannwhitneyu(g1, g2, method="asymptotic", use_continuity=False)
mwc = stats.mannwhitneyu(g1, g2, method="asymptotic", use_continuity=True)
mwe = stats.mannwhitneyu(u1, u2, method="exact")
mwe_less = stats.mannwhitneyu(u1, u2, method="exact", alternative="less")
wi = stats.wilcoxon(post, pre, correction=False, method="approx")
wic = stats.wilcoxon(post, pre, correction=True, method="approx")
# differences without ties, for the exact distribution
wpre = [10, 12, 9, 15, 11, 14, 8, 13, 16, 7.5]
wpost = [11.1, 14.3, 8.4, 18.2, 15.5, 19.6, 7.3, 12.2, 22.9, 10.4]
wie = stats.wilcoxon(wpost, wpre, method="exact")
wie_g = stats.wilcoxon(wpost, wpre, method="exact", alternative="greater")
kw = stats.kruskal(g1, g2, g3)
fr = stats.friedmanchisquare(*np.array(rm).T.tolist())
ref["nonparametric"] = {
    "u1": u1, "u2": u2, "wpre": wpre, "wpost": wpost,
    "mannWhitney": {"U1": f(mw.statistic), "p": f(mw.pvalue), "pCorrected": f(mwc.pvalue)},
    "mannWhitneyExact": {"U1": f(mwe.statistic), "p": f(mwe.pvalue), "pLess": f(mwe_less.pvalue)},
    "wilcoxon": {"p": f(wi.pvalue), "pCorrected": f(wic.pvalue), "pExact": f(wie.pvalue),
                 "pExactGreater": f(wie_g.pvalue), "statistic": f(wie.statistic)},
    "kruskal": {"H": f(kw.statistic), "p": f(kw.pvalue)},
    "friedman": {"chi2": f(fr.statistic), "p": f(fr.pvalue)},
}

# ── categorical ──────────────────────────────────────────────────────────
c1 = stats.chi2_contingency(table, correction=False)
cg = stats.chi2_contingency(table, correction=False, lambda_="log-likelihood")
c2 = stats.chi2_contingency(table22, correction=False)
c2y = stats.chi2_contingency(table22, correction=True)
fe = stats.fisher_exact(table22)
fe_g = stats.fisher_exact(table22, alternative="greater")
gof = stats.chisquare([18, 22, 30, 10], f_exp=np.array([0.25, 0.25, 0.3, 0.2]) * 80)
bt = stats.binomtest(14, 40, 0.5)
bt_ci_w = bt.proportion_ci(0.95, method="wilson")
bt_ci_e = bt.proportion_ci(0.95, method="exact")
ref["categorical"] = {
    "table": table, "table22": table22,
    "chi2": f(c1.statistic), "p": f(c1.pvalue), "df": int(c1.dof), "expected": c1.expected_freq.tolist(),
    "g2": f(cg.statistic), "pG2": f(cg.pvalue),
    "chi2_22": f(c2.statistic), "p_22": f(c2.pvalue),
    "yates": f(c2y.statistic), "pYates": f(c2y.pvalue),
    "fisher": f(fe.pvalue), "fisherGreater": f(fe_g.pvalue),
    "gof": {"observed": [18, 22, 30, 10], "props": [0.25, 0.25, 0.3, 0.2], "chi2": f(gof.statistic), "p": f(gof.pvalue)},
    "binom": {"x": 14, "n": 40, "p0": 0.5, "p": f(bt.pvalue),
              "pLess": f(stats.binomtest(14, 40, 0.5, alternative="less").pvalue),
              "wilson": [f(bt_ci_w.low), f(bt_ci_w.high)], "exact": [f(bt_ci_e.low), f(bt_ci_e.high)]},
    "mcnemarExact": {"b": 15, "c": 5, "p": f(stats.binomtest(5, 20, 0.5).pvalue)},
}

# ── correlation ──────────────────────────────────────────────────────────
pr = stats.pearsonr(x, y)
sp = stats.spearmanr(g1[:10], g2)
kt = stats.kendalltau(g1[:10], g2, method="asymptotic")
kt_ties = stats.kendalltau(items_a := [1, 2, 2, 3, 3, 3, 4, 5, 5, 6], items_b := [2, 1, 3, 3, 4, 2, 5, 5, 6, 6], method="asymptotic")
pr_ci = pr.confidence_interval(0.95)
ref["correlation"] = {
    "x": x, "y": y, "a": g1[:10], "b": g2,
    "pearson": {"r": f(pr.statistic), "p": f(pr.pvalue), "ci": [f(pr_ci.low), f(pr_ci.high)]},
    "spearman": {"rho": f(sp.statistic), "p": f(sp.pvalue)},
    "kendall": {"tau": f(kt.statistic), "p": f(kt.pvalue)},
    "kendallTies": {"a": items_a, "b": items_b, "tau": f(kt_ties.statistic), "p": f(kt_ties.pvalue)},
}

# ── regression ───────────────────────────────────────────────────────────
lr = stats.linregress(x, y)
Xm = np.column_stack([np.ones(len(my)), mx1, mx2, mx3])
Ym = np.array(my)
bm = np.linalg.solve(Xm.T @ Xm, Xm.T @ Ym)
res = Ym - Xm @ bm
dfr = len(Ym) - Xm.shape[1]
mse_m = float(res @ res) / dfr
cov_m = mse_m * np.linalg.inv(Xm.T @ Xm)
se_m = np.sqrt(np.diag(cov_m))
sst = float(((Ym - Ym.mean()) ** 2).sum())
r2 = 1 - float(res @ res) / sst
vif = []
for j in range(1, 4):
    others = [c for c in range(1, 4) if c != j]
    Xo = np.column_stack([np.ones(len(my))] + [Xm[:, c] for c in others])
    bo = np.linalg.lstsq(Xo, Xm[:, j], rcond=None)[0]
    rj = Xm[:, j] - Xo @ bo
    vif.append(float(((Xm[:, j] - Xm[:, j].mean()) ** 2).sum() / (rj @ rj)))
ref["regression"] = {
    "simple": {"slope": f(lr.slope), "intercept": f(lr.intercept), "r": f(lr.rvalue), "p": f(lr.pvalue),
               "seSlope": f(lr.stderr), "seIntercept": f(lr.intercept_stderr)},
    "multiple": {"x1": mx1, "x2": mx2, "x3": mx3, "y": my,
                 "b": bm.tolist(), "se": se_m.tolist(), "r2": f(r2),
                 "F": f((sst - float(res @ res)) / 3 / mse_m), "vif": vif,
                 "dw": f(float((np.diff(res) ** 2).sum() / (res @ res)))},
}

# logistic regression by direct likelihood maximisation
Xl = np.column_stack([np.ones(len(ly)), lx1, lx2])
Yl = np.array(ly, dtype=float)


def nll(beta):
    eta = Xl @ beta
    return float(np.sum(np.logaddexp(0, eta) - Yl * eta))


opt = optimize.minimize(nll, np.zeros(3), method="BFGS", options={"gtol": 1e-10})
bl = opt.x
for _ in range(25):  # polish with Newton steps
    pl = 1 / (1 + np.exp(-(Xl @ bl)))
    H = Xl.T @ (Xl * (pl * (1 - pl))[:, None])
    bl = bl + np.linalg.solve(H, Xl.T @ (Yl - pl))
pl = 1 / (1 + np.exp(-(Xl @ bl)))
H = Xl.T @ (Xl * (pl * (1 - pl))[:, None])
se_l = np.sqrt(np.diag(np.linalg.inv(H)))
ll = -nll(bl)
p0 = Yl.mean()
ll0 = float(len(Yl) * (p0 * math.log(p0) + (1 - p0) * math.log(1 - p0)))
ref["logistic"] = {"x1": lx1, "x2": lx2, "y": ly, "b": bl.tolist(), "se": se_l.tolist(), "ll": f(ll), "ll0": f(ll0)}

# ── normality ────────────────────────────────────────────────────────────
rng = np.random.default_rng(20261117)
big = rng.normal(50, 10, 180).round(2).tolist()


def ks_d(values):
    v = np.sort(np.array(values, dtype=float))
    z = (v - v.mean()) / v.std(ddof=1)
    cdf = stats.norm.cdf(z)
    n = len(v)
    return float(max(np.max(np.arange(1, n + 1) / n - cdf), np.max(cdf - np.arange(0, n) / n)))


def ad_a2(values):
    v = np.sort(np.array(values, dtype=float))
    z = (v - v.mean()) / v.std(ddof=1)
    n = len(v)
    i = np.arange(1, n + 1)
    return float(-n - np.sum((2 * i - 1) * (stats.norm.logcdf(z) + stats.norm.logsf(z[::-1]))) / n)


def monte_carlo(stat_fn, n, observed, reps=120000):
    sims = rng.normal(size=(reps, n))
    sims.sort(axis=1)
    z = (sims - sims.mean(axis=1, keepdims=True)) / sims.std(axis=1, ddof=1, keepdims=True)
    cdf = stats.norm.cdf(z)
    idx = np.arange(1, n + 1)
    if stat_fn == "ks":
        vals = np.maximum((idx / n - cdf).max(axis=1), (cdf - (idx - 1) / n).max(axis=1))
    else:
        vals = -n - ((2 * idx - 1) * (np.log(cdf) + np.log1p(-cdf[:, ::-1]))).sum(axis=1) / n
    return float((vals >= observed).mean())


norm_cases = {}
for name, data in [("classic", classic), ("skewed", skewed), ("x", x), ("big", big), ("three", [2.1, 3.5, 9.9])]:
    sw = stats.shapiro(data)
    entry = {"data": data, "W": f(sw.statistic), "pW": f(sw.pvalue)}
    if len(data) >= 8:
        jb = stats.jarque_bera(data)
        entry.update({"D": ks_d(data), "A2": ad_a2(data), "JB": f(jb.statistic), "pJB": f(jb.pvalue)})
        entry["pLillieMC"] = monte_carlo("ks", len(data), entry["D"])
        entry["pADMC"] = monte_carlo("ad", len(data), entry["A2"])
    if len(data) >= 20:
        k2 = stats.normaltest(data)
        entry.update({"K2": f(k2.statistic), "pK2": f(k2.pvalue)})
    norm_cases[name] = entry
ref["normality"] = norm_cases

# ── reliability ──────────────────────────────────────────────────────────
I = np.array(items, dtype=float)
kk = I.shape[1]
tot = I.sum(axis=1)
alpha = kk / (kk - 1) * (1 - I.var(axis=0, ddof=1).sum() / tot.var(ddof=1))
corr = np.corrcoef(I, rowvar=False)
rbar = corr[np.triu_indices(kk, 1)].mean()
item_total = [float(np.corrcoef(I[:, j], tot - I[:, j])[0, 1]) for j in range(kk)]
alpha_del = []
for j in range(kk):
    J = np.delete(I, j, axis=1)
    alpha_del.append(float((kk - 1) / (kk - 2) * (1 - J.var(axis=0, ddof=1).sum() / J.sum(axis=1).var(ddof=1))))
ref["reliability"] = {"items": items, "alpha": f(alpha), "standardized": f(kk * rbar / (1 + (kk - 1) * rbar)),
                      "itemTotal": item_total, "alphaIfDeleted": alpha_del}

# ── power (SciPy noncentral distributions) ───────────────────────────────
def power_t(df, ncp, alpha, tails):
    crit = stats.t.ppf(1 - alpha / tails, df)
    p = stats.nct.sf(crit, df, ncp)
    return float(p + (stats.nct.cdf(-crit, df, ncp) if tails == 2 else 0))


def power_f(df1, df2, lam, alpha):
    return float(stats.ncf.sf(stats.f.ppf(1 - alpha, df1, df2), df1, df2, lam))


ref["power"] = {
    "independentT": [[d, n, f(power_t(2 * n - 2, d * math.sqrt(n / 2), 0.05, 2))] for d, n in [(0.5, 64), (0.8, 26), (0.2, 100), (0.5, 20)]],
    "independentTOneTail": [[0.5, 51, f(power_t(100, 0.5 * math.sqrt(51 / 2), 0.05, 1))]],
    "pairedT": [[dz, n, f(power_t(n - 1, dz * math.sqrt(n), 0.05, 2))] for dz, n in [(0.5, 34), (0.3, 90)]],
    "anova": [[ff, k, n, power_f(k - 1, n - k, ff * ff * n, 0.05)] for ff, k, n in [(0.25, 3, 159), (0.4, 4, 76), (0.1, 5, 300)]],
    "regression": [[f2, u, n, power_f(u, n - u - 1, f2 * n, 0.05)] for f2, u, n in [(0.15, 3, 77), (0.02, 5, 400)]],
    "chiSquare": [[w, df, n, f(stats.ncx2.sf(stats.chi2.ppf(0.95, df), df, w * w * n))] for w, df, n in [(0.3, 1, 88), (0.5, 4, 48), (0.1, 2, 964)]],
}

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(ref, indent=1), encoding="utf-8")
print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")

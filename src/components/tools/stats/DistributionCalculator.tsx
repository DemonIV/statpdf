"use client";

import { useMemo, useState } from "react";
import { DensityPlot } from "@/components/charts/DensityPlot";
import { Choice, NumberField, SelectField } from "@/components/tools/kit/fields";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { fmt, fmtSmart } from "@/lib/format";
import { parseNumber } from "@/lib/parse";
import {
  binomCdf,
  binomPmf,
  chi2Cdf,
  chi2Inv,
  chi2Pdf,
  chi2Sf,
  fCdf,
  fInv,
  fPdf,
  fSf,
  normalCdf,
  normalInv,
  normalPdf,
  normalSf,
  poissonCdf,
  poissonPmf,
  tCdf,
  tInv,
  tPdf,
  tSf,
} from "@/lib/stats/distributions";
import type { ToolProps } from "./shared";

const TOOL = "distribution-calculator";

type Dist = "normal" | "t" | "chi2" | "f" | "exponential" | "binomial" | "poisson";
type Mode = "prob" | "inverse";
type Kind = "below" | "above" | "between" | "exact";

const PARAMS: Record<Dist, string[]> = {
  normal: ["mu", "sigma"],
  t: ["df"],
  chi2: ["df"],
  f: ["df1", "df2"],
  exponential: ["lambda"],
  binomial: ["n", "p"],
  poisson: ["lambda"],
};

const DEFAULTS: Record<string, string> = { mu: "0", sigma: "1", df: "10", df1: "3", df2: "20", lambda: "2", n: "20", p: "0.3" };

const DISCRETE: Dist[] = ["binomial", "poisson"];

interface Model {
  discrete: boolean;
  pdf: (x: number) => number;
  cdf: (x: number) => number;
  sf: (x: number) => number;
  inv: (p: number) => number;
  mean: number;
  variance: number;
  domain: [number, number];
  kRange: [number, number];
}

function makeModel(dist: Dist, p: Record<string, number>): Model | null {
  const pos = (v: number) => Number.isFinite(v) && v > 0;
  const int = (v: number) => Number.isInteger(v) && v >= 1;
  switch (dist) {
    case "normal": {
      const { mu, sigma } = p;
      if (!Number.isFinite(mu) || !pos(sigma)) return null;
      return {
        discrete: false,
        pdf: (x) => normalPdf((x - mu) / sigma) / sigma,
        cdf: (x) => normalCdf((x - mu) / sigma),
        sf: (x) => normalSf((x - mu) / sigma),
        inv: (q) => mu + sigma * normalInv(q),
        mean: mu,
        variance: sigma * sigma,
        domain: [mu - 4 * sigma, mu + 4 * sigma],
        kRange: [0, 0],
      };
    }
    case "t": {
      const { df } = p;
      if (!pos(df)) return null;
      const w = df < 3 ? 8 : 5;
      return {
        discrete: false,
        pdf: (x) => tPdf(x, df),
        cdf: (x) => tCdf(x, df),
        sf: (x) => tSf(x, df),
        inv: (q) => tInv(q, df),
        mean: df > 1 ? 0 : NaN,
        variance: df > 2 ? df / (df - 2) : NaN,
        domain: [-w, w],
        kRange: [0, 0],
      };
    }
    case "chi2": {
      const { df } = p;
      if (!pos(df)) return null;
      return {
        discrete: false,
        pdf: (x) => (x <= 0 ? (df < 2 ? Infinity : df === 2 ? 0.5 : 0) : chi2Pdf(x, df)),
        cdf: (x) => (x <= 0 ? 0 : chi2Cdf(x, df)),
        sf: (x) => (x <= 0 ? 1 : chi2Sf(x, df)),
        inv: (q) => chi2Inv(q, df),
        mean: df,
        variance: 2 * df,
        domain: [0, chi2Inv(0.999, df)],
        kRange: [0, 0],
      };
    }
    case "f": {
      const { df1, df2 } = p;
      if (!pos(df1) || !pos(df2)) return null;
      return {
        discrete: false,
        pdf: (x) => (x <= 0 ? 0 : fPdf(x, df1, df2)),
        cdf: (x) => (x <= 0 ? 0 : fCdf(x, df1, df2)),
        sf: (x) => (x <= 0 ? 1 : fSf(x, df1, df2)),
        inv: (q) => fInv(q, df1, df2),
        mean: df2 > 2 ? df2 / (df2 - 2) : NaN,
        variance: df2 > 4 ? (2 * df2 * df2 * (df1 + df2 - 2)) / (df1 * (df2 - 2) ** 2 * (df2 - 4)) : NaN,
        domain: [0, fInv(0.995, df1, df2)],
        kRange: [0, 0],
      };
    }
    case "exponential": {
      const { lambda } = p;
      if (!pos(lambda)) return null;
      return {
        discrete: false,
        pdf: (x) => (x < 0 ? 0 : lambda * Math.exp(-lambda * x)),
        cdf: (x) => (x <= 0 ? 0 : 1 - Math.exp(-lambda * x)),
        sf: (x) => (x <= 0 ? 1 : Math.exp(-lambda * x)),
        inv: (q) => -Math.log(1 - q) / lambda,
        mean: 1 / lambda,
        variance: 1 / (lambda * lambda),
        domain: [0, -Math.log(0.001) / lambda],
        kRange: [0, 0],
      };
    }
    case "binomial": {
      const { n, p: prob } = p;
      if (!int(n) || !(prob >= 0 && prob <= 1) || n > 100000) return null;
      const m = n * prob;
      const s = Math.sqrt(n * prob * (1 - prob));
      return {
        discrete: true,
        pdf: (k) => binomPmf(k, n, prob),
        cdf: (k) => (k < 0 ? 0 : binomCdf(Math.min(n, Math.floor(k)), n, prob)),
        sf: (k) => (k <= 0 ? 1 : 1 - binomCdf(Math.min(n, Math.floor(k) - 1), n, prob)),
        inv: (q) => {
          for (let k = 0; k <= n; k += 1) if (binomCdf(k, n, prob) >= q - 1e-12) return k;
          return n;
        },
        mean: m,
        variance: s * s,
        domain: [0, n],
        kRange: [Math.max(0, Math.floor(m - 4 * s - 1)), Math.min(n, Math.ceil(m + 4 * s + 1))],
      };
    }
    case "poisson": {
      const { lambda } = p;
      if (!pos(lambda) || lambda > 100000) return null;
      const s = Math.sqrt(lambda);
      return {
        discrete: true,
        pdf: (k) => poissonPmf(k, lambda),
        cdf: (k) => (k < 0 ? 0 : poissonCdf(Math.floor(k), lambda)),
        sf: (k) => (k <= 0 ? 1 : 1 - poissonCdf(Math.floor(k) - 1, lambda)),
        inv: (q) => {
          for (let k = 0; k < lambda + 50 * s + 100; k += 1) if (poissonCdf(k, lambda) >= q - 1e-12) return k;
          return Math.ceil(lambda + 50 * s);
        },
        mean: lambda,
        variance: lambda,
        domain: [0, lambda + 6 * s],
        kRange: [Math.max(0, Math.floor(lambda - 4 * s - 1)), Math.ceil(lambda + 4 * s + 3)],
      };
    }
  }
}

const T = {
  tr: {
    dist: "Dağılım",
    dists: { normal: "Normal", t: "t (Student)", chi2: "Ki-kare (χ²)", f: "F", exponential: "Üstel", binomial: "Binom", poisson: "Poisson" } as Record<Dist, string>,
    params: { mu: "Ortalama (μ)", sigma: "Standart sapma (σ)", df: "Serbestlik derecesi", df1: "sd₁", df2: "sd₂", lambda: "λ (oran)", n: "Deneme sayısı (n)", p: "Başarı olasılığı (p)" } as Record<string, string>,
    mode: "Hesaplama",
    modes: { prob: "Değer → olasılık", inverse: "Olasılık → değer" },
    kind: "Olasılık türü",
    kinds: { below: "P(X ≤ x)", above: "P(X ≥ x)", between: "P(a ≤ X ≤ b)", exact: "P(X = x)" } as Record<Kind, string>,
    x: "Değer (x)",
    a: "Alt sınır (a)",
    b: "Üst sınır (b)",
    prob: "Olasılık",
    probInput: "Kümülatif olasılık P(X ≤ x)",
    value: "Değer",
    complement: "Tümleyen",
    props: "Dağılımın özellikleri",
    mean: "Ortalama",
    variance: "Varyans",
    sd: "Standart sapma",
    figure: "Dağılım ve taralı alan",
    figureDesc: "Olasılık yoğunluk (ya da kütle) fonksiyonu; taralı alan hesaplanan olasılıktır.",
    density: "Yoğunluk",
    cumulative: "P(X ≤ x)",
    invalid: "Dağılım parametrelerini kontrol edin (standart sapma, serbestlik derecesi ve λ pozitif; p 0 ile 1 arasında; n tam sayı).",
    invalidP: "Olasılık 0 ile 1 arasında olmalı.",
  },
  en: {
    dist: "Distribution",
    dists: { normal: "Normal", t: "t (Student)", chi2: "Chi-square (χ²)", f: "F", exponential: "Exponential", binomial: "Binomial", poisson: "Poisson" } as Record<Dist, string>,
    params: { mu: "Mean (μ)", sigma: "Standard deviation (σ)", df: "Degrees of freedom", df1: "df₁", df2: "df₂", lambda: "λ (rate)", n: "Trials (n)", p: "Success probability (p)" } as Record<string, string>,
    mode: "Calculate",
    modes: { prob: "Value → probability", inverse: "Probability → value" },
    kind: "Probability",
    kinds: { below: "P(X ≤ x)", above: "P(X ≥ x)", between: "P(a ≤ X ≤ b)", exact: "P(X = x)" } as Record<Kind, string>,
    x: "Value (x)",
    a: "Lower bound (a)",
    b: "Upper bound (b)",
    prob: "Probability",
    probInput: "Cumulative probability P(X ≤ x)",
    value: "Value",
    complement: "Complement",
    props: "Properties of the distribution",
    mean: "Mean",
    variance: "Variance",
    sd: "Standard deviation",
    figure: "Distribution and shaded area",
    figureDesc: "Probability density (or mass) function; the shaded area is the computed probability.",
    density: "Density",
    cumulative: "P(X ≤ x)",
    invalid: "Check the parameters (standard deviation, degrees of freedom and λ positive; p between 0 and 1; n a whole number).",
    invalidP: "The probability must lie between 0 and 1.",
  },
};

export default function DistributionCalculator({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [dist, setDist] = useState<Dist>("normal");
  const [mode, setMode] = useState<Mode>("prob");
  const [kind, setKind] = useState<Kind>("below");
  const loc = (s: string) => (locale === "tr" ? s.replace(".", ",") : s);
  const [params, setParams] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, loc(v)])));
  const [xText, setXText] = useState(loc("1.96"));
  const [bText, setBText] = useState("");
  const [pText, setPText] = useState(loc("0.95"));
  const discrete = DISCRETE.includes(dist);
  const effectiveKind: Kind = !discrete && kind === "exact" ? "below" : kind;

  const result = useMemo(() => {
    const p = Object.fromEntries(PARAMS[dist].map((k) => [k, parseNumber(params[k] ?? "")]));
    const model = makeModel(dist, p);
    if (!model) return { kind: "error" as const, message: t.invalid };
    if (mode === "inverse") {
      const q = parseNumber(pText);
      if (!Number.isFinite(q)) return { kind: "empty" as const };
      if (!(q > 0 && q < 1)) return { kind: "error" as const, message: t.invalidP };
      return { kind: "inverse" as const, model, q, x: model.inv(q) };
    }
    const x = parseNumber(xText);
    if (!Number.isFinite(x)) return { kind: "empty" as const };
    if (effectiveKind === "between") {
      const b = parseNumber(bText);
      if (!Number.isFinite(b)) return { kind: "empty" as const };
      const [lo, hi] = x <= b ? [x, b] : [b, x];
      const prob = model.discrete ? model.cdf(hi) - model.cdf(lo - 1) : model.cdf(hi) - model.cdf(lo);
      return { kind: "prob" as const, model, prob, lo, hi };
    }
    const prob =
      effectiveKind === "below" ? model.cdf(x) : effectiveKind === "above" ? model.sf(x) : Number.isInteger(x) ? model.pdf(x) : 0;
    return { kind: "prob" as const, model, prob, lo: x, hi: x };
  }, [dist, params, mode, effectiveKind, xText, bText, pText, t]);

  const untouched = dist === "normal" && mode === "prob" && kind === "below" && /^1[.,]96$/.test(xText);
  useTrackResult(TOOL, !untouched && (result.kind === "prob" || result.kind === "inverse") ? JSON.stringify([dist, params, mode, kind, xText, bText, pText]) : null);

  const f4 = (v: number) => fmtSmart(v, locale, 4);
  let output = null;
  if (result.kind === "error") output = <Notice tone="error">{result.message}</Notice>;
  if (result.kind === "prob" || result.kind === "inverse") {
    const { model } = result;
    const xs = (v: number) => fmt(v, locale, model.discrete ? 0 : 4).replace(/([.,]\d*?)0+$/, "$1").replace(/[.,]$/, "");
    const label =
      result.kind === "inverse"
        ? `P(X ≤ x) = ${f4(result.q)}`
        : effectiveKind === "between"
          ? `P(${xs(result.lo)} ≤ X ≤ ${xs(result.hi)})`
          : effectiveKind === "below"
            ? `P(X ≤ ${xs(result.lo)})`
            : effectiveKind === "above"
              ? `P(X ≥ ${xs(result.lo)})`
              : `P(X = ${xs(result.lo)})`;
    const [d0, d1] = model.domain;
    const shade: [number, number][] =
      result.kind === "inverse"
        ? [[d0, result.x]]
        : effectiveKind === "between"
          ? [[result.lo, result.hi]]
          : effectiveKind === "below"
            ? [[d0, result.lo]]
            : effectiveKind === "above"
              ? [[result.lo, d1]]
              : [];
    const kShade = (k: number) =>
      result.kind === "inverse"
        ? k <= result.x
        : effectiveKind === "between"
          ? k >= result.lo && k <= result.hi
          : effectiveKind === "below"
            ? k <= result.lo
            : effectiveKind === "above"
              ? k >= result.lo
              : k === result.lo;
    const markerX = result.kind === "inverse" ? result.x : result.lo;
    const [k0, k1] = model.kRange;
    const kMin = Math.max(0, Math.min(k0, Math.floor(markerX)));
    const kMax = Math.min(Math.max(k1, Math.ceil(result.kind === "prob" ? result.hi : markerX)), kMin + 150);
    const base = {
      number: 1,
      title: t.figure,
      description: t.figureDesc,
      labels: L,
      toolId: TOOL,
      fileName: `distribution-${dist}`,
      locale,
      names: { density: t.density, cumulative: t.cumulative },
      cdf: model.cdf,
      xTitle: "x",
    };
    output = (
      <Results>
        <KeyFigures
          items={
            result.kind === "inverse"
              ? [
                  { label: label, value: <span>x = {xs(result.x)}</span>, mark: true },
                  { label: `P(X > x)`, value: f4(1 - result.q) },
                ]
              : [
                  { label, value: f4(result.prob), mark: true },
                  { label: t.complement, value: f4(1 - result.prob) },
                ]
          }
        />
        {model.discrete ? (
          <DensityPlot {...base} kind="discrete" pmf={model.pdf} kMin={kMin} kMax={kMax} shade={kShade} />
        ) : (
          <DensityPlot
            {...base}
            kind="continuous"
            pdf={model.pdf}
            domain={[Math.min(d0, markerX), Math.max(d1, result.kind === "prob" ? result.hi : markerX)]}
            shade={shade}
            markers={
              result.kind === "prob" && effectiveKind === "between"
                ? [
                    { x: result.lo, label: `a = ${xs(result.lo)}` },
                    { x: result.hi, label: `b = ${xs(result.hi)}` },
                  ]
                : [{ x: markerX, label: `x = ${xs(markerX)}` }]
            }
          />
        )}
        <ResultTable
          number={1}
          title={`${t.props}: ${t.dists[dist]}`}
          labels={L}
          toolId={TOOL}
          head={["", t.value]}
          rows={[
            ...PARAMS[dist].map((k) => ({ cells: [t.params[k], params[k] ?? ""] })),
            { rule: true, cells: [t.mean, Number.isFinite(model.mean) ? f4(model.mean) : "—"] },
            { cells: [t.variance, Number.isFinite(model.variance) ? f4(model.variance) : "—"] },
            { cells: [t.sd, Number.isFinite(model.variance) ? f4(Math.sqrt(model.variance)) : "—"] },
          ]}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setDist("normal");
        setParams((prev) => ({ ...prev, mu: loc("100"), sigma: loc("15") }));
        setMode("prob");
        setKind("between");
        setXText(loc("85"));
        setBText(loc("115"));
      }}
      onClear={() => {
        setParams(Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, loc(v)])));
        setXText("");
        setBText("");
        setPText("");
      }}
      toolbar={<Choice legend={t.mode} value={mode} onChange={setMode} options={(["prob", "inverse"] as const).map((m) => ({ value: m, label: t.modes[m] }))} />}
      input={
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label={t.dist} value={dist} onChange={setDist} options={(Object.keys(PARAMS) as Dist[]).map((d) => ({ value: d, label: t.dists[d] }))} />
            {PARAMS[dist].map((k) => (
              <NumberField key={k} label={t.params[k]} value={params[k] ?? ""} onChange={(v) => setParams((prev) => ({ ...prev, [k]: v }))} />
            ))}
          </div>
          {mode === "prob" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Choice
                legend={t.kind}
                value={effectiveKind}
                onChange={setKind}
                options={(discrete ? (["below", "above", "between", "exact"] as const) : (["below", "above", "between"] as const)).map((k) => ({ value: k, label: t.kinds[k] }))}
                className="sm:col-span-3"
              />
              <NumberField label={effectiveKind === "between" ? t.a : t.x} value={xText} onChange={setXText} />
              {effectiveKind === "between" ? <NumberField label={t.b} value={bText} onChange={setBText} /> : null}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField label={t.probInput} value={pText} onChange={setPText} />
            </div>
          )}
        </div>
      }
      output={output}
    />
  );
}

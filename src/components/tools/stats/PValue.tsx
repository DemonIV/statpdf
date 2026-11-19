"use client";

import { useMemo, useState } from "react";
import { DensityPlot, type Marker } from "@/components/charts/DensityPlot";
import { Choice, NumberField, SelectField } from "@/components/tools/kit/fields";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, fmtDf, it, type ApaText } from "@/lib/apa";
import { fmt, fmtP, fmtSmart, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { parseNumber } from "@/lib/parse";
import {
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
  tCdf,
  tInv,
  tPdf,
  tSf,
} from "@/lib/stats/distributions";
import { f2, type ToolProps } from "./shared";

const TOOL = "p-value";

type Dist = "z" | "t" | "chi2" | "f" | "r";
type Mode = "p" | "critical";
type Tail = "two" | "left" | "right";

const T = {
  tr: {
    mode: "Hesaplama",
    modes: { p: "p-değeri", critical: "Kritik değer" },
    dist: "Test istatistiği",
    dists: { z: "z (standart normal)", t: "t", chi2: "Ki-kare (χ²)", f: "F", r: "Korelasyon (r)" } as Record<Dist, string>,
    stat: "Test istatistiği",
    df: "Serbestlik derecesi (sd)",
    df1: "sd₁ (pay)",
    df2: "sd₂ (payda)",
    n: "Örneklem büyüklüğü (n)",
    alpha: "Anlamlılık düzeyi (α)",
    tail: "Yön",
    tails: { two: "Çift yönlü", left: "Sol kuyruk", right: "Sağ kuyruk" } as Record<Tail, string>,
    pLabel: "p-değeri",
    critical: "Kritik değer",
    figure: "Dağılım ve kuyruk alanı",
    figureDesc: "Taralı alan p-değerini ya da ret bölgesini gösterir.",
    density: "Yoğunluk",
    cumulative: "Kümülatif olasılık",
    invalid: "Değerleri kontrol edin: serbestlik dereceleri pozitif, korelasyon −1 ile 1 arasında, n en az 3 olmalı.",
    invalidAlpha: "α 0 ile 1 arasında olmalı (örneğin 0,05).",
    rNote: (t: string, df: number) => `r, t = r·√(n − 2) / √(1 − r²) = ${t} değerine çevrilerek sd = ${df} ile test edilmiştir.`,
    oneTailed: " (tek yönlü)",
    verdict: (sig: boolean, a: string) => (sig ? `p < α = ${a}: sıfır hipotezi reddedilir.` : `p ≥ α = ${a}: sıfır hipotezi reddedilmez.`),
    criticalSentence: (a: string, dfText: string, tail: string, sym: ApaText, value: string): ApaText =>
      apa`α = ${a}${dfText ? ` ve ${dfText}` : ""} için ${tail} kritik değer ${sym} = ${value} olarak bulunur.`,
  },
  en: {
    mode: "Calculate",
    modes: { p: "p-value", critical: "Critical value" },
    dist: "Test statistic",
    dists: { z: "z (standard normal)", t: "t", chi2: "Chi-square (χ²)", f: "F", r: "Correlation (r)" } as Record<Dist, string>,
    stat: "Test statistic",
    df: "Degrees of freedom (df)",
    df1: "df₁ (numerator)",
    df2: "df₂ (denominator)",
    n: "Sample size (n)",
    alpha: "Significance level (α)",
    tail: "Tails",
    tails: { two: "Two-tailed", left: "Left-tailed", right: "Right-tailed" } as Record<Tail, string>,
    pLabel: "p-value",
    critical: "Critical value",
    figure: "Distribution and tail area",
    figureDesc: "The shaded area shows the p-value or the rejection region.",
    density: "Density",
    cumulative: "Cumulative probability",
    invalid: "Check the values: degrees of freedom must be positive, a correlation lies between −1 and 1, and n must be at least 3.",
    invalidAlpha: "α must lie between 0 and 1 (for example 0.05).",
    rNote: (t: string, df: number) => `r is converted to t = r·√(n − 2) / √(1 − r²) = ${t} and tested with df = ${df}.`,
    oneTailed: " (one-tailed)",
    verdict: (sig: boolean, a: string) => (sig ? `p < α = ${a}: reject the null hypothesis.` : `p ≥ α = ${a}: do not reject the null hypothesis.`),
    criticalSentence: (a: string, dfText: string, tail: string, sym: ApaText, value: string): ApaText =>
      apa`For α = ${a}${dfText ? ` and ${dfText}` : ""}, the ${tail} critical value is ${sym} = ${value}.`,
  },
};

interface Dens {
  pdf: (x: number) => number;
  cdf: (x: number) => number;
  sf: (x: number) => number;
  inv: (p: number) => number;
  domain: [number, number];
  symmetric: boolean;
}

function density(dist: Dist, df: number, df1: number, df2: number): Dens {
  if (dist === "z") return { pdf: normalPdf, cdf: normalCdf, sf: normalSf, inv: normalInv, domain: [-4, 4], symmetric: true };
  if (dist === "t" || dist === "r") {
    const w = df < 3 ? 8 : 5;
    return { pdf: (x) => tPdf(x, df), cdf: (x) => tCdf(x, df), sf: (x) => tSf(x, df), inv: (p) => tInv(p, df), domain: [-w, w], symmetric: true };
  }
  if (dist === "chi2")
    return { pdf: (x) => (x <= 0 ? 0 : chi2Pdf(x, df)), cdf: (x) => (x <= 0 ? 0 : chi2Cdf(x, df)), sf: (x) => (x <= 0 ? 1 : chi2Sf(x, df)), inv: (p) => chi2Inv(p, df), domain: [0, chi2Inv(0.999, df)], symmetric: false };
  return { pdf: (x) => (x <= 0 ? 0 : fPdf(x, df1, df2)), cdf: (x) => (x <= 0 ? 0 : fCdf(x, df1, df2)), sf: (x) => (x <= 0 ? 1 : fSf(x, df1, df2)), inv: (p) => fInv(p, df1, df2), domain: [0, fInv(0.995, df1, df2)], symmetric: false };
}

export default function PValue({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const loc = (s: string) => (locale === "tr" ? s.replace(".", ",") : s);
  const [mode, setMode] = useState<Mode>("p");
  const [dist, setDist] = useState<Dist>("t");
  const [tail, setTail] = useState<Tail>("two");
  const [v, setV] = useState<Record<string, string>>(() => ({ stat: loc("2.45"), df: "24", df1: "2", df2: "40", n: "30", alpha: loc("0.05") }));
  const set = (key: string) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));
  const symmetric = dist === "z" || dist === "t" || dist === "r";
  const tailUsed: Tail = symmetric ? tail : "right";

  const result = useMemo(() => {
    const stat = parseNumber(v.stat ?? "");
    const df = parseNumber(v.df ?? "");
    const df1 = parseNumber(v.df1 ?? "");
    const df2 = parseNumber(v.df2 ?? "");
    const n = parseNumber(v.n ?? "");
    const alpha = parseNumber(v.alpha ?? "");
    const effDf = dist === "r" ? n - 2 : df;
    if ((dist === "t" || dist === "chi2") && !(df > 0)) return { kind: "error" as const, message: t.invalid };
    if (dist === "f" && !(df1 > 0 && df2 > 0)) return { kind: "error" as const, message: t.invalid };
    if (dist === "r" && !(n >= 3)) return { kind: "error" as const, message: t.invalid };
    const d = density(dist, effDf, df1, df2);
    if (mode === "critical") {
      if (!(alpha > 0 && alpha < 1)) return { kind: "error" as const, message: t.invalidAlpha };
      const crit =
        tailUsed === "two" ? d.inv(1 - alpha / 2) : tailUsed === "right" ? d.inv(1 - alpha) : d.inv(alpha);
      return { kind: "critical" as const, d, crit, alpha, effDf, df1, df2 };
    }
    if (!Number.isFinite(stat)) return { kind: "empty" as const };
    if (dist === "r" && !(Math.abs(stat) < 1)) return { kind: "error" as const, message: t.invalid };
    if ((dist === "chi2" || dist === "f") && stat < 0) return { kind: "error" as const, message: t.invalid };
    const x = dist === "r" ? (stat * Math.sqrt(n - 2)) / Math.sqrt(1 - stat * stat) : stat;
    const p = tailUsed === "two" ? Math.min(1, 2 * d.sf(Math.abs(x))) : tailUsed === "right" ? d.sf(x) : d.cdf(x);
    return { kind: "p" as const, d, x, stat, p, effDf, df1, df2, alpha: alpha > 0 && alpha < 1 ? alpha : 0.05 };
  }, [v, dist, mode, tailUsed, t]);

  const untouched = mode === "p" && dist === "t" && tail === "two" && /^2[.,]45$/.test(v.stat ?? "") && v.df === "24";
  useTrackResult(TOOL, !untouched && (result.kind === "p" || result.kind === "critical") ? JSON.stringify([mode, dist, tail, v]) : null);

  const statSymbol = (df: number, df1: number, df2: number, locale: Locale): ApaText =>
    dist === "z"
      ? [it("z")]
      : dist === "t"
        ? apa`${it("t")}(${fmtDf(df, locale)})`
        : dist === "r"
          ? apa`${it("r")}(${fmtDf(df, locale)})`
          : dist === "chi2"
            ? apa`χ²(${fmtDf(df, locale)})`
            : apa`${it("F")}(${fmtDf(df1, locale)}, ${fmtDf(df2, locale)})`;

  let output = null;
  if (result.kind === "error") output = <Notice tone="error">{result.message}</Notice>;
  if (result.kind === "p" || result.kind === "critical") {
    const { d } = result;
    const [d0, d1] = d.domain;
    const base = {
      number: 1,
      title: t.figure,
      description: t.figureDesc,
      labels: L,
      toolId: TOOL,
      fileName: `p-value-${dist}`,
      locale,
      names: { density: t.density, cumulative: t.cumulative },
      cdf: d.cdf,
      xTitle: dist === "r" ? "t" : dist === "chi2" ? "χ²" : dist,
    };
    if (result.kind === "p") {
      const { x, p, alpha } = result;
      const sig = p < alpha;
      const ax = Math.abs(x);
      const shade: [number, number][] =
        tailUsed === "two" ? [[d0, -ax], [ax, d1]] : tailUsed === "right" ? [[x, d1]] : [[d0, x]];
      const markers: Marker[] = tailUsed === "two" ? [{ x: -ax, label: f2(-ax, locale) }, { x: ax, label: f2(ax, locale) }] : [{ x, label: f2(x, locale) }];
      const statText = dist === "r" ? fmtUnit(result.stat, locale, 2) : f2(result.stat, locale);
      output = (
        <Results>
          <div className="space-y-4">
            <KeyFigures
              items={[
                { label: <i>p</i>, value: fmtP(p, locale), mark: sig, hint: fmtSmart(p, locale, 6) },
                { label: t.tail, value: t.tails[tailUsed] },
              ]}
            />
            <Verdict significant={sig} labels={L}>
              {t.verdict(sig, fmtUnit(alpha, locale, 2))}
            </Verdict>
          </div>
          <ApaBox
            text={apa`${statSymbol(result.effDf, result.df1, result.df2, locale)} = ${statText}, ${apaP(p, locale)}${tailUsed === "two" || !symmetric ? "" : t.oneTailed}`}
            labels={L}
            toolId={TOOL}
          />
          {dist === "r" ? (
            <Notice>
              <p>{t.rNote(f2(x, locale), result.effDf)}</p>
            </Notice>
          ) : null}
          <DensityPlot
            {...base}
            kind="continuous"
            pdf={d.pdf}
            domain={[Math.min(d0, x - 0.5), Math.max(d1, x + 0.5)]}
            shade={shade}
            markers={markers}
          />
        </Results>
      );
    } else {
      const { crit, alpha } = result;
      const value = tailUsed === "two" ? `±${fmt(Math.abs(crit), locale, 3)}` : fmt(crit, locale, 3);
      const critR = dist === "r" ? crit / Math.sqrt(crit * crit + result.effDf) : NaN;
      const shade: [number, number][] =
        tailUsed === "two" ? [[d0, -Math.abs(crit)], [Math.abs(crit), d1]] : tailUsed === "right" ? [[crit, d1]] : [[d0, crit]];
      const markers: Marker[] =
        tailUsed === "two" ? [{ x: -Math.abs(crit), label: fmt(-Math.abs(crit), locale, 3) }, { x: Math.abs(crit), label: fmt(Math.abs(crit), locale, 3) }] : [{ x: crit, label: fmt(crit, locale, 3) }];
      const dfText =
        dist === "z" ? "" : dist === "f" ? `${locale === "tr" ? "sd" : "df"} = ${result.df1}, ${result.df2}` : `${locale === "tr" ? "sd" : "df"} = ${fmtDf(result.effDf, locale)}`;
      const sym = dist === "chi2" ? ["χ²"] : [it(dist === "r" ? "t" : dist === "f" ? "F" : dist)];
      output = (
        <Results>
          <KeyFigures
            items={[
              { label: t.critical, value, mark: true },
              ...(dist === "r" ? [{ label: <><i>r</i> {locale === "tr" ? "kritik" : "critical"}</>, value: `${tailUsed === "two" ? "±" : ""}${fmtUnit(Math.abs(critR), locale, 3)}` }] : []),
              { label: "α", value: fmtUnit(alpha, locale, 3).replace(/0+$/, "") },
            ]}
          />
          <ApaBox text={t.criticalSentence(fmtUnit(alpha, locale, 3).replace(/0+$/, ""), dfText, t.tails[tailUsed].toLowerCase(), sym, value)} labels={L} toolId={TOOL} />
          <DensityPlot {...base} kind="continuous" pdf={d.pdf} domain={[d0, Math.max(d1, crit + 0.5)]} shade={shade} markers={markers} />
        </Results>
      );
    }
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setMode("p");
        setDist("t");
        setTail("two");
        setV({ stat: loc("2.45"), df: "24", df1: "2", df2: "40", n: "30", alpha: loc("0.05") });
      }}
      onClear={() => setV({ stat: "", df: "", df1: "", df2: "", n: "", alpha: loc("0.05") })}
      toolbar={<Choice legend={t.mode} value={mode} onChange={setMode} options={(["p", "critical"] as const).map((m) => ({ value: m, label: t.modes[m] }))} />}
      input={
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label={t.dist} value={dist} onChange={setDist} options={(["z", "t", "chi2", "f", "r"] as const).map((d) => ({ value: d, label: t.dists[d] }))} />
            {mode === "p" ? <NumberField label={dist === "r" ? "r" : t.stat} value={v.stat ?? ""} onChange={set("stat")} /> : null}
            <NumberField label={t.alpha} value={v.alpha ?? ""} onChange={set("alpha")} />
            {dist === "t" || dist === "chi2" ? <NumberField label={t.df} value={v.df ?? ""} onChange={set("df")} /> : null}
            {dist === "r" ? <NumberField label={t.n} value={v.n ?? ""} onChange={set("n")} /> : null}
            {dist === "f" ? (
              <>
                <NumberField label={t.df1} value={v.df1 ?? ""} onChange={set("df1")} />
                <NumberField label={t.df2} value={v.df2 ?? ""} onChange={set("df2")} />
              </>
            ) : null}
          </div>
          {symmetric ? (
            <Choice legend={t.tail} value={tail} onChange={setTail} options={(["two", "left", "right"] as const).map((x) => ({ value: x, label: t.tails[x] }))} />
          ) : null}
        </div>
      }
      output={output}
    />
  );
}

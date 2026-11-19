"use client";

import { useMemo, useState } from "react";
import { Choice, NumberField, SelectField } from "@/components/tools/kit/fields";
import { useNumber, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, apaCi, it, magnitudeWord, symbols, type ApaText } from "@/lib/apa";
import { fmt, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import {
  dFromMeans,
  dFromOddsRatio,
  dFromR,
  dFromT,
  eta2FromD,
  eta2FromF,
  fFromEta2,
  magnitudeOfD,
  magnitudeOfEta2,
  magnitudeOfR,
  oddsRatioFromD,
  rFromD,
  rFromT,
} from "@/lib/stats/effect";
import { ciText, f2, type ToolProps } from "./shared";

const TOOL = "effect-size";

type Mode = "means" | "t" | "f" | "convert";
type From = "d" | "r" | "eta2" | "or";

interface Effects {
  d: number;
  g?: number;
  glass?: number;
  dCi?: [number, number];
  r: number;
  eta2: number;
  partial?: boolean;
  f: number;
  or: number;
  omega2?: number;
}

const T = {
  tr: {
    mode: "Elinizdeki bilgi",
    modes: { means: "İki grubun ortalamaları", t: "t değeri", f: "F değeri", convert: "Başka bir etki büyüklüğü" },
    m: (i: number) => `${i}. grup ortalaması`,
    s: (i: number) => `${i}. grup standart sapması`,
    n: (i: number) => `${i}. grup n`,
    t: "t değeri",
    F: "F değeri",
    df1: "Pay serbestlik derecesi (sd₁)",
    df2: "Payda serbestlik derecesi (sd₂)",
    from: "Dönüştürülecek ölçü",
    fromOptions: { d: "Cohen d", r: "Korelasyon r", eta2: "Eta kare (η²)", or: "Odds oranı" },
    value: "Değer",
    table: "Etki büyüklükleri ve karşılıkları",
    measure: "Ölçü",
    magnitude: "Büyüklük",
    note: "Dönüşümler eşit büyüklükte iki grup varsayar. Büyüklük etiketleri Cohen (1988) ölçütlerine göredir: d için 0,2 / 0,5 / 0,8; r için ,10 / ,30 / ,50; η² için ,01 / ,06 / ,14.",
    partialNote: "F değerinden hesaplanan η² kısmi eta karedir (η²p).",
    approx: "yaklaşık, sd₁ = 1",
    invalid: "Değerleri kontrol edin: standart sapmalar ve n'ler pozitif olmalı.",
    report: (e: Effects, mode: Mode, locale: Locale): ApaText => {
      if (mode === "f")
        return apa`Kısmi eta kare η²p = ${fmtUnit(e.eta2, locale, 2)} olarak hesaplanmıştır; bu değer ${magnitudeWord(magnitudeOfEta2(e.eta2), locale)} düzeyde bir etkiye karşılık gelir.`;
      return apa`Etki büyüklüğü Cohen ${it("d")} = ${f2(e.d, locale)} olarak hesaplanmıştır${e.dCi ? apa`, ${apaCi(e.dCi[0], e.dCi[1], 0.95, locale)}` : ""}; bu değer ${magnitudeWord(magnitudeOfD(e.d), locale)} düzeyde bir etkiye karşılık gelir.`;
    },
  },
  en: {
    mode: "What you have",
    modes: { means: "Means of two groups", t: "A t value", f: "An F value", convert: "Another effect size" },
    m: (i: number) => `Group ${i} mean`,
    s: (i: number) => `Group ${i} standard deviation`,
    n: (i: number) => `Group ${i} n`,
    t: "t value",
    F: "F value",
    df1: "Numerator degrees of freedom (df₁)",
    df2: "Denominator degrees of freedom (df₂)",
    from: "Convert from",
    fromOptions: { d: "Cohen's d", r: "Correlation r", eta2: "Eta squared (η²)", or: "Odds ratio" },
    value: "Value",
    table: "Effect sizes and their equivalents",
    measure: "Measure",
    magnitude: "Magnitude",
    note: "Conversions assume two groups of equal size. Magnitude labels follow Cohen (1988): 0.2 / 0.5 / 0.8 for d; .10 / .30 / .50 for r; .01 / .06 / .14 for η².",
    partialNote: "η² computed from an F value is partial eta squared (η²p).",
    approx: "approximate, df₁ = 1",
    invalid: "Check the values: standard deviations and sample sizes must be positive.",
    report: (e: Effects, mode: Mode, locale: Locale): ApaText => {
      if (mode === "f")
        return apa`Partial eta squared was η²p = ${fmtUnit(e.eta2, locale, 2)}, a ${magnitudeWord(magnitudeOfEta2(e.eta2), locale)} effect.`;
      return apa`The effect size was Cohen's ${it("d")} = ${f2(e.d, locale)}${e.dCi ? apa`, ${apaCi(e.dCi[0], e.dCi[1], 0.95, locale)}` : ""}, a ${magnitudeWord(magnitudeOfD(e.d), locale)} effect.`;
    },
  },
};

const fromD = (d: number): Effects => {
  const r = rFromD(d);
  const eta2 = eta2FromD(d);
  return { d, r, eta2, f: fFromEta2(eta2), or: oddsRatioFromD(d) };
};

export default function EffectSize({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [mode, setMode] = useState<Mode>("means");
  const [f, setF] = useState<Record<string, string>>({});
  const [from, setFrom] = useState<From>("d");
  const set = (key: string) => (value: string) => setF((prev) => ({ ...prev, [key]: value }));
  const m1 = useNumber(f.m1 ?? "");
  const s1 = useNumber(f.s1 ?? "");
  const n1 = useNumber(f.n1 ?? "");
  const m2 = useNumber(f.m2 ?? "");
  const s2 = useNumber(f.s2 ?? "");
  const n2 = useNumber(f.n2 ?? "");
  const tv = useNumber(f.t ?? "");
  const tn1 = useNumber(f.tn1 ?? "");
  const tn2 = useNumber(f.tn2 ?? "");
  const Fv = useNumber(f.F ?? "");
  const df1 = useNumber(f.df1 ?? "");
  const df2 = useNumber(f.df2 ?? "");
  const cv = useNumber(f.value ?? "");

  const result = useMemo((): { kind: "empty" } | { kind: "error" } | { kind: "ok"; e: Effects } => {
    const ok = (...v: number[]) => v.every(Number.isFinite);
    if (mode === "means") {
      if (!ok(m1, s1, n1, m2, s2, n2)) return { kind: "empty" };
      if (!(s1 > 0 && s2 > 0 && n1 >= 2 && n2 >= 2)) return { kind: "error" };
      const sd = dFromMeans(m1, s1, n1, m2, s2, n2, 0.95);
      return { kind: "ok", e: { ...fromD(sd.d), r: rFromD(sd.d, n1, n2), g: sd.g, glass: sd.glass, dCi: sd.ci } };
    }
    if (mode === "t") {
      if (!ok(tv, tn1, tn2)) return { kind: "empty" };
      if (!(tn1 >= 2 && tn2 >= 2)) return { kind: "error" };
      const d = dFromT(tv, tn1, tn2);
      const df = tn1 + tn2 - 2;
      const g = d * (1 - 3 / (4 * df - 1));
      return { kind: "ok", e: { ...fromD(d), g, r: rFromT(tv, df), eta2: (tv * tv) / (tv * tv + df) } };
    }
    if (mode === "f") {
      if (!ok(Fv, df1, df2)) return { kind: "empty" };
      if (!(Fv >= 0 && df1 >= 1 && df2 >= 1)) return { kind: "error" };
      const eta2 = eta2FromF(Fv, df1, df2);
      const omega2 = Math.max(0, (df1 * (Fv - 1)) / (df1 * (Fv - 1) + df1 + df2 + 1));
      const d = df1 === 1 ? (2 * Math.sqrt(Fv)) / Math.sqrt(df2) : NaN;
      return { kind: "ok", e: { d, r: Math.sqrt(eta2), eta2, partial: true, f: fFromEta2(eta2), or: Number.isFinite(d) ? oddsRatioFromD(d) : NaN, omega2 } };
    }
    if (!ok(cv)) return { kind: "empty" };
    if (from === "d") return { kind: "ok", e: fromD(cv) };
    if (from === "r") return Math.abs(cv) < 1 ? { kind: "ok", e: { ...fromD(dFromR(cv)), r: cv } } : { kind: "error" };
    if (from === "eta2") return cv >= 0 && cv < 1 ? { kind: "ok", e: { ...fromD(dFromR(Math.sqrt(cv))), eta2: cv } } : { kind: "error" };
    return cv > 0 ? { kind: "ok", e: { ...fromD(dFromOddsRatio(cv)), or: cv } } : { kind: "error" };
  }, [mode, from, m1, s1, n1, m2, s2, n2, tv, tn1, tn2, Fv, df1, df2, cv]);

  useTrackResult(TOOL, result.kind === "ok" ? JSON.stringify([mode, from, f]) : null);

  let output = null;
  if (result.kind === "error") output = <Notice tone="error">{t.invalid}</Notice>;
  if (result.kind === "ok") {
    const { e } = result;
    const show = (v: number | undefined, unit = false) => (v === undefined || !Number.isFinite(v) ? "—" : unit ? fmtUnit(v, locale, 3) : fmt(v, locale, 3));
    const dLabel = mode === "f" ? `Cohen d (${t.approx})` : "Cohen d";
    output = (
      <Results>
        <KeyFigures
          items={[
            ...(Number.isFinite(e.d) ? [{ label: <>Cohen <i>d</i></>, value: f2(e.d, locale), hint: magnitudeWord(magnitudeOfD(e.d), locale) }] : []),
            ...(e.g !== undefined ? [{ label: <>Hedges <i>g</i></>, value: f2(e.g, locale) }] : []),
            { label: <i>r</i>, value: fmtUnit(e.r, locale, 3), hint: magnitudeWord(magnitudeOfR(e.r), locale) },
            { label: e.partial ? "η²p" : "η²", value: fmtUnit(e.eta2, locale, 3), hint: magnitudeWord(magnitudeOfEta2(e.eta2), locale) },
          ]}
        />
        {mode !== "convert" || Number.isFinite(e.d) ? <ApaBox text={t.report(e, mode, locale)} labels={L} toolId={TOOL} /> : null}
        <ResultTable
          number={1}
          title={t.table}
          labels={L}
          toolId={TOOL}
          head={[t.measure, t.value, t.magnitude]}
          rows={[
            {
              cells: [
                dLabel,
                `${show(e.d)}${e.dCi ? ` ${ciText(f2(e.dCi[0], locale), f2(e.dCi[1], locale), locale)}` : ""}`,
                Number.isFinite(e.d) ? magnitudeWord(magnitudeOfD(e.d), locale) : "",
              ],
            },
            ...(e.g !== undefined ? [{ cells: ["Hedges g", show(e.g), magnitudeWord(magnitudeOfD(e.g), locale)] }] : []),
            ...(e.glass !== undefined ? [{ cells: ["Glass Δ", show(e.glass), magnitudeWord(magnitudeOfD(e.glass), locale)] }] : []),
            { cells: [locale === "tr" ? "Korelasyon r" : "Correlation r", show(e.r, true), magnitudeWord(magnitudeOfR(e.r), locale)] },
            { cells: [e.partial ? "η²p" : "η²", show(e.eta2, true), magnitudeWord(magnitudeOfEta2(e.eta2), locale)] },
            ...(e.omega2 !== undefined ? [{ cells: ["ω²p", show(e.omega2, true), magnitudeWord(magnitudeOfEta2(e.omega2), locale)] }] : []),
            { cells: ["Cohen f", show(e.f), ""] },
            { cells: [locale === "tr" ? "Odds oranı" : "Odds ratio", show(e.or), ""] },
          ]}
          note={`${t.note}${e.partial ? ` ${t.partialNote}` : ""}${e.dCi ? ` ${S.CI} = ${locale === "tr" ? "%95" : "95%"}.` : ""}`}
        />
      </Results>
    );
  }

  const field = (key: string, label: string) => <NumberField key={key} label={label} value={f[key] ?? ""} onChange={set(key)} />;
  const example: Record<Mode, Record<string, string>> = {
    means: { m1: "78,4", s1: "9,1", n1: "30", m2: "71,3", s2: "10,5", n2: "30" },
    t: { t: "2,82", tn1: "30", tn2: "30" },
    f: { F: "5,94", df1: "2", df2: "87" },
    convert: { value: "0,5" },
  };
  return (
    <ToolShell
      labels={L}
      onExample={() =>
        setF((prev) => ({
          ...prev,
          ...Object.fromEntries(Object.entries(example[mode]).map(([k, v]) => [k, locale === "tr" ? v : v.replace(",", ".")])),
        }))
      }
      onClear={() => setF({})}
      toolbar={<Choice legend={t.mode} value={mode} onChange={setMode} options={(["means", "t", "f", "convert"] as const).map((m) => ({ value: m, label: t.modes[m] }))} />}
      input={
        mode === "means" ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {field("m1", t.m(1))}
            {field("s1", t.s(1))}
            {field("n1", t.n(1))}
            {field("m2", t.m(2))}
            {field("s2", t.s(2))}
            {field("n2", t.n(2))}
          </div>
        ) : mode === "t" ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {field("t", t.t)}
            {field("tn1", t.n(1))}
            {field("tn2", t.n(2))}
          </div>
        ) : mode === "f" ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {field("F", t.F)}
            {field("df1", t.df1)}
            {field("df2", t.df2)}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label={t.from} value={from} onChange={setFrom} options={(["d", "r", "eta2", "or"] as const).map((x) => ({ value: x, label: t.fromOptions[x] }))} />
            {field("value", t.value)}
          </div>
        )
      }
      output={output}
    />
  );
}

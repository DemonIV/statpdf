"use client";

import { useMemo, useState } from "react";
import { MeansPlot } from "@/components/charts/MeansPlot";
import { Choice, NumberField, OptionsRow, SelectField } from "@/components/tools/kit/fields";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, apaCi, apaCiUnit, it, symbols, type ApaText } from "@/lib/apa";
import { fmt, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { parseNumber } from "@/lib/parse";
import { exactInterval, waldInterval, wilsonInterval } from "@/lib/stats/categorical";
import {
  ciCorrelation,
  ciMean,
  ciMeanDifference,
  ciMeanKnownSigma,
  ciProportionDifference,
  type Interval,
} from "@/lib/stats/effect";
import { ciText, levelText, type ToolProps } from "./shared";

const TOOL = "confidence-interval";

type Kind = "mean" | "meanKnown" | "proportion" | "meanDiff" | "propDiff" | "correlation";
type Conf = "0.90" | "0.95" | "0.99";

const FIELDS: Record<Kind, string[]> = {
  mean: ["m", "s", "n"],
  meanKnown: ["m", "sigma", "n"],
  proportion: ["x", "n"],
  meanDiff: ["m1", "s1", "n1", "m2", "s2", "n2"],
  propDiff: ["x1", "n1", "x2", "n2"],
  correlation: ["r", "n"],
};

const EXAMPLE: Record<string, string> = {
  m: "78,4", s: "9,1", n: "30", sigma: "10", x: "31",
  m1: "78,4", s1: "9,1", n1: "30", m2: "71,3", s2: "10,5", n2: "30",
  x1: "31", x2: "19", r: "0,42",
};

const T = {
  tr: {
    kind: "Kestirim",
    kinds: {
      mean: "Ortalama (σ bilinmiyor, t)",
      meanKnown: "Ortalama (σ biliniyor, z)",
      proportion: "Oran",
      meanDiff: "İki ortalamanın farkı",
      propDiff: "İki oranın farkı",
      correlation: "Korelasyon",
    } as Record<Kind, string>,
    labels: {
      m: "Ortalama", s: "Standart sapma", n: "n", sigma: "Evren standart sapması (σ)", x: "Olay sayısı (x)",
      m1: "1. grup ortalaması", s1: "1. grup SS", n1: "1. grup n", m2: "2. grup ortalaması", s2: "2. grup SS", n2: "2. grup n",
      x1: "1. grup olay sayısı", x2: "2. grup olay sayısı", r: "Korelasyon (r)",
    } as Record<string, string>,
    confidence: "Güven düzeyi",
    estimate: "Kestirim",
    lower: "Alt sınır",
    upper: "Üst sınır",
    margin: "Hata payı (±)",
    se: "Standart hata",
    table: "Güven aralığı",
    method: "Yöntem",
    figure: "Kestirim ve güven aralığı",
    figureDesc: "Nokta kestirimi ve güven aralığı",
    invalid: "Değerleri kontrol edin: standart sapma ve n pozitif, olay sayısı n'den küçük ya da eşit, korelasyon −1 ile 1 arasında olmalı.",
    wilson: "Wilson (önerilen)",
    wald: "Wald",
    exact: "Clopper-Pearson (kesin)",
    sentence: (kind: Kind, est: string, ci: ApaText, locale: Locale): ApaText => {
      const S = symbols(locale);
      return {
        mean: apa`Ortalama ${it(S.M)} = ${est} olarak bulunmuştur, ${ci}.`,
        meanKnown: apa`Ortalama ${it(S.M)} = ${est} olarak bulunmuştur, ${ci}.`,
        proportion: apa`Oran ${it("p̂")} = ${est} olarak bulunmuştur, ${ci} (Wilson).`,
        meanDiff: apa`İki ortalama arasındaki fark ${est} olarak bulunmuştur, ${ci}.`,
        propDiff: apa`İki oran arasındaki fark ${est} olarak bulunmuştur, ${ci}.`,
        correlation: apa`Korelasyon katsayısı ${it("r")} = ${est} olarak bulunmuştur, ${ci}.`,
      }[kind];
    },
  },
  en: {
    kind: "Estimate",
    kinds: {
      mean: "Mean (σ unknown, t)",
      meanKnown: "Mean (σ known, z)",
      proportion: "Proportion",
      meanDiff: "Difference of two means",
      propDiff: "Difference of two proportions",
      correlation: "Correlation",
    } as Record<Kind, string>,
    labels: {
      m: "Mean", s: "Standard deviation", n: "n", sigma: "Population standard deviation (σ)", x: "Events (x)",
      m1: "Group 1 mean", s1: "Group 1 SD", n1: "Group 1 n", m2: "Group 2 mean", s2: "Group 2 SD", n2: "Group 2 n",
      x1: "Group 1 events", x2: "Group 2 events", r: "Correlation (r)",
    } as Record<string, string>,
    confidence: "Confidence level",
    estimate: "Estimate",
    lower: "Lower limit",
    upper: "Upper limit",
    margin: "Margin of error (±)",
    se: "Standard error",
    table: "Confidence interval",
    method: "Method",
    figure: "Estimate and confidence interval",
    figureDesc: "Point estimate with its confidence interval",
    invalid: "Check the values: standard deviation and n must be positive, events cannot exceed n, and a correlation lies between −1 and 1.",
    wilson: "Wilson (recommended)",
    wald: "Wald",
    exact: "Clopper-Pearson (exact)",
    sentence: (kind: Kind, est: string, ci: ApaText, locale: Locale): ApaText => {
      const S = symbols(locale);
      return {
        mean: apa`The mean was ${it(S.M)} = ${est}, ${ci}.`,
        meanKnown: apa`The mean was ${it(S.M)} = ${est}, ${ci}.`,
        proportion: apa`The proportion was ${it("p̂")} = ${est}, ${ci} (Wilson).`,
        meanDiff: apa`The difference between the two means was ${est}, ${ci}.`,
        propDiff: apa`The difference between the two proportions was ${est}, ${ci}.`,
        correlation: apa`The correlation was ${it("r")} = ${est}, ${ci}.`,
      }[kind];
    },
  },
};

export default function ConfidenceInterval({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [kind, setKind] = useState<Kind>("mean");
  const [conf, setConf] = useState<Conf>("0.95");
  const [values, setValues] = useState<Record<string, string>>({});
  const level = Number(conf);

  const result = useMemo((): { kind: "empty" } | { kind: "error" } | { kind: "ok"; i: Interval; unit: boolean; zero?: boolean; proportions?: [number, number][] } => {
    const num = (key: string) => parseNumber(values[key] ?? "");
    const v = {
      m: num("m"), s: num("s"), n: num("n"), sigma: num("sigma"), x: num("x"),
      m1: num("m1"), s1: num("s1"), n1: num("n1"), m2: num("m2"), s2: num("s2"), n2: num("n2"),
      x1: num("x1"), x2: num("x2"), r: num("r"),
    };
    const need = FIELDS[kind].map((k) => v[k as keyof typeof v]);
    if (!need.every(Number.isFinite)) return { kind: "empty" };
    const pos = (...x: number[]) => x.every((y) => y > 0);
    const count = (x: number, n: number) => Number.isInteger(x) && Number.isInteger(n) && x >= 0 && n >= 1 && x <= n;
    switch (kind) {
      case "mean":
        return pos(v.s, v.n - 1) ? { kind: "ok", i: ciMean(v.m, v.s, v.n, level), unit: false } : { kind: "error" };
      case "meanKnown":
        return pos(v.sigma, v.n) ? { kind: "ok", i: ciMeanKnownSigma(v.m, v.sigma, v.n, level), unit: false } : { kind: "error" };
      case "proportion": {
        if (!count(v.x, v.n)) return { kind: "error" };
        const w = wilsonInterval(v.x, v.n, level);
        const p = v.x / v.n;
        return {
          kind: "ok",
          i: { estimate: p, se: Math.sqrt((p * (1 - p)) / v.n), lower: w[0], upper: w[1], margin: (w[1] - w[0]) / 2 },
          unit: true,
          proportions: [w, waldInterval(v.x, v.n, level), exactInterval(v.x, v.n, level)],
        };
      }
      case "meanDiff":
        return pos(v.s1, v.s2, v.n1 - 1, v.n2 - 1)
          ? { kind: "ok", i: ciMeanDifference(v.m1, v.s1, v.n1, v.m2, v.s2, v.n2, level), unit: false, zero: true }
          : { kind: "error" };
      case "propDiff":
        return count(v.x1, v.n1) && count(v.x2, v.n2)
          ? { kind: "ok", i: ciProportionDifference(v.x1, v.n1, v.x2, v.n2, level), unit: true, zero: true }
          : { kind: "error" };
      case "correlation":
        return Math.abs(v.r) < 1 && v.n > 3 ? { kind: "ok", i: ciCorrelation(v.r, v.n, level), unit: true, zero: true } : { kind: "error" };
    }
  }, [kind, level, values]);

  useTrackResult(TOOL, result.kind === "ok" ? JSON.stringify([kind, conf, values]) : null);

  let output = null;
  if (result.kind === "error") output = <Notice tone="error">{t.invalid}</Notice>;
  if (result.kind === "ok") {
    const { i, unit, zero, proportions } = result;
    const f = (x: number) => (unit ? fmtUnit(x, locale, 3) : fmt(x, locale, 2));
    const lv = levelText(level, locale);
    const ci = unit ? apaCiUnit(i.lower, i.upper, level, locale) : apaCi(i.lower, i.upper, level, locale);
    output = (
      <Results>
        <KeyFigures
          items={[
            { label: t.estimate, value: f(i.estimate) },
            { label: t.lower, value: f(i.lower) },
            { label: t.upper, value: f(i.upper) },
            { label: t.margin, value: f(i.margin) },
          ]}
        />
        <ApaBox text={t.sentence(kind, unit ? fmtUnit(i.estimate, locale, 2) : fmt(i.estimate, locale, 2), ci, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={`${t.table} (${lv})`}
          labels={L}
          toolId={TOOL}
          head={[proportions ? t.method : "", t.estimate, <i key="se">{S.SE}</i>, `${lv} ${S.CI}`, t.margin]}
          rows={
            proportions
              ? [t.wilson, t.wald, t.exact].map((name, k) => ({
                  highlight: k === 0,
                  cells: [name, f(i.estimate), f(i.se), ciText(f(proportions[k][0]), f(proportions[k][1]), locale), f((proportions[k][1] - proportions[k][0]) / 2)],
                }))
              : [{ cells: [t.kinds[kind], f(i.estimate), f(i.se), ciText(f(i.lower), f(i.upper), locale), f(i.margin)] }]
          }
        />
        <MeansPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="confidence-interval"
          locale={locale}
          ciLabel={`${lv} ${S.CI}`}
          meanLabel={t.estimate}
          digits={unit ? 3 : 2}
          items={[{ name: t.kinds[kind], mean: i.estimate, lower: i.lower, upper: i.upper }]}
          reference={zero ? { value: 0, label: "0" } : undefined}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() =>
        setValues(Object.fromEntries(Object.entries(EXAMPLE).map(([k, x]) => [k, locale === "tr" ? x : x.replace(",", ".")])))
      }
      onClear={() => setValues({})}
      toolbar={<SelectField label={t.kind} value={kind} onChange={setKind} options={(Object.keys(FIELDS) as Kind[]).map((k) => ({ value: k, label: t.kinds[k] }))} />}
      input={
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {FIELDS[kind].map((key) => (
              <NumberField key={key} label={t.labels[key]} value={values[key] ?? ""} onChange={(x) => setValues((prev) => ({ ...prev, [key]: x }))} />
            ))}
          </div>
          <OptionsRow>
            <Choice legend={t.confidence} value={conf} onChange={setConf} options={(["0.90", "0.95", "0.99"] as const).map((c) => ({ value: c, label: levelText(Number(c), locale) }))} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

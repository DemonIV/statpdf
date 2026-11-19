"use client";

import { useMemo, useState } from "react";
import { LineChart } from "@/components/charts/LineChart";
import { AlphaChoice, Choice, NumberField, OptionsRow, SelectField, type AlphaText } from "@/components/tools/kit/fields";
import { useNumber, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, it, magnitudeWord, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtUnit } from "@/lib/format";
import type { Magnitude } from "@/lib/stats/effect";
import {
  powerAnova,
  powerChiSquare,
  powerCorrelation,
  powerIndependentT,
  powerPairedT,
  powerRegression,
  requiredN,
  type Tails,
} from "@/lib/stats/power";
import { alphaOf, cap, type ToolProps } from "./shared";

const TOOL = "power-analysis";

type Test = "independent" | "paired" | "anova" | "correlation" | "chisquare" | "regression";
type Mode = "apriori" | "posthoc";
type PowerText = "0.80" | "0.90" | "0.95";

const EFFECT: Record<Test, { symbol: ApaText; plain: string; presets: [number, number, number]; bounded?: boolean }> = {
  independent: { symbol: [it("d")], plain: "d", presets: [0.2, 0.5, 0.8] },
  paired: { symbol: [it("dz")], plain: "dz", presets: [0.2, 0.5, 0.8] },
  anova: { symbol: [it("f")], plain: "f", presets: [0.1, 0.25, 0.4] },
  correlation: { symbol: [it("r")], plain: "r", presets: [0.1, 0.3, 0.5], bounded: true },
  chisquare: { symbol: [it("w")], plain: "w", presets: [0.1, 0.3, 0.5] },
  regression: { symbol: [it("f"), "²"], plain: "f²", presets: [0.02, 0.15, 0.35] },
};

const TESTS: Test[] = ["independent", "paired", "anova", "correlation", "chisquare", "regression"];

function magnitude(test: Test, es: number): Magnitude {
  const [s, m, l] = EFFECT[test].presets;
  if (es >= l) return "large";
  if (es >= m) return "medium";
  if (es >= s) return "small";
  return "negligible";
}

const T = {
  tr: {
    test: "Test",
    tests: {
      independent: "Bağımsız örneklemler t-testi",
      paired: "Eşleştirilmiş örneklemler t-testi",
      anova: "Tek yönlü ANOVA",
      correlation: "Korelasyon (Pearson r)",
      chisquare: "Ki-kare testi",
      regression: "Çoklu regresyon (R²)",
    } as Record<Test, string>,
    mode: "Hesap türü",
    modes: { apriori: "Gerekli örneklem (a priori)", posthoc: "Elde edilen güç (post hoc)" },
    effect: "Etki büyüklüğü",
    preset: "Hazır değerler",
    presets: ["Küçük", "Orta", "Büyük"],
    power: "Hedef güç (1 − β)",
    tails: "Yön",
    tailOptions: { "2": "Çift yönlü", "1": "Tek yönlü" },
    groups: "Grup sayısı (k)",
    df: "Serbestlik derecesi",
    predictors: "Yordayıcı sayısı",
    nPerGroup: "Grup başına n",
    nTotal: "Toplam N",
    required: "Gerekli örneklem",
    perGroup: "grup başına",
    total: "Toplam N",
    achieved: "Elde edilen güç",
    powerResult: "İstatistiksel güç",
    beta: "II. tip hata (β)",
    params: "Güç analizi",
    parameter: "Parametre",
    value: "Değer",
    curve: "Örneklem büyüklüğüne göre güç",
    curveDesc: "Testin gücünün örneklem büyüklüğüyle değişimi",
    xPerGroup: "Grup başına n",
    xTotal: "Toplam N",
    target: "Hedef güç",
    invalidEffect: "Pozitif bir etki büyüklüğü girin (korelasyon için 0 ile 1 arasında).",
    invalidN: "Örneklem büyüklüğünü tam sayı olarak girin.",
    tooLarge: "Bu etki büyüklüğü için gereken örneklem çok büyük (10 milyonun üzerinde).",
    loc: (test: Test, k: number, df: number, p: number) =>
      ({
        independent: "bağımsız örneklemler t-testinde",
        paired: "eşleştirilmiş örneklemler t-testinde",
        anova: `tek yönlü varyans analizinde (k = ${k})`,
        correlation: "korelasyon analizinde",
        chisquare: `ki-kare testinde (sd = ${df})`,
        regression: `çoklu regresyon analizinde (${p} yordayıcı)`,
      })[test],
    apriori: (mag: string, sym: ApaText, es: string, a: string, pw: string, loc: string, perGroup: boolean, n: number): ApaText =>
      apa`Örneklem büyüklüğü a priori güç analiziyle belirlenmiştir. ${cap(mag)} düzeyde etki büyüklüğü (${sym} = ${es}), α = ${a} ve ${pw} güç için ${loc} ${perGroup ? "grup başına" : "toplam"} en az ${n} katılımcı gerektiği hesaplanmıştır.`,
    posthoc: (n: number, perGroup: boolean, sym: ApaText, es: string, a: string, loc: string, pw: string): ApaText =>
      apa`Gözlem sayısı ${perGroup ? "grup başına " : ""}${n}, etki büyüklüğü ${sym} = ${es} ve α = ${a} için ${loc} istatistiksel güç ${pw} olarak hesaplanmıştır.`,
    low: "Güç ,80'in altında: gerçek bir etki olsa bile bu örneklemle saptanamama olasılığı yüksek.",
  },
  en: {
    test: "Test",
    tests: {
      independent: "Independent samples t-test",
      paired: "Paired samples t-test",
      anova: "One-way ANOVA",
      correlation: "Correlation (Pearson r)",
      chisquare: "Chi-square test",
      regression: "Multiple regression (R²)",
    } as Record<Test, string>,
    mode: "Calculate",
    modes: { apriori: "Required sample (a priori)", posthoc: "Achieved power (post hoc)" },
    effect: "Effect size",
    preset: "Presets",
    presets: ["Small", "Medium", "Large"],
    power: "Target power (1 − β)",
    tails: "Tails",
    tailOptions: { "2": "Two-tailed", "1": "One-tailed" },
    groups: "Number of groups (k)",
    df: "Degrees of freedom",
    predictors: "Number of predictors",
    nPerGroup: "n per group",
    nTotal: "Total N",
    required: "Required sample",
    perGroup: "per group",
    total: "Total N",
    achieved: "Achieved power",
    powerResult: "Statistical power",
    beta: "Type II error (β)",
    params: "Power analysis",
    parameter: "Parameter",
    value: "Value",
    curve: "Power by sample size",
    curveDesc: "How the power of the test changes with sample size",
    xPerGroup: "n per group",
    xTotal: "Total N",
    target: "Target power",
    invalidEffect: "Enter a positive effect size (between 0 and 1 for a correlation).",
    invalidN: "Enter the sample size as a whole number.",
    tooLarge: "The sample needed for this effect size is too large (over 10 million).",
    loc: (test: Test, k: number, df: number, p: number) =>
      ({
        independent: "an independent samples t-test",
        paired: "a paired samples t-test",
        anova: `a one-way ANOVA with k = ${k} groups`,
        correlation: "a correlation analysis",
        chisquare: `a chi-square test with df = ${df}`,
        regression: `a multiple regression with ${p} predictors`,
      })[test],
    apriori: (mag: string, sym: ApaText, es: string, a: string, pw: string, loc: string, perGroup: boolean, n: number): ApaText =>
      apa`Sample size was determined by an a priori power analysis. For a ${mag} effect size (${sym} = ${es}), α = ${a} and power of ${pw}, ${loc} requires at least ${n} participants ${perGroup ? "per group" : "in total"}.`,
    posthoc: (n: number, perGroup: boolean, sym: ApaText, es: string, a: string, loc: string, pw: string): ApaText =>
      apa`With ${n} participants${perGroup ? " per group" : ""}, an effect size of ${sym} = ${es} and α = ${a}, ${loc} has a statistical power of ${pw}.`,
    low: "Power is below .80: even if a real effect exists, this sample is likely to miss it.",
  },
};

export default function PowerAnalysis({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [test, setTest] = useState<Test>("independent");
  const [mode, setMode] = useState<Mode>("apriori");
  const [esText, setEsText] = useState(locale === "tr" ? "0,5" : "0.5");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const [powerText, setPowerText] = useState<PowerText>("0.80");
  const [tailsText, setTailsText] = useState<"2" | "1">("2");
  const [kText, setKText] = useState("3");
  const [dfText, setDfText] = useState("1");
  const [predText, setPredText] = useState("3");
  const [nText, setNText] = useState("30");
  const es = useNumber(esText);
  const k = useNumber(kText);
  const df = useNumber(dfText);
  const predictors = useNumber(predText);
  const nInput = useNumber(nText);
  const alpha = alphaOf(alphaText);
  const target = Number(powerText);
  const tails = Number(tailsText) as Tails;
  const groups = Number.isInteger(k) && k >= 2 ? k : 3;
  const dfs = Number.isInteger(df) && df >= 1 ? df : 1;
  const preds = Number.isInteger(predictors) && predictors >= 1 ? predictors : 1;
  const perGroup = test === "independent";

  const analysis = useMemo(() => {
    const validEffect = test === "correlation" ? es > 0 && es < 1 : es > 0;
    if (!Number.isFinite(es)) return { kind: "empty" as const };
    if (!validEffect) return { kind: "error" as const, message: t.invalidEffect };
    const powerAt = (n: number): number => {
      switch (test) {
        case "independent":
          return powerIndependentT(es, n, n, alpha, tails);
        case "paired":
          return powerPairedT(es, n, alpha, tails);
        case "anova":
          return powerAnova(es, groups, n, alpha);
        case "correlation":
          return powerCorrelation(es, n, alpha, tails);
        case "chisquare":
          return powerChiSquare(es, dfs, n, alpha);
        case "regression":
          return powerRegression(es, preds, n, alpha);
      }
    };
    const minN = { independent: 2, paired: 2, anova: 2 * groups, correlation: 4, chisquare: Math.max(2, dfs + 1), regression: preds + 2 }[test];
    let n: number;
    if (mode === "apriori") {
      const needed = requiredN(powerAt, target, minN);
      if (needed === null) return { kind: "error" as const, message: t.tooLarge };
      n = test === "anova" ? Math.ceil(needed / groups) * groups : needed;
    } else {
      if (!Number.isInteger(nInput) || nInput < 2) return { kind: "error" as const, message: t.invalidN };
      n = Math.max(nInput, minN);
    }
    const power = powerAt(n);
    const upper = Math.max(mode === "apriori" ? n * 2 : n * 2.5, minN + 20);
    const step = Math.max(1, Math.round((upper - minN) / 50));
    const xs: number[] = [];
    for (let x = minN; x <= upper; x += step) xs.push(x);
    if (!xs.includes(n)) xs.push(n);
    xs.sort((a, b) => a - b);
    const curve = xs.map((x) => ({ x, y: powerAt(x) }));
    return { kind: "ok" as const, n, power, curve };
  }, [test, mode, es, alpha, tails, target, groups, dfs, preds, nInput, t]);

  const untouched = test === "independent" && mode === "apriori" && /^0[.,]5$/.test(esText) && alphaText === "0.05" && powerText === "0.80" && tailsText === "2";
  useTrackResult(
    TOOL,
    !untouched && analysis.kind === "ok" ? JSON.stringify([test, mode, esText, alphaText, powerText, tailsText, kText, dfText, predText, nText]) : null,
  );

  const effect = EFFECT[test];
  const esFmt = (v: number) => (effect.bounded ? fmtUnit(v, locale, 2) : fmt(v, locale, 2));
  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { n, power, curve } = analysis;
    const loc = t.loc(test, groups, dfs, preds);
    const a = fmtUnit(alpha, locale, 2);
    const total = perGroup ? n * 2 : n;
    const sentence =
      mode === "apriori"
        ? t.apriori(magnitudeWord(magnitude(test, es), locale), effect.symbol, esFmt(es), a, fmtUnit(target, locale, 2), loc, perGroup || test === "anova", perGroup ? n : test === "anova" ? n / groups : n)
        : t.posthoc(n, perGroup, effect.symbol, esFmt(es), a, loc, fmtUnit(power, locale, 2));
    output = (
      <Results>
        <KeyFigures
          items={
            mode === "apriori"
              ? [
                  { label: `${t.required}${perGroup || test === "anova" ? ` (${t.perGroup})` : ""}`, value: fmtInt(perGroup ? n : test === "anova" ? n / groups : n, locale), mark: true },
                  { label: t.total, value: fmtInt(total, locale) },
                  { label: t.achieved, value: fmtUnit(power, locale, 3) },
                ]
              : [
                  { label: t.powerResult, value: fmtUnit(power, locale, 3), mark: power >= 0.8 },
                  { label: t.beta, value: fmtUnit(1 - power, locale, 3) },
                  { label: t.total, value: fmtInt(total, locale) },
                ]
          }
        />
        <ApaBox text={sentence} labels={L} toolId={TOOL} />
        {mode === "posthoc" && power < 0.8 ? (
          <Notice tone="warn">
            <p>{t.low}</p>
          </Notice>
        ) : null}
        <ResultTable
          number={1}
          title={t.params}
          labels={L}
          toolId={TOOL}
          head={[t.parameter, t.value]}
          rows={[
            { cells: [t.test, t.tests[test]] },
            { cells: [`${t.effect} (${effect.plain})`, `${esFmt(es)} (${magnitudeWord(magnitude(test, es), locale)})`] },
            { cells: ["α", a] },
            ...(test === "independent" || test === "paired" || test === "correlation" ? [{ cells: [t.tails, t.tailOptions[tailsText]] }] : []),
            ...(test === "anova" ? [{ cells: [t.groups, String(groups)] }] : []),
            ...(test === "chisquare" ? [{ cells: [t.df, String(dfs)] }] : []),
            ...(test === "regression" ? [{ cells: [t.predictors, String(preds)] }] : []),
            ...(mode === "apriori" ? [{ cells: [t.power, fmtUnit(target, locale, 2)] }] : []),
            { rule: true, highlight: true, cells: [perGroup ? t.nPerGroup : t.nTotal, fmtInt(perGroup ? n : n, locale)] },
            { cells: [mode === "apriori" ? t.achieved : t.powerResult, fmtUnit(power, locale, 3)] },
          ]}
        />
        <LineChart
          number={1}
          title={t.curve}
          description={t.curveDesc}
          labels={L}
          toolId={TOOL}
          fileName="power-curve"
          locale={locale}
          series={[{ name: t.powerResult, points: curve }]}
          xTitle={perGroup ? t.xPerGroup : t.xTotal}
          yTitle={t.powerResult}
          yDomain={[0, 1]}
          yFormat={(v) => fmtUnit(v, locale, 1)}
          xFormat={(v) => fmtInt(v, locale)}
          refY={{ value: mode === "apriori" ? target : 0.8, label: `${t.target} ${fmtUnit(mode === "apriori" ? target : 0.8, locale, 2)}` }}
          refX={{ value: n, label: `${perGroup ? "n" : "N"} = ${fmtInt(n, locale)}` }}
        />
      </Results>
    );
  }

  const presets = effect.presets;
  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setTest("independent");
        setMode("apriori");
        setEsText(locale === "tr" ? "0,5" : "0.5");
        setPowerText("0.80");
        setAlphaText("0.05");
        setTailsText("2");
      }}
      onClear={() => {
        setEsText("");
        setNText("");
      }}
      toolbar={<Choice legend={t.mode} value={mode} onChange={setMode} options={(["apriori", "posthoc"] as const).map((m) => ({ value: m, label: t.modes[m] }))} />}
      input={
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SelectField
              label={t.test}
              value={test}
              onChange={(next) => {
                setTest(next);
                setEsText(fmt(EFFECT[next].presets[1], locale, 2).replace(/0+$/, "").replace(/[.,]$/, ""));
              }}
              options={TESTS.map((x) => ({ value: x, label: t.tests[x] }))}
            />
            <div>
              <NumberField label={`${t.effect} (${effect.plain})`} value={esText} onChange={setEsText} />
              <div className="mt-2 flex flex-wrap gap-1" aria-label={t.preset}>
                {presets.map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    className="btn btn-quiet btn-sm"
                    onClick={() => setEsText(fmt(v, locale, 2).replace(/0+$/, "").replace(/[.,]$/, ""))}
                  >
                    {t.presets[i]} ({esFmt(v)})
                  </button>
                ))}
              </div>
            </div>
            {mode === "posthoc" ? (
              <NumberField label={perGroup ? t.nPerGroup : t.nTotal} value={nText} onChange={setNText} />
            ) : null}
            {test === "anova" ? <NumberField label={t.groups} value={kText} onChange={setKText} /> : null}
            {test === "chisquare" ? <NumberField label={t.df} value={dfText} onChange={setDfText} /> : null}
            {test === "regression" ? <NumberField label={t.predictors} value={predText} onChange={setPredText} /> : null}
          </div>
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
            {mode === "apriori" ? (
              <Choice
                legend={t.power}
                value={powerText}
                onChange={setPowerText}
                options={(["0.80", "0.90", "0.95"] as const).map((p) => ({ value: p, label: fmtUnit(Number(p), locale, 2) }))}
              />
            ) : null}
            {test === "independent" || test === "paired" || test === "correlation" ? (
              <Choice
                legend={t.tails}
                value={tailsText}
                onChange={setTailsText}
                options={(["2", "1"] as const).map((v) => ({ value: v, label: t.tailOptions[v] }))}
              />
            ) : null}
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

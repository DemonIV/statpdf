"use client";

import { useMemo, useState } from "react";
import { Histogram } from "@/components/charts/Histogram";
import { QQPlot } from "@/components/charts/QQPlot";
import { AlphaChoice, DataField, OptionsRow, TextField, type AlphaText } from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtP } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { describe } from "@/lib/stats/descriptive";
import {
  andersonDarling,
  dagostinoPearson,
  jarqueBera,
  lilliefors,
  shapiroWilk,
  type NormalityTest,
} from "@/lib/stats/normality";
import { alphaOf, f2, type ToolProps } from "./shared";

const TOOL = "normality-test";

const T = {
  tr: {
    data: "Veriler",
    name: "Değişken adı",
    defaultName: "Puan",
    exampleName: "Tepki süresi",
    example: "412 455 398 520 467 430 489 401 615 444 476 433 508 459 421 690 447 462 438 571 425 482 453 498 417 545 436 463 409 585",
    tests: "Normallik testleri",
    test: "Test",
    statistic: "İstatistik",
    decision: "Karar",
    keep: "H₀ reddedilmedi",
    reject: "H₀ reddedildi",
    shapeTable: "Çarpıklık ve basıklık",
    value: "Değer",
    se: "Standart hata",
    skew: "Çarpıklık",
    kurt: "Basıklık",
    sw: "Shapiro-Wilk",
    ks: "Kolmogorov-Smirnov (Lilliefors)",
    ad: "Anderson-Darling",
    jb: "Jarque-Bera",
    dp: "D'Agostino-Pearson",
    needs20: "n ≥ 20 gerekir",
    needsSw: "3 ≤ n ≤ 5000 gerekir",
    testsNote: (a: string) => `H₀: Veriler normal dağılımdan gelmektedir. α = ${a}. Küçük örneklemlerde Shapiro-Wilk en güçlü testtir.`,
    shapeNote: "z = değer / standart hata. |z| > 1,96 değerleri α = ,05 düzeyinde normal dağılımdan anlamlı sapmaya işaret eder.",
    qq: "Normal Q-Q grafiği",
    qqDesc: "Gözlenen değerler ile normal dağılımın beklenen kantilleri",
    theoretical: "Beklenen normal kantil (z)",
    observed: "Gözlenen değer",
    histogram: "Frekans dağılımı ve normal eğri",
    histogramDesc: "Histogram ve aynı ortalama ve standart sapmaya sahip normal eğri",
    frequency: "Frekans",
    normalCurve: "Normal eğri",
    verdict: (sig: boolean) => (sig ? "Veriler normal dağılımdan anlamlı düzeyde sapıyor." : "Normal dağılım varsayımı reddedilmedi."),
    large: "Örneklem büyük (n > 300): çok küçük sapmalar bile anlamlı çıkabilir. Kararı Q-Q grafiği ile çarpıklık ve basıklık değerlerine göre verin.",
    small: "Örneklem küçük (n < 20): testlerin gücü düşüktür; anlamsız sonuç, dağılımın normal olduğunu kanıtlamaz.",
    report: (name: string, test: string, symbol: string, r: NormalityTest, sig: boolean, locale: Locale): ApaText =>
      apa`${test} testi sonucuna göre ${name} değişkeninin dağılımı normal dağılımdan anlamlı düzeyde ${sig ? "farklılaşmaktadır" : "farklılaşmamaktadır"}, ${it(symbol)} = ${f2(r.statistic, locale)}, ${apaP(r.p, locale)}.`,
  },
  en: {
    data: "Data",
    name: "Variable name",
    defaultName: "Score",
    exampleName: "Reaction time",
    example: "412 455 398 520 467 430 489 401 615 444 476 433 508 459 421 690 447 462 438 571 425 482 453 498 417 545 436 463 409 585",
    tests: "Tests of normality",
    test: "Test",
    statistic: "Statistic",
    decision: "Decision",
    keep: "H₀ not rejected",
    reject: "H₀ rejected",
    shapeTable: "Skewness and kurtosis",
    value: "Value",
    se: "Standard error",
    skew: "Skewness",
    kurt: "Kurtosis",
    sw: "Shapiro-Wilk",
    ks: "Kolmogorov-Smirnov (Lilliefors)",
    ad: "Anderson-Darling",
    jb: "Jarque-Bera",
    dp: "D'Agostino-Pearson",
    needs20: "needs n ≥ 20",
    needsSw: "needs 3 ≤ n ≤ 5000",
    testsNote: (a: string) => `H₀: the data come from a normal distribution. α = ${a}. In small samples Shapiro-Wilk is the most powerful test.`,
    shapeNote: "z = value / standard error. |z| > 1.96 indicates a significant departure from normality at α = .05.",
    qq: "Normal Q-Q plot",
    qqDesc: "Observed values against the expected normal quantiles",
    theoretical: "Expected normal quantile (z)",
    observed: "Observed value",
    histogram: "Frequency distribution and normal curve",
    histogramDesc: "Histogram with the normal curve of the same mean and standard deviation",
    frequency: "Frequency",
    normalCurve: "Normal curve",
    verdict: (sig: boolean) => (sig ? "The data deviate significantly from a normal distribution." : "The assumption of normality was not rejected."),
    large: "The sample is large (n > 300): even trivial departures become significant. Judge by the Q-Q plot, skewness and kurtosis.",
    small: "The sample is small (n < 20): the tests have little power; a non-significant result does not prove normality.",
    report: (name: string, test: string, symbol: string, r: NormalityTest, sig: boolean, locale: Locale): ApaText =>
      apa`A ${test} test indicated that the distribution of ${name} ${sig ? "deviated" : "did not deviate"} significantly from normality, ${it(symbol)} = ${f2(r.statistic, locale)}, ${apaP(r.p, locale)}.`,
  },
};

function safe(fn: () => NormalityTest): NormalityTest | null {
  try {
    const r = fn();
    return Number.isFinite(r.statistic) && Number.isFinite(r.p) ? r : null;
  } catch {
    return null;
  }
}

export default function Normality({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [text, setText] = useState("");
  const [name, setName] = useState(t.defaultName);
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const parsed = useNumbers(text);
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    const x = parsed.values;
    const n = x.length;
    if (n === 0) return { kind: "empty" as const };
    if (n < 3) return { kind: "error" as const, message: L.needValues(3) };
    const d = describe(x);
    if (!(d.sd > 0)) return { kind: "error" as const, message: L.noVariance };
    return {
      kind: "ok" as const,
      n,
      d,
      sw: n <= 5000 ? safe(() => shapiroWilk(x)) : null,
      ks: safe(() => lilliefors(x)),
      ad: safe(() => andersonDarling(x)),
      jb: safe(() => jarqueBera(x)),
      dp: n >= 20 ? safe(() => dagostinoPearson(x)) : null,
    };
  }, [parsed, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? `${text}|${alphaText}` : null);

  const varName = name.trim() || t.defaultName;
  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { n, d, sw, ks, ad, jb, dp } = analysis;
    const primary = sw ? { r: sw, name: t.sw, symbol: "W" } : ks ? { r: ks, name: t.ks, symbol: "D" } : null;
    const sig = primary ? primary.r.p < alpha : false;
    const decision = (r: NormalityTest | null) => (r ? (r.p < alpha ? t.reject : t.keep) : "");
    const row = (label: string, r: NormalityTest | null, missing: string) => ({
      highlight: primary?.r === r && r !== null,
      cells: [label, r ? fmt(r.statistic, locale, 3) : missing, r ? fmtP(r.p, locale) : "", decision(r)],
    });
    const zSkew = d.skewness / d.seSkewness;
    const zKurt = d.kurtosis / d.seKurtosis;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              ...(primary
                ? [
                    { label: <>{primary.name} <i>{primary.symbol}</i></>, value: fmt(primary.r.statistic, locale, 3) },
                    { label: <i>p</i>, value: fmtP(primary.r.p, locale), mark: sig },
                  ]
                : []),
              { label: <i>n</i>, value: fmtInt(n, locale) },
              { label: t.skew, value: f2(d.skewness, locale), hint: `${t.kurt}: ${f2(d.kurtosis, locale)}` },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        {primary ? <ApaBox text={t.report(varName, primary.name, primary.symbol, primary.r, sig, locale)} labels={L} toolId={TOOL} /> : null}
        <ResultTable
          number={1}
          title={t.tests}
          labels={L}
          toolId={TOOL}
          head={[t.test, t.statistic, <i key="p">p</i>, t.decision]}
          rows={[
            row(`${t.sw} (W)`, sw, t.needsSw),
            row(`${t.ks} (D)`, ks, "—"),
            row(`${t.ad} (A²)`, ad, "—"),
            row(`${t.jb} (JB)`, jb, "—"),
            row(`${t.dp} (K²)`, dp, t.needs20),
          ]}
          note={t.testsNote(locale === "tr" ? alphaText.replace("0.", ",") : alphaText.replace("0.", "."))}
        />
        <ResultTable
          number={2}
          title={t.shapeTable}
          labels={L}
          toolId={TOOL}
          head={["", t.value, t.se, <i key="z">z</i>]}
          rows={[
            { cells: [t.skew, fmt(d.skewness, locale, 3), fmt(d.seSkewness, locale, 3), f2(zSkew, locale)] },
            { cells: [t.kurt, fmt(d.kurtosis, locale, 3), fmt(d.seKurtosis, locale, 3), f2(zKurt, locale)] },
          ]}
          note={t.shapeNote}
        />
        {n > 300 ? <Notice tone="info"><p>{t.large}</p></Notice> : null}
        {n < 20 ? <Notice tone="info"><p>{t.small}</p></Notice> : null}
        <QQPlot
          number={1}
          title={t.qq}
          description={t.qqDesc}
          labels={L}
          toolId={TOOL}
          fileName="qq-plot"
          locale={locale}
          values={parsed.values}
          xTitle={t.theoretical}
          yTitle={t.observed}
        />
        <Histogram
          number={2}
          title={t.histogram}
          description={t.histogramDesc}
          labels={L}
          toolId={TOOL}
          fileName="histogram"
          locale={locale}
          values={parsed.values}
          xTitle={varName}
          yTitle={t.frequency}
          normal={{ mean: d.mean, sd: d.sd }}
          curveLabel={t.normalCurve}
          barsLabel={t.frequency}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setText(t.example);
        setName(t.exampleName);
      }}
      onClear={() => {
        setText("");
        setName(t.defaultName);
      }}
      input={
        <>
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <DataField label={t.data} value={text} onChange={setText} parsed={parsed} labels={L} rows={8} />
            <TextField label={t.name} value={name} onChange={setName} />
          </div>
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

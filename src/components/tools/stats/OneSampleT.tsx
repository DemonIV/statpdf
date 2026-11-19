"use client";

import { useMemo, useState } from "react";
import { MeansPlot } from "@/components/charts/MeansPlot";
import {
  AlphaChoice,
  AlternativeChoice,
  Choice,
  DataField,
  NumberField,
  OptionsRow,
  TextField,
  type AlphaText,
} from "@/components/tools/kit/fields";
import { useNumber, useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCi, apaMeanSd, apaP, fmtDf, it, magnitudeWord, symbols, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtP } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { parseNumber } from "@/lib/parse";
import { ciMean, magnitudeOfD } from "@/lib/stats/effect";
import { oneSampleT, summarize, type Alternative, type OneSampleT as Result, type Summary } from "@/lib/stats/ttests";
import {
  alphaOf,
  cap,
  ciText,
  f2,
  levelText,
  NormalityHint,
  readSummary,
  SummaryFields,
  type SummaryDraft,
  type ToolProps,
} from "./shared";

const TOOL = "one-sample-t-test";

const T = {
  tr: {
    data: "Veriler",
    name: "Değişken adı",
    defaultName: "Puan",
    exampleName: "Memnuniyet puanı",
    example: "3,8 4,2 3,5 4,6 3,9 4,1 3,3 4,4 3,7 4,0 4,3 3,6 4,5 3,9 4,2 3,4 4,0 4,7 3,8 4,1",
    exampleSummary: { mean: "3,99", sd: "0,38", n: "20" },
    exampleMu: "3,5",
    stats: "Tek örneklem istatistikleri",
    test: (mu: string) => `Tek örneklem t-testi (test değeri = ${mu})`,
    diff: "Fark",
    diffNote: "Fark = ortalama − test değeri.",
    figure: "Ortalama, güven aralığı ve test değeri",
    figureDesc: "Örneklem ortalaması, güven aralığı ve karşılaştırılan test değeri",
    meanLabel: "Ortalama",
    alternatives: ["μ ≠ μ₀", "μ < μ₀", "μ > μ₀"] as [string, string, string],
    muMissing: "Karşılaştırılacak test değerini (μ₀) girin.",
    oneTailed: " (tek yönlü)",
    verdict: (sig: boolean) => (sig ? "Ortalama test değerinden farklıdır." : "Ortalama ile test değeri arasındaki fark tesadüfle açıklanabilir."),
    report: (r: Result, name: string, mu: number, alt: Alternative, sig: boolean, level: number, locale: Locale): ApaText => {
      const higher = alt === "two-sided" ? r.meanDiff > 0 : alt === "greater";
      const stat = apa`${it("t")}(${fmtDf(r.df, locale)}) = ${f2(r.t, locale)}, ${apaP(r.p, locale)}${alt === "two-sided" ? "" : " (tek yönlü)"}, ${apaCi(r.ci[0], r.ci[1], level, locale)}, ${it("d")} = ${f2(r.d, locale)}`;
      const ms = apaMeanSd(r.mean, r.sd, locale);
      const m0 = fmt(mu, locale, 2);
      if (sig) return apa`${name} ortalaması ${ms} test değerinden (μ₀ = ${m0}) anlamlı düzeyde ${higher ? "yüksektir" : "düşüktür"}, ${stat}.`;
      if (alt === "two-sided") return apa`${name} ortalaması ${ms} ile test değeri (μ₀ = ${m0}) arasında anlamlı bir fark bulunmamıştır, ${stat}.`;
      return apa`${name} ortalamasının ${ms} test değerinden (μ₀ = ${m0}) anlamlı düzeyde ${alt === "greater" ? "yüksek" : "düşük"} olduğu bulunmamıştır, ${stat}.`;
    },
  },
  en: {
    data: "Data",
    name: "Variable name",
    defaultName: "score",
    exampleName: "satisfaction score",
    example: "3.8 4.2 3.5 4.6 3.9 4.1 3.3 4.4 3.7 4.0 4.3 3.6 4.5 3.9 4.2 3.4 4.0 4.7 3.8 4.1",
    exampleSummary: { mean: "3.99", sd: "0.38", n: "20" },
    exampleMu: "3.5",
    stats: "One-sample statistics",
    test: (mu: string) => `One-sample t-test (test value = ${mu})`,
    diff: "Difference",
    diffNote: "Difference = mean − test value.",
    figure: "Mean, confidence interval and test value",
    figureDesc: "Sample mean with its confidence interval and the test value",
    meanLabel: "Mean",
    alternatives: ["μ ≠ μ₀", "μ < μ₀", "μ > μ₀"] as [string, string, string],
    muMissing: "Enter the test value (μ₀) to compare with.",
    oneTailed: " (one-tailed)",
    verdict: (sig: boolean) => (sig ? "The mean differs from the test value." : "The difference from the test value could be due to chance."),
    report: (r: Result, name: string, mu: number, alt: Alternative, sig: boolean, level: number, locale: Locale): ApaText => {
      const higher = alt === "two-sided" ? r.meanDiff > 0 : alt === "greater";
      const stat = apa`${it("t")}(${fmtDf(r.df, locale)}) = ${f2(r.t, locale)}, ${apaP(r.p, locale)}${alt === "two-sided" ? "" : " (one-tailed)"}, ${apaCi(r.ci[0], r.ci[1], level, locale)}, ${it("d")} = ${f2(r.d, locale)}`;
      const ms = apaMeanSd(r.mean, r.sd, locale);
      const m0 = fmt(mu, locale, 2);
      if (sig) return apa`${cap(`the mean ${name}`)} ${ms} was significantly ${higher ? "higher" : "lower"} than the test value of ${m0}, ${stat}.`;
      if (alt === "two-sided") return apa`${cap(`the mean ${name}`)} ${ms} did not differ significantly from the test value of ${m0}, ${stat}.`;
      return apa`${cap(`the mean ${name}`)} ${ms} was not significantly ${alt === "greater" ? "higher" : "lower"} than the test value of ${m0}, ${stat}.`;
    },
  },
};

const emptyDraft = (): SummaryDraft => ({ name: "", mean: "", sd: "", n: "" });

export default function OneSampleT({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [mode, setMode] = useState<"raw" | "summary">("raw");
  const [text, setText] = useState("");
  const [name, setName] = useState(t.defaultName);
  const [draft, setDraft] = useState<SummaryDraft>(emptyDraft());
  const [muText, setMuText] = useState("");
  const [alt, setAlt] = useState<Alternative>("two-sided");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const parsed = useNumbers(text);
  const mu = useNumber(muText);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo(() => {
    let s: Summary | null;
    if (mode === "raw") {
      if (parsed.values.length === 0) return { kind: "empty" as const };
      if (parsed.values.length < 2) return { kind: "error" as const, message: L.needValues(2) };
      s = summarize(parsed.values);
    } else {
      s = readSummary(draft, parseNumber);
      if (!s) return { kind: "empty" as const };
    }
    if (!(s.sd > 0)) return { kind: "error" as const, message: L.noVariance };
    if (!Number.isFinite(mu)) return { kind: "info" as const, message: t.muMissing };
    return { kind: "ok" as const, s, r: oneSampleT(s, mu, alt, level) };
  }, [mode, parsed, draft, mu, alt, level, L, t]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([mode, text, draft, muText, alt, alphaText]) : null);

  const varName = name.trim() || t.defaultName;
  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "info") output = <Notice>{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { s, r } = analysis;
    const sig = r.p < alpha;
    const lv = levelText(level, locale);
    const ci = ciMean(s.mean, s.sd, s.n, level);
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <><i>t</i>({fmtDf(r.df, locale)})</>, value: f2(r.t, locale) },
              { label: <i>p</i>, value: fmtP(r.p, locale), mark: sig },
              { label: t.diff, value: f2(r.meanDiff, locale), hint: `${lv} ${S.CI} ${ciText(f2(r.ci[0], locale), f2(r.ci[1], locale), locale)}` },
              { label: <>Cohen <i>d</i></>, value: f2(r.d, locale), hint: magnitudeWord(magnitudeOfD(r.d), locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={t.report(r, varName, mu, alt, sig, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, <i key="m">{S.M}</i>, <i key="s">{S.SD}</i>, <i key="e">{S.SE}</i>]}
          rows={[{ cells: [varName, fmtInt(s.n, locale), f2(s.mean, locale), f2(s.sd, locale), f2(r.se, locale)] }]}
        />
        <ResultTable
          number={2}
          title={t.test(fmt(mu, locale, 2))}
          labels={L}
          toolId={TOOL}
          head={["", <i key="t">t</i>, <i key="df">{locale === "tr" ? "sd" : "df"}</i>, <i key="p">p</i>, t.diff, `${lv} ${S.CI}`, <i key="d">d</i>]}
          rows={[
            {
              cells: [
                varName,
                f2(r.t, locale),
                fmtDf(r.df, locale),
                fmtP(r.p, locale),
                f2(r.meanDiff, locale),
                ciText(f2(r.ci[0], locale), f2(r.ci[1], locale), locale),
                f2(r.d, locale),
              ],
            },
          ]}
          note={t.diffNote}
        />
        <MeansPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="one-sample-t-test"
          locale={locale}
          yTitle={varName}
          ciLabel={`${lv} ${S.CI}`}
          meanLabel={t.meanLabel}
          items={[{ name: varName, mean: s.mean, lower: ci.lower, upper: ci.upper, n: s.n }]}
          reference={{ value: mu, label: `μ₀ = ${fmt(mu, locale, 2)}` }}
        />
        {mode === "raw" ? <NormalityHint groups={[{ name: varName, values: parsed.values }]} locale={locale} /> : null}
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setText(t.example);
        setName(t.exampleName);
        setDraft({ name: "", ...t.exampleSummary });
        setMuText(t.exampleMu);
      }}
      onClear={() => {
        setText("");
        setName(t.defaultName);
        setDraft(emptyDraft());
        setMuText("");
      }}
      toolbar={
        <Choice
          legend={L.mode}
          value={mode}
          onChange={setMode}
          options={[
            { value: "raw", label: L.raw },
            { value: "summary", label: L.summary },
          ]}
        />
      }
      input={
        <>
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            {mode === "raw" ? (
              <DataField label={t.data} value={text} onChange={setText} parsed={parsed} labels={L} />
            ) : (
              <SummaryFields draft={draft} onChange={setDraft} labels={L} parse={parseNumber} locale={locale} showName={false} />
            )}
            <div className="space-y-4">
              <TextField label={t.name} value={name} onChange={setName} />
              <NumberField label={L.testValue} value={muText} onChange={setMuText} />
            </div>
          </div>
          <OptionsRow>
            <AlternativeChoice value={alt} onChange={setAlt} labels={L} symbols={t.alternatives} />
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

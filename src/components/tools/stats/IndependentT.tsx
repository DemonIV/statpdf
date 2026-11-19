"use client";

import { useMemo, useState } from "react";
import { MeansPlot } from "@/components/charts/MeansPlot";
import {
  AlphaChoice,
  AlternativeChoice,
  Choice,
  GroupField,
  OptionsRow,
  TextField,
  type AlphaText,
} from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCi, apaMeanSd, apaP, fmtDf, it, magnitudeWord, symbols, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtP } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { parseNumber } from "@/lib/parse";
import { ciMean, magnitudeOfD } from "@/lib/stats/effect";
import {
  independentT,
  leveneTest,
  summarize,
  type Alternative,
  type IndependentT as Result,
  type LeveneResult,
  type Summary,
} from "@/lib/stats/ttests";
import {
  alphaOf,
  f2,
  groupOf,
  levelText,
  NormalityHint,
  readSummary,
  SummaryFields,
  type SummaryDraft,
  type ToolProps,
} from "./shared";

const TOOL = "independent-t-test";

const T = {
  tr: {
    names: ["Deney", "Kontrol"] as [string, string],
    example: [
      "82 75 91 68 79 85 73 88 77 80 84 70 86 74 81",
      "71 66 78 62 74 69 80 65 72 70 63 76 68 73 67",
    ],
    exampleSummary: [
      { mean: "79,53", sd: "6,70", n: "15" },
      { mean: "70,27", sd: "5,32", n: "15" },
    ],
    groupStats: "Grup istatistikleri",
    testTable: "Bağımsız örneklemler t-testi sonuçları",
    effectTable: "Etki büyüklükleri",
    student: "Varyanslar eşit (Student)",
    welch: "Varyanslar eşit değil (Welch)",
    levene: "Levene testi",
    tTest: "Ortalamaların eşitliği için t-testi",
    diff: "Fark",
    value: "Değer",
    noteLevene: (p: string, row: string) =>
      `Levene testi p = ${p}. Raporlanması önerilen satır vurgulanmıştır: ${row}. Fark = birinci grup − ikinci grup.`,
    noteSummary:
      "Özet istatistiklerle Levene testi hesaplanamaz; varyanslar eşit olmasa da geçerli olan Welch satırı önerilir. Fark = birinci grup − ikinci grup.",
    effectNote: "Cohen d birleştirilmiş standart sapmayı kullanır; Hedges g küçük örneklem yanlılığını düzeltir.",
    figure: "Grup ortalamaları ve güven aralıkları",
    figureDesc: "İki grubun ortalaması ve güven aralığı",
    ci: "Güven aralığı",
    meanLabel: "Ortalama",
    alternatives: ["μ₁ ≠ μ₂", "μ₁ < μ₂", "μ₁ > μ₂"] as [string, string, string],
    dv: "Puan",
    alternativeTool: "Mann-Whitney U testi",
    oneTailed: " (tek yönlü)",
    verdict: (sig: boolean) => (sig ? "İki grubun ortalamaları farklıdır." : "Ortalamalar arasındaki fark tesadüfle açıklanabilir."),
  },
  en: {
    names: ["Treatment", "Control"] as [string, string],
    example: [
      "82 75 91 68 79 85 73 88 77 80 84 70 86 74 81",
      "71 66 78 62 74 69 80 65 72 70 63 76 68 73 67",
    ],
    exampleSummary: [
      { mean: "79.53", sd: "6.70", n: "15" },
      { mean: "70.27", sd: "5.32", n: "15" },
    ],
    groupStats: "Group statistics",
    testTable: "Independent samples t-test results",
    effectTable: "Effect sizes",
    student: "Equal variances assumed (Student)",
    welch: "Equal variances not assumed (Welch)",
    levene: "Levene's test",
    tTest: "t-test for equality of means",
    diff: "Difference",
    value: "Value",
    noteLevene: (p: string, row: string) =>
      `Levene's test p = ${p}. The row to report is highlighted: ${row}. Difference = first group − second group.`,
    noteSummary:
      "Levene's test needs raw data; the Welch row, valid whether or not variances are equal, is recommended. Difference = first group − second group.",
    effectNote: "Cohen's d uses the pooled standard deviation; Hedges' g corrects its small-sample bias.",
    figure: "Group means with confidence intervals",
    figureDesc: "Mean and confidence interval of the two groups",
    ci: "Confidence interval",
    meanLabel: "Mean",
    alternatives: ["μ₁ ≠ μ₂", "μ₁ < μ₂", "μ₁ > μ₂"] as [string, string, string],
    dv: "Score",
    alternativeTool: "Mann-Whitney U test",
    oneTailed: " (one-tailed)",
    verdict: (sig: boolean) => (sig ? "The two group means differ." : "The difference between the means could be due to chance."),
  },
};

type Analysis =
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | {
      kind: "ok";
      s1: Summary;
      s2: Summary;
      res: Result;
      levene: LeveneResult | null;
      useWelch: boolean;
    };

function report(a: Extract<Analysis, { kind: "ok" }>, names: [string, string], alt: Alternative, alpha: number, level: number, locale: Locale): ApaText {
  const t = T[locale];
  const row = a.useWelch ? a.res.welch : a.res.student;
  const sig = row.p < alpha;
  const higher = alt === "two-sided" ? a.res.meanDiff > 0 : alt === "greater";
  const ms1 = apaMeanSd(a.s1.mean, a.s1.sd, locale);
  const ms2 = apaMeanSd(a.s2.mean, a.s2.sd, locale);
  const stat = apa`${a.useWelch ? "Welch " : ""}${it("t")}(${fmtDf(row.df, locale)}) = ${f2(row.t, locale)}, ${apaP(row.p, locale)}${alt === "two-sided" ? "" : t.oneTailed}, ${apaCi(row.ci[0], row.ci[1], level, locale)}, ${it("d")} = ${f2(a.res.d, locale)}`;
  const [g1, g2] = [groupOf(names[0], locale), groupOf(names[1], locale)];

  if (locale === "tr") {
    if (sig) return apa`${g1} puanları ${ms1} ${g2} puanlarından ${ms2} anlamlı düzeyde ${higher ? "yüksektir" : "düşüktür"}, ${stat}.`;
    if (alt === "two-sided") return apa`${g1} puanları ${ms1} ile ${g2} puanları ${ms2} arasında anlamlı bir fark bulunmamıştır, ${stat}.`;
    return apa`${g1} puanlarının ${ms1} ${g2} puanlarından ${ms2} anlamlı düzeyde ${alt === "greater" ? "yüksek" : "düşük"} olduğu bulunmamıştır, ${stat}.`;
  }
  const G1 = g1.charAt(0).toUpperCase() + g1.slice(1);
  if (sig) return apa`${G1} ${ms1} scored significantly ${higher ? "higher" : "lower"} than ${g2} ${ms2}, ${stat}.`;
  if (alt === "two-sided") return apa`There was no significant difference between ${g1} ${ms1} and ${g2} ${ms2}, ${stat}.`;
  return apa`${G1} ${ms1} did not score significantly ${alt === "greater" ? "higher" : "lower"} than ${g2} ${ms2}, ${stat}.`;
}

const emptyDraft = (): SummaryDraft => ({ name: "", mean: "", sd: "", n: "" });

export default function IndependentT({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);

  const [mode, setMode] = useState<"raw" | "summary">("raw");
  const [names, setNames] = useState<[string, string]>([L.group(1), L.group(2)]);
  const [texts, setTexts] = useState<[string, string]>(["", ""]);
  const [drafts, setDrafts] = useState<[SummaryDraft, SummaryDraft]>([emptyDraft(), emptyDraft()]);
  const [alt, setAlt] = useState<Alternative>("two-sided");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");

  const p1 = useNumbers(texts[0]);
  const p2 = useNumbers(texts[1]);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo((): Analysis => {
    let s1: Summary | null;
    let s2: Summary | null;
    let levene: LeveneResult | null = null;
    if (mode === "raw") {
      if (p1.values.length === 0 && p2.values.length === 0) return { kind: "empty" };
      if (p1.values.length < 2 || p2.values.length < 2) return { kind: "error", message: L.needValues(2) };
      s1 = summarize(p1.values);
      s2 = summarize(p2.values);
      levene = leveneTest([p1.values, p2.values]);
    } else {
      s1 = readSummary(drafts[0], parseNumber);
      s2 = readSummary(drafts[1], parseNumber);
      if (!s1 || !s2) return { kind: "empty" };
    }
    if (s1.sd === 0 && s2.sd === 0) return { kind: "error", message: L.noVariance };
    const res = independentT(s1, s2, alt, level);
    return { kind: "ok", s1, s2, res, levene, useWelch: levene ? levene.p < 0.05 : true };
  }, [mode, p1, p2, drafts, alt, level, L]);

  useTrackResult(
    TOOL,
    analysis.kind === "ok" ? JSON.stringify([mode, texts, drafts, alt, alphaText]) : null,
  );

  const loadExample = () => {
    setNames(t.names);
    setTexts([t.example[0], t.example[1]]);
    setDrafts([
      { name: "", ...t.exampleSummary[0] },
      { name: "", ...t.exampleSummary[1] },
    ]);
  };
  const clear = () => {
    setNames([L.group(1), L.group(2)]);
    setTexts(["", ""]);
    setDrafts([emptyDraft(), emptyDraft()]);
  };

  const input = (
    <>
      {mode === "raw" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <GroupField
              key={i}
              index={i + 1}
              name={names[i]}
              onName={(name) => setNames((n) => (i === 0 ? [name, n[1]] : [n[0], name]))}
              value={texts[i]}
              onChange={(text) => setTexts((x) => (i === 0 ? [text, x[1]] : [x[0], text]))}
              parsed={i === 0 ? p1 : p2}
              labels={L}
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3">
              <TextField
                label={L.groupName(i + 1)}
                value={names[i]}
                onChange={(name) => setNames((n) => (i === 0 ? [name, n[1]] : [n[0], name]))}
              />
              <SummaryFields
                draft={drafts[i]}
                onChange={(d) => setDrafts((x) => (i === 0 ? [d, x[1]] : [x[0], d]))}
                labels={L}
                parse={parseNumber}
                locale={locale}
                showName={false}
              />
            </div>
          ))}
        </div>
      )}
      <OptionsRow>
        <AlternativeChoice value={alt} onChange={setAlt} labels={L} symbols={t.alternatives} />
        <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
      </OptionsRow>
    </>
  );

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { s1, s2, res, levene, useWelch } = analysis;
    const row = useWelch ? res.welch : res.student;
    const sig = row.p < alpha;
    const ci1 = ciMean(s1.mean, s1.sd, s1.n, level);
    const ci2 = ciMean(s2.mean, s2.sd, s2.n, level);
    const lv = levelText(level, locale);
    const ciText = (lo: number, hi: number) => (locale === "tr" ? `[${f2(lo, locale)}; ${f2(hi, locale)}]` : `[${f2(lo, locale)}, ${f2(hi, locale)}]`);
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <><i>t</i>({fmtDf(row.df, locale)})</>, value: f2(row.t, locale), hint: useWelch ? "Welch" : "Student" },
              { label: <i>p</i>, value: fmtP(row.p, locale), mark: sig },
              { label: t.diff, value: f2(res.meanDiff, locale), hint: `${lv} ${S.CI} ${ciText(row.ci[0], row.ci[1])}` },
              { label: <>Cohen <i>d</i></>, value: f2(res.d, locale), hint: magnitudeWord(magnitudeOfD(res.d), locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>

        <ApaBox text={report(analysis, names, alt, alpha, level, locale)} labels={L} toolId={TOOL} />

        <ResultTable
          number={1}
          title={t.groupStats}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, <i key="m">{S.M}</i>, <i key="s">{S.SD}</i>, <i key="e">{S.SE}</i>, `${lv} ${S.CI}`]}
          rows={[
            { name: names[0], g: s1, c: ci1 },
            { name: names[1], g: s2, c: ci2 },
          ].map(({ name, g, c }) => ({
            cells: [name, fmtInt(g.n, locale), f2(g.mean, locale), f2(g.sd, locale), fmt(g.sd / Math.sqrt(g.n), locale, 2), ciText(c.lower, c.upper)],
          }))}
        />

        <ResultTable
          number={2}
          title={t.testTable}
          labels={L}
          toolId={TOOL}
          groupHead={[
            { label: "", span: 1 },
            { label: t.levene, span: 2 },
            { label: t.tTest, span: 6 },
          ]}
          head={["", <i key="F">F</i>, <i key="p1">p</i>, <i key="t">t</i>, <i key="df">{locale === "tr" ? "sd" : "df"}</i>, <i key="p2">p</i>, t.diff, <i key="se">{S.SE}</i>, `${lv} ${S.CI}`]}
          rows={[
            { name: t.student, r: res.student, lev: levene, highlight: !useWelch },
            { name: t.welch, r: res.welch, lev: null, highlight: useWelch },
          ].map(({ name, r, lev, highlight }) => ({
            highlight,
            cells: [
              name,
              lev ? f2(lev.F, locale) : "",
              lev ? fmtP(lev.p, locale) : "",
              f2(r.t, locale),
              fmtDf(r.df, locale),
              fmtP(r.p, locale),
              f2(res.meanDiff, locale),
              f2(r.se, locale),
              ciText(r.ci[0], r.ci[1]),
            ],
          }))}
          note={levene ? t.noteLevene(fmtP(levene.p, locale), useWelch ? t.welch : t.student) : t.noteSummary}
        />

        <ResultTable
          number={3}
          title={t.effectTable}
          labels={L}
          toolId={TOOL}
          head={["", t.value, `${lv} ${S.CI}`, L.magnitude]}
          rows={[
            { cells: [<>Cohen <i>d</i></>, f2(res.d, locale), ciText(res.dCi[0], res.dCi[1]), magnitudeWord(magnitudeOfD(res.d), locale)] },
            { cells: [<>Hedges <i>g</i></>, f2(res.g, locale), "", magnitudeWord(magnitudeOfD(res.g), locale)] },
          ]}
          note={t.effectNote}
        />

        <MeansPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="independent-t-test-means"
          locale={locale}
          yTitle={t.dv}
          ciLabel={`${lv} ${S.CI}`}
          meanLabel={t.meanLabel}
          items={[
            { name: names[0], mean: s1.mean, lower: ci1.lower, upper: ci1.upper, n: s1.n },
            { name: names[1], mean: s2.mean, lower: ci2.lower, upper: ci2.upper, n: s2.n },
          ]}
        />

        {mode === "raw" ? (
          <NormalityHint
            groups={[
              { name: names[0], values: p1.values },
              { name: names[1], values: p2.values },
            ]}
            alternativeId="mann-whitney-u"
            alternativeName={t.alternativeTool}
            locale={locale}
          />
        ) : null}
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={loadExample}
      onClear={clear}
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
      input={input}
      output={output}
    />
  );
}

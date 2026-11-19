"use client";

import { useMemo, useState } from "react";
import { PairedPlot } from "@/components/charts/PairedPlot";
import { AlphaChoice, AlternativeChoice, GroupField, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCi, apaMeanSd, apaP, fmtDf, it, magnitudeWord, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { magnitudeOfD } from "@/lib/stats/effect";
import { pairedT, type Alternative, type PairedT as Result } from "@/lib/stats/ttests";
import { alphaOf, ciText, f2, levelText, NormalityHint, type ToolProps } from "./shared";

const TOOL = "paired-t-test";

const T = {
  tr: {
    names: ["Ön test", "Son test"] as [string, string],
    defaults: ["1. ölçüm", "2. ölçüm"] as [string, string],
    example: ["62 70 55 81 68 74 59 77 66 72 58 80 64 71 69", "68 75 61 84 70 81 63 79 73 76 60 88 70 74 75"],
    stats: "Eşleştirilmiş örneklem istatistikleri",
    test: "Eşleştirilmiş örneklemler t-testi",
    diffs: "Eşleştirilmiş farklar",
    meanDiff: "Ort. fark",
    sdDiff: "SS fark",
    pairs: "Çift sayısı",
    note: (r: string) => `Fark = 1. ölçüm − 2. ölçüm. İki ölçüm arasındaki korelasyon r = ${r}.`,
    figure: "Kişi bazında değişim",
    figureDesc: "Her çizgi bir katılımcının iki ölçümünü birleştirir; kalın çizgi ortalamadır.",
    meanLabel: "Ortalama",
    alternatives: ["μ₁ ≠ μ₂", "μ₁ < μ₂", "μ₁ > μ₂"] as [string, string, string],
    differences: "Farklar (1 − 2)",
    alternativeTool: "Wilcoxon işaretli sıralar testi",
    verdict: (sig: boolean) => (sig ? "İki ölçümün ortalamaları farklıdır." : "Ölçümler arasındaki fark tesadüfle açıklanabilir."),
  },
  en: {
    names: ["Pre-test", "Post-test"] as [string, string],
    defaults: ["Measurement 1", "Measurement 2"] as [string, string],
    example: ["62 70 55 81 68 74 59 77 66 72 58 80 64 71 69", "68 75 61 84 70 81 63 79 73 76 60 88 70 74 75"],
    stats: "Paired samples statistics",
    test: "Paired samples t-test",
    diffs: "Paired differences",
    meanDiff: "M diff.",
    sdDiff: "SD diff.",
    pairs: "Pairs",
    note: (r: string) => `Difference = measurement 1 − measurement 2. Correlation between the measurements r = ${r}.`,
    figure: "Change for each participant",
    figureDesc: "Each line joins one participant's two measurements; the thick line is the mean.",
    meanLabel: "Mean",
    alternatives: ["μ₁ ≠ μ₂", "μ₁ < μ₂", "μ₁ > μ₂"] as [string, string, string],
    differences: "Differences (1 − 2)",
    alternativeTool: "Wilcoxon signed-rank test",
    verdict: (sig: boolean) => (sig ? "The two measurements differ on average." : "The difference between the measurements could be due to chance."),
  },
};

function report(r: Result, names: [string, string], alt: Alternative, alpha: number, level: number, locale: Locale): ApaText {
  const sig = r.p < alpha;
  // Second higher when first − second is negative (or as the one-sided hypothesis says).
  const secondHigher = alt === "two-sided" ? r.meanDiff < 0 : alt === "less";
  const ms = [apaMeanSd(r.first.mean, r.first.sd, locale), apaMeanSd(r.second.mean, r.second.sd, locale)];
  const [hi, lo] = secondHigher ? [1, 0] : [0, 1];
  const tail = alt === "two-sided" ? "" : locale === "tr" ? " (tek yönlü)" : " (one-tailed)";
  const stat = apa`${it("t")}(${fmtDf(r.df, locale)}) = ${f2(r.t, locale)}, ${apaP(r.p, locale)}${tail}, ${apaCi(r.ci[0], r.ci[1], level, locale)}, ${it("dz")} = ${f2(r.dz, locale)}`;
  if (locale === "tr") {
    if (sig) return apa`Katılımcıların ${names[hi]} puanları ${ms[hi]} ${names[lo]} puanlarından ${ms[lo]} anlamlı düzeyde yüksektir, ${stat}.`;
    if (alt === "two-sided") return apa`Katılımcıların ${names[0]} ${ms[0]} ve ${names[1]} ${ms[1]} puanları arasında anlamlı bir fark bulunmamıştır, ${stat}.`;
    return apa`Katılımcıların ${names[1]} puanlarının ${ms[1]} ${names[0]} puanlarından ${ms[0]} anlamlı düzeyde ${alt === "less" ? "yüksek" : "düşük"} olduğu bulunmamıştır, ${stat}.`;
  }
  if (sig) return apa`Participants scored significantly higher on the ${names[hi]} ${ms[hi]} than on the ${names[lo]} ${ms[lo]}, ${stat}.`;
  if (alt === "two-sided") return apa`There was no significant difference between the ${names[0]} ${ms[0]} and ${names[1]} ${ms[1]} scores, ${stat}.`;
  return apa`Scores on the ${names[1]} ${ms[1]} were not significantly ${alt === "less" ? "higher" : "lower"} than on the ${names[0]} ${ms[0]}, ${stat}.`;
}

export default function PairedT({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [names, setNames] = useState<[string, string]>(t.defaults);
  const [texts, setTexts] = useState<[string, string]>(["", ""]);
  const [alt, setAlt] = useState<Alternative>("two-sided");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const p1 = useNumbers(texts[0]);
  const p2 = useNumbers(texts[1]);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo(() => {
    const a = p1.values;
    const b = p2.values;
    if (a.length === 0 && b.length === 0) return { kind: "empty" as const };
    if (a.length !== b.length) return { kind: "error" as const, message: L.unequalPairs };
    if (a.length < 2) return { kind: "error" as const, message: L.needPairs(2) };
    const r = pairedT(a, b, alt, level);
    if (!(r.sdDiff > 0)) return { kind: "error" as const, message: L.noVariance };
    return { kind: "ok" as const, r };
  }, [p1, p2, alt, level, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([texts, alt, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r } = analysis;
    const sig = r.p < alpha;
    const lv = levelText(level, locale);
    const ci = ciText(f2(r.ci[0], locale), f2(r.ci[1], locale), locale);
    const diffs = p1.values.map((v, i) => v - p2.values[i]);
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <><i>t</i>({fmtDf(r.df, locale)})</>, value: f2(r.t, locale) },
              { label: <i>p</i>, value: fmtP(r.p, locale), mark: sig },
              { label: t.meanDiff, value: f2(r.meanDiff, locale), hint: `${lv} ${S.CI} ${ci}` },
              { label: <><i>d</i>z</>, value: f2(r.dz, locale), hint: magnitudeWord(magnitudeOfD(r.dz), locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(r, names, alt, alpha, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, <i key="m">{S.M}</i>, <i key="s">{S.SD}</i>, <i key="e">{S.SE}</i>]}
          rows={[
            { cells: [names[0], fmtInt(r.n, locale), f2(r.first.mean, locale), f2(r.first.sd, locale), f2(r.first.sd / Math.sqrt(r.n), locale)] },
            { cells: [names[1], fmtInt(r.n, locale), f2(r.second.mean, locale), f2(r.second.sd, locale), f2(r.second.sd / Math.sqrt(r.n), locale)] },
          ]}
        />
        <ResultTable
          number={2}
          title={t.test}
          labels={L}
          toolId={TOOL}
          groupHead={[
            { label: "", span: 1 },
            { label: t.diffs, span: 4 },
            { label: "", span: 3 },
          ]}
          head={["", <i key="m">{S.M}</i>, <i key="s">{S.SD}</i>, <i key="e">{S.SE}</i>, `${lv} ${S.CI}`, <i key="t">t</i>, <i key="df">{locale === "tr" ? "sd" : "df"}</i>, <i key="p">p</i>]}
          rows={[
            {
              cells: [
                `${names[0]} − ${names[1]}`,
                f2(r.meanDiff, locale),
                f2(r.sdDiff, locale),
                f2(r.se, locale),
                ci,
                f2(r.t, locale),
                fmtDf(r.df, locale),
                fmtP(r.p, locale),
              ],
            },
          ]}
          note={t.note(fmtUnit(r.r, locale, 2))}
        />
        <PairedPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="paired-t-test"
          locale={locale}
          first={p1.values}
          second={p2.values}
          names={names}
          meanLabel={t.meanLabel}
        />
        <NormalityHint
          groups={[{ name: t.differences, values: diffs }]}
          alternativeId="wilcoxon-signed-rank"
          alternativeName={t.alternativeTool}
          locale={locale}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setNames(t.names);
        setTexts([t.example[0], t.example[1]]);
      }}
      onClear={() => {
        setNames(t.defaults);
        setTexts(["", ""]);
      }}
      input={
        <>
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

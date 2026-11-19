"use client";

import { useMemo, useState } from "react";
import { BoxPlot } from "@/components/charts/BoxPlot";
import { AlphaChoice, AlternativeChoice, GroupField, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { mannWhitney, type MannWhitney as Result } from "@/lib/stats/nonparametric";
import type { Alternative } from "@/lib/stats/ttests";
import { alphaOf, f2, groupOf, type ToolProps } from "./shared";

const TOOL = "mann-whitney-u";

const T = {
  tr: {
    names: ["Erkek", "Kadın"] as [string, string],
    example: ["12 15 9 18 14 11 20 13 10 16 8 17", "19 22 17 25 21 16 28 20 18 24 23 26 15"],
    ranks: "Sıra istatistikleri",
    stats: "Test istatistikleri",
    median: "Medyan",
    meanRank: "Sıra ortalaması",
    rankSum: "Sıra toplamı",
    asymp: "p (asimptotik)",
    corrected: "p (süreklilik düzeltmeli)",
    exact: "p (kesin)",
    rankBiserial: "Sıra-çift serili r",
    note: (exact: boolean) =>
      exact
        ? "Örneklem küçük ve eşit değer olmadığından kesin p-değeri raporlanmıştır. r = |z| / √N."
        : "p-değeri normal yaklaşımla (süreklilik düzeltmesi olmadan, SPSS ile aynı) hesaplanmıştır. r = |z| / √N.",
    figure: "Grupların dağılımı",
    figureDesc: "İki grubun kutu grafikleri",
    boxNames: { median: "Medyan", mean: "Ortalama", whiskers: "Bıyıklar" },
    alternatives: ["Mdn₁ ≠ Mdn₂", "Mdn₁ < Mdn₂", "Mdn₁ > Mdn₂"] as [string, string, string],
    dv: "Puan",
    verdict: (sig: boolean) => (sig ? "İki grubun dağılımları farklıdır." : "Gruplar arasındaki fark tesadüfle açıklanabilir."),
  },
  en: {
    names: ["Male", "Female"] as [string, string],
    example: ["12 15 9 18 14 11 20 13 10 16 8 17", "19 22 17 25 21 16 28 20 18 24 23 26 15"],
    ranks: "Rank statistics",
    stats: "Test statistics",
    median: "Median",
    meanRank: "Mean rank",
    rankSum: "Sum of ranks",
    asymp: "p (asymptotic)",
    corrected: "p (continuity corrected)",
    exact: "p (exact)",
    rankBiserial: "Rank-biserial r",
    note: (exact: boolean) =>
      exact
        ? "With a small sample and no ties, the exact p-value is reported. r = |z| / √N."
        : "The p-value uses the normal approximation without continuity correction, as in SPSS. r = |z| / √N.",
    figure: "Distribution of the groups",
    figureDesc: "Box plots of the two groups",
    boxNames: { median: "Median", mean: "Mean", whiskers: "Whiskers" },
    alternatives: ["Mdn₁ ≠ Mdn₂", "Mdn₁ < Mdn₂", "Mdn₁ > Mdn₂"] as [string, string, string],
    dv: "Score",
    verdict: (sig: boolean) => (sig ? "The distributions of the two groups differ." : "The difference between the groups could be due to chance."),
  },
};

function report(r: Result, names: [string, string], alt: Alternative, alpha: number, locale: Locale): ApaText {
  const p = r.pExact ?? r.p;
  const sig = p < alpha;
  const firstHigher = alt === "two-sided" ? r.meanRank1 > r.meanRank2 : alt === "greater";
  const [hi, lo] = firstHigher ? [0, 1] : [1, 0];
  const md = [r.median1, r.median2].map((m) => apa`(${it("Mdn")} = ${f2(m, locale)})`);
  const tail = alt === "two-sided" ? "" : locale === "tr" ? " (tek yönlü)" : " (one-tailed)";
  const stat = apa`${it("U")} = ${f2(r.u, locale)}, ${it("z")} = ${f2(r.z, locale)}, ${apaP(p, locale)}${tail}, ${it("r")} = ${fmtUnit(r.r, locale, 2)}`;
  const g = names.map((n) => groupOf(n, locale));
  if (locale === "tr") {
    if (sig) return apa`Mann-Whitney U testine göre ${g[hi]} puanları ${md[hi]} ${g[lo]} puanlarından ${md[lo]} anlamlı düzeyde yüksektir, ${stat}.`;
    return apa`Mann-Whitney U testine göre ${g[0]} puanları ${md[0]} ile ${g[1]} puanları ${md[1]} arasında anlamlı bir fark bulunmamıştır, ${stat}.`;
  }
  if (sig) return apa`A Mann-Whitney U test showed that ${g[hi]} ${md[hi]} scored significantly higher than ${g[lo]} ${md[lo]}, ${stat}.`;
  return apa`A Mann-Whitney U test showed no significant difference between ${g[0]} ${md[0]} and ${g[1]} ${md[1]}, ${stat}.`;
}

export default function MannWhitney({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [names, setNames] = useState<[string, string]>([L.group(1), L.group(2)]);
  const [texts, setTexts] = useState<[string, string]>(["", ""]);
  const [alt, setAlt] = useState<Alternative>("two-sided");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const p1 = useNumbers(texts[0]);
  const p2 = useNumbers(texts[1]);
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    if (p1.values.length === 0 && p2.values.length === 0) return { kind: "empty" as const };
    if (p1.values.length < 2 || p2.values.length < 2) return { kind: "error" as const, message: L.needValues(2) };
    return { kind: "ok" as const, r: mannWhitney(p1.values, p2.values, alt) };
  }, [p1, p2, alt, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([texts, alt, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r } = analysis;
    const p = r.pExact ?? r.p;
    const sig = p < alpha;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <i>U</i>, value: f2(r.u, locale) },
              { label: <i>z</i>, value: f2(r.z, locale) },
              { label: <><i>p</i>{r.pExact !== null ? (locale === "tr" ? " (kesin)" : " (exact)") : ""}</>, value: fmtP(p, locale), mark: sig },
              { label: <i>r</i>, value: fmtUnit(r.r, locale, 2) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(r, names, alt, alpha, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.ranks}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, t.median, t.meanRank, t.rankSum]}
          rows={[
            { cells: [names[0], fmtInt(r.n1, locale), f2(r.median1, locale), f2(r.meanRank1, locale), f2(r.rankSum1, locale)] },
            { cells: [names[1], fmtInt(r.n2, locale), f2(r.median2, locale), f2(r.meanRank2, locale), f2(r.rankSum2, locale)] },
          ]}
        />
        <ResultTable
          number={2}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={[<i key="U">U</i>, <i key="z">z</i>, t.asymp, t.corrected, t.exact, <i key="r">r</i>, t.rankBiserial]}
          rows={[
            {
              cells: [
                f2(r.u, locale),
                f2(r.z, locale),
                fmtP(r.p, locale),
                fmtP(r.pCorrected, locale),
                r.pExact !== null ? fmtP(r.pExact, locale) : "—",
                fmtUnit(r.r, locale, 2),
                fmtUnit(r.rankBiserial, locale, 2),
              ],
            },
          ]}
          note={t.note(r.pExact !== null)}
        />
        <BoxPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="mann-whitney-u"
          locale={locale}
          groups={[
            { name: names[0], values: p1.values },
            { name: names[1], values: p2.values },
          ]}
          yTitle={t.dv}
          names={t.boxNames}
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
        setNames([L.group(1), L.group(2)]);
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

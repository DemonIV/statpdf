"use client";

import { useMemo, useState } from "react";
import { PairedPlot } from "@/components/charts/PairedPlot";
import { AlphaChoice, AlternativeChoice, GroupField, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { wilcoxonSignedRank, type WilcoxonSignedRank as Result } from "@/lib/stats/nonparametric";
import type { Alternative } from "@/lib/stats/ttests";
import { alphaOf, f2, type ToolProps } from "./shared";

const TOOL = "wilcoxon-signed-rank";

const T = {
  tr: {
    names: ["Ön test", "Son test"] as [string, string],
    defaults: ["1. ölçüm", "2. ölçüm"] as [string, string],
    example: ["14 18 11 20 16 13 22 15 12 17 19 10 21 16", "17 21 12 26 19 13 27 20 15 18 24 14 25 21"],
    ranks: "Sıralar",
    stats: "Test istatistikleri",
    negative: (a: string, b: string) => `Negatif sıralar (${b} < ${a})`,
    positive: (a: string, b: string) => `Pozitif sıralar (${b} > ${a})`,
    ties: "Eşitlikler",
    total: "Toplam",
    meanRank: "Sıra ortalaması",
    rankSum: "Sıra toplamı",
    asymp: "p (asimptotik)",
    corrected: "p (süreklilik düzeltmeli)",
    exact: "p (kesin)",
    rankBiserial: "Eşleştirilmiş sıra-çift serili r",
    note: "Sıralar 2. ölçüm − 1. ölçüm farklarına göre verilir; eşit çiftler teste katılmaz. r = |z| / √n.",
    figure: "Kişi bazında değişim",
    figureDesc: "Her çizgi bir katılımcının iki ölçümünü birleştirir.",
    meanLabel: "Ortalama",
    alternatives: ["Mdn₁ ≠ Mdn₂", "Mdn₁ < Mdn₂", "Mdn₁ > Mdn₂"] as [string, string, string],
    needNonZero: "Sıfırdan farklı en az bir fark gerekli; tüm çiftler eşit.",
    verdict: (sig: boolean) => (sig ? "İki ölçüm arasında anlamlı değişim var." : "Ölçümler arasındaki fark tesadüfle açıklanabilir."),
  },
  en: {
    names: ["Pre-test", "Post-test"] as [string, string],
    defaults: ["Measurement 1", "Measurement 2"] as [string, string],
    example: ["14 18 11 20 16 13 22 15 12 17 19 10 21 16", "17 21 12 26 19 13 27 20 15 18 24 14 25 21"],
    ranks: "Ranks",
    stats: "Test statistics",
    negative: (a: string, b: string) => `Negative ranks (${b} < ${a})`,
    positive: (a: string, b: string) => `Positive ranks (${b} > ${a})`,
    ties: "Ties",
    total: "Total",
    meanRank: "Mean rank",
    rankSum: "Sum of ranks",
    asymp: "p (asymptotic)",
    corrected: "p (continuity corrected)",
    exact: "p (exact)",
    rankBiserial: "Matched-pairs rank-biserial r",
    note: "Ranks refer to the differences measurement 2 − measurement 1; tied pairs are left out. r = |z| / √n.",
    figure: "Change for each participant",
    figureDesc: "Each line joins one participant's two measurements.",
    meanLabel: "Mean",
    alternatives: ["Mdn₁ ≠ Mdn₂", "Mdn₁ < Mdn₂", "Mdn₁ > Mdn₂"] as [string, string, string],
    needNonZero: "At least one non-zero difference is needed; all pairs are equal.",
    verdict: (sig: boolean) => (sig ? "The two measurements differ significantly." : "The difference between the measurements could be due to chance."),
  },
};

/** The engine's alternative is about measurement 2 − measurement 1; the UI's about 1 versus 2. */
const engineAlternative = (alt: Alternative): Alternative => (alt === "less" ? "greater" : alt === "greater" ? "less" : alt);

function report(r: Result, names: [string, string], alt: Alternative, alpha: number, locale: Locale): ApaText {
  const p = r.pExact ?? r.p;
  const sig = p < alpha;
  const secondHigher = alt === "two-sided" ? r.wPositive > r.wNegative : alt === "less";
  const [hi, lo] = secondHigher ? [1, 0] : [0, 1];
  const md = [r.median1, r.median2].map((m) => apa`(${it("Mdn")} = ${f2(m, locale)})`);
  const tail = alt === "two-sided" ? "" : locale === "tr" ? " (tek yönlü)" : " (one-tailed)";
  const stat = apa`${it("z")} = ${f2(r.z, locale)}, ${apaP(p, locale)}${tail}, ${it("r")} = ${fmtUnit(r.r, locale, 2)}`;
  if (locale === "tr") {
    if (sig) return apa`Wilcoxon işaretli sıralar testine göre katılımcıların ${names[hi]} puanları ${md[hi]} ${names[lo]} puanlarından ${md[lo]} anlamlı düzeyde yüksektir, ${stat}.`;
    return apa`Wilcoxon işaretli sıralar testine göre katılımcıların ${names[0]} ${md[0]} ve ${names[1]} ${md[1]} puanları arasında anlamlı bir fark bulunmamıştır, ${stat}.`;
  }
  if (sig) return apa`A Wilcoxon signed-rank test showed that scores on the ${names[hi]} ${md[hi]} were significantly higher than on the ${names[lo]} ${md[lo]}, ${stat}.`;
  return apa`A Wilcoxon signed-rank test showed no significant difference between the ${names[0]} ${md[0]} and ${names[1]} ${md[1]} scores, ${stat}.`;
}

export default function Wilcoxon({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [names, setNames] = useState<[string, string]>(t.defaults);
  const [texts, setTexts] = useState<[string, string]>(["", ""]);
  const [alt, setAlt] = useState<Alternative>("two-sided");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const p1 = useNumbers(texts[0]);
  const p2 = useNumbers(texts[1]);
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    const a = p1.values;
    const b = p2.values;
    if (a.length === 0 && b.length === 0) return { kind: "empty" as const };
    if (a.length !== b.length) return { kind: "error" as const, message: L.unequalPairs };
    if (a.length < 2) return { kind: "error" as const, message: L.needPairs(2) };
    const r = wilcoxonSignedRank(a, b, engineAlternative(alt));
    if (r.n === 0) return { kind: "error" as const, message: t.needNonZero };
    return { kind: "ok" as const, r };
  }, [p1, p2, alt, L, t]);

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
              { label: <i>z</i>, value: f2(r.z, locale) },
              { label: <><i>p</i>{r.pExact !== null ? (locale === "tr" ? " (kesin)" : " (exact)") : ""}</>, value: fmtP(p, locale), mark: sig },
              { label: <i>r</i>, value: fmtUnit(r.r, locale, 2) },
              { label: "+ / − / =", value: `${r.positiveCount} / ${r.negativeCount} / ${r.zeros}` },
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
          head={["", <i key="n">n</i>, t.meanRank, t.rankSum]}
          rows={[
            { cells: [t.negative(names[0], names[1]), fmtInt(r.negativeCount, locale), f2(r.meanRankNegative, locale), f2(r.wNegative, locale)] },
            { cells: [t.positive(names[0], names[1]), fmtInt(r.positiveCount, locale), f2(r.meanRankPositive, locale), f2(r.wPositive, locale)] },
            { cells: [t.ties, fmtInt(r.zeros, locale), "", ""] },
            { rule: true, cells: [t.total, fmtInt(r.nPairs, locale), "", ""] },
          ]}
        />
        <ResultTable
          number={2}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={[<i key="z">z</i>, t.asymp, t.corrected, t.exact, <i key="r">r</i>, t.rankBiserial]}
          rows={[
            {
              cells: [
                f2(r.z, locale),
                fmtP(r.p, locale),
                fmtP(r.pCorrected, locale),
                r.pExact !== null ? fmtP(r.pExact, locale) : "—",
                fmtUnit(r.r, locale, 2),
                fmtUnit(r.rankBiserial, locale, 2),
              ],
            },
          ]}
          note={t.note}
        />
        <PairedPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="wilcoxon"
          locale={locale}
          first={p1.values}
          second={p2.values}
          names={names}
          meanLabel={t.meanLabel}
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

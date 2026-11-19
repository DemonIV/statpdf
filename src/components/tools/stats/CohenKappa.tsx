"use client";

import { useMemo, useState } from "react";
import { AlphaChoice, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { CountGrid, makeGrid, useGridCounts, type GridState } from "@/components/tools/kit/grid";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCiUnit, apaP, it, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtPct, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { cohenKappa, type CohenKappa as Result } from "@/lib/stats/categorical";
import { alphaOf, ciText, f2, levelText, type ToolProps } from "./shared";

const TOOL = "cohen-kappa";

type Agreement = "poor" | "slight" | "fair" | "moderate" | "substantial" | "almostPerfect";

/** Landis and Koch (1977) labels. */
function agreementOf(k: number): Agreement {
  if (k < 0) return "poor";
  if (k <= 0.2) return "slight";
  if (k <= 0.4) return "fair";
  if (k <= 0.6) return "moderate";
  if (k <= 0.8) return "substantial";
  return "almostPerfect";
}

const T = {
  tr: {
    rater1: "1. değerlendirici",
    rater2: "2. değerlendirici",
    categories: ["Var", "Yok"],
    example: { categories: ["Hafif", "Orta", "Ağır"], cells: [[24, 4, 1], [5, 21, 3], [1, 3, 18]] },
    table: "Uyum tablosu",
    stats: "Kappa istatistikleri",
    kappa: "Cohen kappa (κ)",
    weighted: "Doğrusal ağırlıklı kappa",
    observed: "Gözlenen uyum",
    expected: "Şansa bağlı beklenen uyum",
    total: "Toplam",
    note: "Köşegendeki hücreler iki değerlendiricinin aynı kararı verdiği birimlerdir. Ağırlıklı kappa yalnızca sıralı kategoriler için anlamlıdır.",
    interpretation: "Yorum Landis ve Koch (1977) ölçütüne göredir.",
    invalid: "Hücrelere sıfır ya da pozitif tam sayılar girin.",
    labels: {
      poor: "zayıf (şansın altında)",
      slight: "çok zayıf",
      fair: "zayıf",
      moderate: "orta",
      substantial: "iyi",
      almostPerfect: "çok iyi",
    } as Record<Agreement, string>,
    verdict: (sig: boolean) => (sig ? "Uyum şans düzeyinin anlamlı düzeyde üzerinde." : "Uyum şans düzeyinden anlamlı düzeyde farklı değil."),
    report: (r: Result, level: number, locale: Locale): ApaText =>
      apa`İki değerlendirici arasında ${T.tr.labels[agreementOf(r.kappa)]} düzeyde uyum vardır, κ = ${fmtUnit(r.kappa, locale, 2)}, ${apaCiUnit(r.ci[0], r.ci[1], level, locale)}, ${it("z")} = ${f2(r.z, locale)}, ${apaP(r.p, locale)} (gözlenen uyum ${fmtPct(r.observedAgreement, locale)}).`,
  },
  en: {
    rater1: "Rater 1",
    rater2: "Rater 2",
    categories: ["Present", "Absent"],
    example: { categories: ["Mild", "Moderate", "Severe"], cells: [[24, 4, 1], [5, 21, 3], [1, 3, 18]] },
    table: "Agreement table",
    stats: "Kappa statistics",
    kappa: "Cohen's kappa (κ)",
    weighted: "Linearly weighted kappa",
    observed: "Observed agreement",
    expected: "Agreement expected by chance",
    total: "Total",
    note: "Diagonal cells are the units on which both raters agreed. The weighted kappa is meaningful only for ordered categories.",
    interpretation: "Interpretation follows Landis and Koch (1977).",
    invalid: "Enter zero or positive whole numbers in the cells.",
    labels: {
      poor: "poor (below chance)",
      slight: "slight",
      fair: "fair",
      moderate: "moderate",
      substantial: "substantial",
      almostPerfect: "almost perfect",
    } as Record<Agreement, string>,
    verdict: (sig: boolean) => (sig ? "Agreement is significantly above chance." : "Agreement does not differ significantly from chance."),
    report: (r: Result, level: number, locale: Locale): ApaText =>
      apa`There was ${T.en.labels[agreementOf(r.kappa)]} agreement between the two raters, κ = ${fmtUnit(r.kappa, locale, 2)}, ${apaCiUnit(r.ci[0], r.ci[1], level, locale)}, ${it("z")} = ${f2(r.z, locale)}, ${apaP(r.p, locale)} (observed agreement ${fmtPct(r.observedAgreement, locale)}).`,
  },
};

export default function CohenKappa({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const blank = () => makeGrid(t.categories, t.categories);
  const [grid, setGrid] = useState<GridState>(blank);
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const counts = useGridCounts(grid);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo(() => {
    if (counts.empty) return { kind: "empty" as const };
    if (!counts.table || counts.nonInteger) return { kind: "error" as const, message: t.invalid };
    const r = cohenKappa(counts.table, level);
    if (!Number.isFinite(r.kappa)) return { kind: "error" as const, message: L.noVariance };
    return { kind: "ok" as const, r, table: counts.table };
  }, [counts, level, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([grid, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, table } = analysis;
    const sig = r.p < alpha;
    const lv = levelText(level, locale);
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: "κ", value: fmtUnit(r.kappa, locale, 3), hint: t.labels[agreementOf(r.kappa)] },
              { label: `${lv} ${S.CI}`, value: ciText(fmtUnit(r.ci[0], locale, 2), fmtUnit(r.ci[1], locale, 2), locale) },
              { label: <i>p</i>, value: fmtP(r.p, locale), mark: sig },
              { label: t.observed, value: fmtPct(r.observedAgreement, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={t.report(r, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.table}
          labels={L}
          toolId={TOOL}
          head={[`${t.rater1} \\ ${t.rater2}`, ...grid.cols, t.total]}
          rows={[
            ...table.map((row, i) => ({
              cells: [grid.rows[i], ...row.map((v) => fmtInt(v, locale)), fmtInt(row.reduce((a, b) => a + b, 0), locale)],
            })),
            {
              rule: true,
              cells: [t.total, ...grid.cols.map((_, j) => fmtInt(table.reduce((a, row) => a + row[j], 0), locale)), fmtInt(r.n, locale)],
            },
          ]}
          note={t.note}
        />
        <ResultTable
          number={2}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={["", locale === "tr" ? "Değer" : "Value", <i key="se">{S.SE}</i>, `${lv} ${S.CI}`, <i key="z">z</i>, <i key="p">p</i>]}
          rows={[
            {
              highlight: true,
              cells: [t.kappa, fmtUnit(r.kappa, locale, 3), fmtUnit(r.se, locale, 3), ciText(fmtUnit(r.ci[0], locale, 2), fmtUnit(r.ci[1], locale, 2), locale), f2(r.z, locale), fmtP(r.p, locale)],
            },
            { cells: [t.weighted, fmtUnit(r.weightedKappa, locale, 3), "", "", "", ""] },
            { rule: true, cells: [t.observed, fmtPct(r.observedAgreement, locale), "", "", "", ""] },
            { cells: [t.expected, fmtPct(r.expectedAgreement, locale), "", "", "", ""] },
          ]}
          note={t.interpretation}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => setGrid(makeGrid(t.example.categories, t.example.categories, t.example.cells))}
      onClear={() => setGrid(blank())}
      input={
        <>
          <CountGrid state={grid} onChange={setGrid} counts={counts} labels={L} locale={locale} square rowTitle={t.rater1} colTitle={t.rater2} />
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

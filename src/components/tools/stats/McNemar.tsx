"use client";

import { useMemo, useState } from "react";
import { AlphaChoice, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { CountGrid, makeGrid, useGridCounts, type GridState } from "@/components/tools/kit/grid";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtPct } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { mcnemar, type McNemar as Result } from "@/lib/stats/categorical";
import { alphaOf, f2, type ToolProps } from "./shared";

const TOOL = "mcnemar";

const T = {
  tr: {
    first: "1. ölçüm",
    second: "2. ölçüm",
    categories: ["Evet", "Hayır"],
    example: { categories: ["Başarılı", "Başarısız"], cells: [[28, 6], [19, 27]] },
    crosstab: "Çapraz tablo",
    test: "McNemar testi",
    stat: "İstatistik",
    value: "Değer",
    chi: "McNemar χ² (düzeltmesiz)",
    chiCorrected: "McNemar χ² (süreklilik düzeltmeli)",
    exact: "Kesin binom testi",
    discordant: "Görüş değiştiren çift (b + c)",
    or: "Odds oranı (b / c)",
    total: "Toplam",
    note: (b: number, c: number) => `Test yalnızca görüş değiştiren çiftleri kullanır: b = ${b} (1. ölçümde birinci kategori, 2. ölçümde ikinci), c = ${c} (tersi).`,
    exactNote: "Görüş değiştiren çift sayısı 25'ten az; kesin binom p-değeri raporlanmıştır.",
    noDiscordant: "Görüş değiştiren çift yok (b + c = 0); iki ölçüm aynı olduğundan test hesaplanamaz.",
    invalid: "Hücrelere sıfır ya da pozitif tam sayılar girin.",
    verdict: (sig: boolean) => (sig ? "İki ölçüm arasında oranlar anlamlı düzeyde değişmiştir." : "Oranlardaki değişim tesadüfle açıklanabilir."),
    report: (r: Result, cat: string, p1: string, p2: string, n: number, useExact: boolean, sig: boolean, locale: Locale): ApaText => {
      const stat = useExact
        ? apa`kesin binom testi ${apaP(r.pExact, locale)}`
        : apa`χ²(1, ${it("N")} = ${n}) = ${f2(r.chi2Corrected, locale)}, ${apaP(r.pCorrected, locale)}`;
      return apa`'${cat}' oranı birinci ölçümde ${p1}, ikinci ölçümde ${p2} olarak bulunmuştur. McNemar testine göre bu değişim ${sig ? "anlamlıdır" : "anlamlı değildir"}, ${stat}.`;
    },
  },
  en: {
    first: "Measurement 1",
    second: "Measurement 2",
    categories: ["Yes", "No"],
    example: { categories: ["Pass", "Fail"], cells: [[28, 6], [19, 27]] },
    crosstab: "Crosstabulation",
    test: "McNemar's test",
    stat: "Statistic",
    value: "Value",
    chi: "McNemar χ² (uncorrected)",
    chiCorrected: "McNemar χ² (continuity corrected)",
    exact: "Exact binomial test",
    discordant: "Discordant pairs (b + c)",
    or: "Odds ratio (b / c)",
    total: "Total",
    note: (b: number, c: number) => `The test uses only the pairs that changed: b = ${b} (first category at measurement 1, second at measurement 2), c = ${c} (the reverse).`,
    exactNote: "Fewer than 25 discordant pairs; the exact binomial p-value is reported.",
    noDiscordant: "No pair changed (b + c = 0); the two measurements are identical, so the test cannot be computed.",
    invalid: "Enter zero or positive whole numbers in the cells.",
    verdict: (sig: boolean) => (sig ? "The proportion changed significantly between the measurements." : "The change in proportions could be due to chance."),
    report: (r: Result, cat: string, p1: string, p2: string, n: number, useExact: boolean, sig: boolean, locale: Locale): ApaText => {
      const stat = useExact
        ? apa`exact binomial test ${apaP(r.pExact, locale)}`
        : apa`χ²(1, ${it("N")} = ${n}) = ${f2(r.chi2Corrected, locale)}, ${apaP(r.pCorrected, locale)}`;
      return apa`The proportion of '${cat}' was ${p1} at the first and ${p2} at the second measurement; a McNemar test showed that this change was ${sig ? "significant" : "not significant"}, ${stat}.`;
    },
  },
};

export default function McNemar({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const blank = () => makeGrid(t.categories, t.categories);
  const [grid, setGrid] = useState<GridState>(blank);
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const counts = useGridCounts(grid);
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    if (counts.empty) return { kind: "empty" as const };
    if (!counts.table || counts.nonInteger) return { kind: "error" as const, message: t.invalid };
    const [[a, b], [c, d]] = counts.table;
    if (b + c === 0) return { kind: "error" as const, message: t.noDiscordant };
    return { kind: "ok" as const, r: mcnemar(b, c), a, b, c, d, n: a + b + c + d };
  }, [counts, t]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([grid, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, a, b, c, d, n } = analysis;
    const useExact = b + c < 25;
    const p = useExact ? r.pExact : r.pCorrected;
    const sig = p < alpha;
    const cat = grid.rows[0].trim() || t.categories[0];
    const p1 = fmtPct((a + b) / n, locale);
    const p2 = fmtPct((a + c) / n, locale);
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <>χ²(1)</>, value: f2(r.chi2Corrected, locale), hint: locale === "tr" ? "düzeltmeli" : "corrected" },
              { label: <><i>p</i>{useExact ? (locale === "tr" ? " (kesin)" : " (exact)") : ""}</>, value: fmtP(p, locale), mark: sig },
              { label: `${cat}: ${t.first}`, value: p1 },
              { label: `${cat}: ${t.second}`, value: p2 },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={t.report(r, cat, p1, p2, n, useExact, sig, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.crosstab}
          labels={L}
          toolId={TOOL}
          head={[`${t.first} \\ ${t.second}`, grid.cols[0], grid.cols[1], t.total]}
          rows={[
            { cells: [grid.rows[0], fmtInt(a, locale), fmtInt(b, locale), fmtInt(a + b, locale)] },
            { cells: [grid.rows[1], fmtInt(c, locale), fmtInt(d, locale), fmtInt(c + d, locale)] },
            { rule: true, cells: [t.total, fmtInt(a + c, locale), fmtInt(b + d, locale), fmtInt(n, locale)] },
          ]}
        />
        <ResultTable
          number={2}
          title={t.test}
          labels={L}
          toolId={TOOL}
          head={[t.stat, t.value, <i key="p">p</i>]}
          rows={[
            { cells: [t.chi, f2(r.chi2, locale), fmtP(r.p, locale)] },
            { highlight: !useExact, cells: [t.chiCorrected, f2(r.chi2Corrected, locale), fmtP(r.pCorrected, locale)] },
            { highlight: useExact, cells: [t.exact, "", fmtP(r.pExact, locale)] },
            { rule: true, cells: [t.discordant, fmtInt(b + c, locale), ""] },
            { cells: [t.or, Number.isFinite(r.oddsRatio) ? f2(r.oddsRatio, locale) : "—", ""] },
          ]}
          note={`${t.note(b, c)}${useExact ? ` ${t.exactNote}` : ""}`}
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
          <CountGrid
            state={grid}
            onChange={setGrid}
            counts={counts}
            labels={L}
            locale={locale}
            square
            resizable={false}
            rowTitle={t.first}
            colTitle={t.second}
          />
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

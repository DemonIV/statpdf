"use client";

import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { AlphaChoice, OptionsRow, TextField, type AlphaText } from "@/components/tools/kit/fields";
import { CountGrid, makeGrid, useGridCounts, type GridState } from "@/components/tools/kit/grid";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, magnitudeWord, symbols, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtP, fmtPct, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { chiSquareIndependence, type ChiSquareIndependence as Result } from "@/lib/stats/categorical";
import { magnitudeOfW } from "@/lib/stats/effect";
import { alphaOf, ciText, f2, levelText, type ToolProps } from "./shared";

const TOOL = "chi-square-independence";

const T = {
  tr: {
    rowVar: "Satır değişkeni",
    colVar: "Sütun değişkeni",
    defaults: { row: "Satır", col: "Sütun" },
    example: {
      row: "Cinsiyet",
      col: "Tercih edilen bölüm",
      rows: ["Kadın", "Erkek"],
      cols: ["Sayısal", "Eşit ağırlık", "Sözel"],
      cells: [
        [22, 41, 37],
        [38, 26, 16],
      ],
    },
    crosstab: "Çapraz tablo (gözlenen frekanslar ve satır yüzdeleri)",
    expected: "Beklenen frekanslar ve düzeltilmiş standart artıklar",
    tests: "Ki-kare testleri",
    effects: "Etki büyüklüğü",
    test: "Test",
    value: "Değer",
    pearson: "Pearson ki-kare",
    lr: "Olabilirlik oranı (G²)",
    yates: "Süreklilik düzeltmeli (Yates)",
    fisher: "Fisher kesin testi",
    cramer: "Cramér V",
    phi: "Phi (φ)",
    contingency: "Kontenjans katsayısı",
    oddsRatio: "Odds oranı",
    total: "Toplam",
    residualNote: "Hücrelerde beklenen frekans (E) ve düzeltilmiş standart artık (z) verilmiştir. |z| > 1,96 olan hücreler (vurgulu) beklenenden anlamlı düzeyde sapar.",
    lowExpected: (cells: number, share: string, min: string) =>
      `${cells} hücrede (${share}) beklenen frekans 5'ten küçük; en küçük beklenen frekans ${min}. Ki-kare yaklaşımı güvenilir olmayabilir: 2×2 tablolarda Fisher kesin testini raporlayın, büyük tablolarda kategorileri birleştirmeyi düşünün.`,
    zeroMargin: "Toplamı sıfır olan bir satır ya da sütun var; bu satırı veya sütunu silin.",
    invalid: "Hücrelere sıfır ya da pozitif sayılar girin.",
    nonInteger: "Bazı hücreler tam sayı değil. Ki-kare testi yüzdelerle değil, kişi sayılarıyla yapılmalıdır.",
    figure: "Satır yüzdelerine göre dağılım",
    figureDesc: "Her satır kategorisinde sütun kategorilerinin yüzdesi",
    percent: "Yüzde",
    verdict: (sig: boolean) => (sig ? "İki değişken arasında anlamlı bir ilişki var." : "Değişkenler arasında anlamlı bir ilişki bulunmadı."),
  },
  en: {
    rowVar: "Row variable",
    colVar: "Column variable",
    defaults: { row: "Row", col: "Column" },
    example: {
      row: "Gender",
      col: "Preferred track",
      rows: ["Female", "Male"],
      cols: ["Science", "Mixed", "Humanities"],
      cells: [
        [22, 41, 37],
        [38, 26, 16],
      ],
    },
    crosstab: "Crosstabulation (observed counts and row percentages)",
    expected: "Expected counts and adjusted standardized residuals",
    tests: "Chi-square tests",
    effects: "Effect size",
    test: "Test",
    value: "Value",
    pearson: "Pearson chi-square",
    lr: "Likelihood ratio (G²)",
    yates: "Continuity correction (Yates)",
    fisher: "Fisher's exact test",
    cramer: "Cramér's V",
    phi: "Phi (φ)",
    contingency: "Contingency coefficient",
    oddsRatio: "Odds ratio",
    total: "Total",
    residualNote: "Each cell shows the expected count (E) and the adjusted standardized residual (z). Highlighted cells with |z| > 1.96 deviate significantly from expectation.",
    lowExpected: (cells: number, share: string, min: string) =>
      `${cells} cells (${share}) have an expected count below 5; the smallest is ${min}. The chi-square approximation may be unreliable: report Fisher's exact test for 2×2 tables, and consider merging categories in larger tables.`,
    zeroMargin: "A row or column adds up to zero; remove it.",
    invalid: "Enter zero or positive numbers in the cells.",
    nonInteger: "Some cells are not whole numbers. The chi-square test needs counts of people, not percentages.",
    figure: "Distribution by row percentages",
    figureDesc: "Percentage of each column category within each row category",
    percent: "Percent",
    verdict: (sig: boolean) => (sig ? "There is a significant association between the variables." : "No significant association was found between the variables."),
  },
};

function report(r: Result, vars: [string, string], useFisher: boolean, alpha: number, locale: Locale): ApaText {
  const p = useFisher && r.twoByTwo ? r.twoByTwo.fisher.pTwoSided : r.p;
  const sig = p < alpha;
  const effect = r.twoByTwo ? apa`φ = ${fmtUnit(r.twoByTwo.phi, locale, 2)}` : apa`Cramér${locale === "tr" ? "" : "’s"} ${it("V")} = ${fmtUnit(r.cramersV, locale, 2)}`;
  const chi = apa`χ²(${r.df}, ${it("N")} = ${r.n}) = ${f2(r.chi2, locale)}`;
  const stat = useFisher
    ? apa`${chi}, ${locale === "tr" ? "Fisher kesin testi" : "Fisher's exact test"} ${apaP(p, locale)}, ${effect}`
    : apa`${chi}, ${apaP(p, locale)}, ${effect}`;
  if (locale === "tr") return apa`${vars[0]} ile ${vars[1]} arasında anlamlı bir ilişki ${sig ? "vardır" : "bulunmamıştır"}, ${stat}.`;
  return apa`There was ${sig ? "a significant" : "no significant"} association between ${vars[0]} and ${vars[1]}, ${stat}.`;
}

export default function ChiSquareIndependence({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const blank = () => makeGrid([`${L.rows} 1`, `${L.rows} 2`], [`${L.columns} 1`, `${L.columns} 2`]);
  const [grid, setGrid] = useState<GridState>(blank);
  const [rowVar, setRowVar] = useState(t.defaults.row);
  const [colVar, setColVar] = useState(t.defaults.col);
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const counts = useGridCounts(grid);
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    if (counts.empty) return { kind: "empty" as const };
    if (!counts.table) return { kind: "error" as const, message: t.invalid };
    if (counts.rowTotals.some((v) => v === 0) || counts.colTotals.some((v) => v === 0)) return { kind: "error" as const, message: t.zeroMargin };
    return { kind: "ok" as const, r: chiSquareIndependence(counts.table, 1 - alpha), table: counts.table };
  }, [counts, alpha, t]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([grid, alphaText]) : null);

  const vars: [string, string] = [rowVar.trim() || t.defaults.row, colVar.trim() || t.defaults.col];
  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, table } = analysis;
    const low = r.lowExpectedCells > 0;
    const useFisher = Boolean(r.twoByTwo && low);
    const p = useFisher && r.twoByTwo ? r.twoByTwo.fisher.pTwoSided : r.p;
    const sig = p < alpha;
    const dfLabel = locale === "tr" ? "sd" : "df";
    const effectValue = r.twoByTwo ? Math.abs(r.twoByTwo.phi) : r.cramersV;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <>χ²({r.df})</>, value: f2(r.chi2, locale) },
              { label: <><i>p</i>{useFisher ? " (Fisher)" : ""}</>, value: fmtP(p, locale), mark: sig },
              { label: r.twoByTwo ? "φ" : t.cramer, value: fmtUnit(r.twoByTwo ? r.twoByTwo.phi : r.cramersV, locale, 3), hint: magnitudeWord(magnitudeOfW(effectValue * Math.sqrt(Math.min(r.rows, r.cols) - 1)), locale) },
              { label: <i>N</i>, value: fmtInt(r.n, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(r, vars, useFisher, alpha, locale)} labels={L} toolId={TOOL} />
        {low ? (
          <Notice tone="warn">
            <p>{t.lowExpected(r.lowExpectedCells, fmtPct(r.lowExpectedShare, locale, 0), f2(r.minExpected, locale))}</p>
          </Notice>
        ) : null}
        {counts.nonInteger ? (
          <Notice tone="warn">
            <p>{t.nonInteger}</p>
          </Notice>
        ) : null}
        <ResultTable
          number={1}
          title={t.crosstab}
          labels={L}
          toolId={TOOL}
          head={[`${vars[0]} \\ ${vars[1]}`, ...grid.cols, t.total]}
          rows={[
            ...table.map((row, i) => ({
              cells: [
                grid.rows[i],
                ...row.map((v) => `${fmtInt(v, locale)} (${fmtPct(v / r.rowTotals[i], locale)})`),
                fmtInt(r.rowTotals[i], locale),
              ],
            })),
            { rule: true, cells: [t.total, ...r.colTotals.map((v) => `${fmtInt(v, locale)} (${fmtPct(v / r.n, locale)})`), fmtInt(r.n, locale)] },
          ]}
        />
        <ResultTable
          number={2}
          title={t.expected}
          labels={L}
          toolId={TOOL}
          head={["", ...grid.cols]}
          rows={table.map((row, i) => ({
            highlight: r.residuals[i].some((z) => Math.abs(z) > 1.96),
            cells: [grid.rows[i], ...row.map((_, j) => `E = ${f2(r.expected[i][j], locale)} · z = ${f2(r.residuals[i][j], locale)}`)],
          }))}
          note={t.residualNote}
        />
        <ResultTable
          number={3}
          title={t.tests}
          labels={L}
          toolId={TOOL}
          head={[t.test, t.value, <i key="df">{dfLabel}</i>, <i key="p">p</i>]}
          rows={[
            { highlight: !useFisher, cells: [t.pearson, f2(r.chi2, locale), String(r.df), fmtP(r.p, locale)] },
            { cells: [t.lr, f2(r.likelihoodRatio.g2, locale), String(r.df), fmtP(r.likelihoodRatio.p, locale)] },
            ...(r.twoByTwo
              ? [
                  { cells: [t.yates, f2(r.twoByTwo.yates.chi2, locale), "1", fmtP(r.twoByTwo.yates.p, locale)] },
                  { highlight: useFisher, cells: [t.fisher, "", "", fmtP(r.twoByTwo.fisher.pTwoSided, locale)] },
                ]
              : []),
          ]}
        />
        <ResultTable
          number={4}
          title={t.effects}
          labels={L}
          toolId={TOOL}
          head={["", t.value]}
          rows={[
            { cells: [t.cramer, fmtUnit(r.cramersV, locale, 3)] },
            ...(r.twoByTwo
              ? [
                  { cells: [t.phi, fmtUnit(r.twoByTwo.phi, locale, 3)] },
                  {
                    cells: [
                      `${t.oddsRatio} (${levelText(1 - alpha, locale)} ${symbols(locale).CI})`,
                      `${f2(r.twoByTwo.oddsRatio, locale)} ${ciText(f2(r.twoByTwo.oddsRatioCi[0], locale), f2(r.twoByTwo.oddsRatioCi[1], locale), locale)}`,
                    ],
                  },
                ]
              : []),
            { cells: [t.contingency, fmtUnit(r.contingencyCoefficient, locale, 3)] },
          ]}
        />
        <BarChart
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="chi-square-row-percent"
          locale={locale}
          categories={grid.rows}
          series={grid.cols.map((name, j) => ({ name, values: table.map((row, i) => (row[j] / r.rowTotals[i]) * 100) }))}
          yTitle={t.percent}
          format={(v) => (locale === "tr" ? `%${fmt(v, locale, 1)}` : `${fmt(v, locale, 1)}%`)}
          yMax={100}
        />
      </Results>
    );
  }

  const ex = t.example;
  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setGrid(makeGrid(ex.rows, ex.cols, ex.cells));
        setRowVar(ex.row);
        setColVar(ex.col);
      }}
      onClear={() => {
        setGrid(blank());
        setRowVar(t.defaults.row);
        setColVar(t.defaults.col);
      }}
      input={
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <TextField label={t.rowVar} value={rowVar} onChange={setRowVar} />
            <TextField label={t.colVar} value={colVar} onChange={setColVar} />
          </div>
          <CountGrid state={grid} onChange={setGrid} counts={counts} labels={L} locale={locale} rowTitle={vars[0]} colTitle={vars[1]} />
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

"use client";

import { useMemo, useState, type ClipboardEvent } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { AlphaChoice, Choice, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import { apa, apaP, it, magnitudeWord, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtP, fmtPct, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { parseNumber } from "@/lib/parse";
import { chiSquareGoodness, type ChiSquareGoodness as Result } from "@/lib/stats/categorical";
import { magnitudeOfW } from "@/lib/stats/effect";
import { alphaOf, f2, type ToolProps } from "./shared";

const TOOL = "chi-square-goodness";

interface Row {
  name: string;
  observed: string;
  expected: string;
}

const T = {
  tr: {
    category: "Kategori",
    observed: "Gözlenen frekans",
    expectedShare: "Beklenen oran",
    expectedHint: "Yüzde ya da oran girebilirsiniz (örneğin 30 ya da 0,30); toplamları 1'e ölçeklenir.",
    mode: "Beklenen dağılım",
    equal: "Eşit oranlar",
    custom: "Kendi oranlarım",
    add: "Kategori ekle",
    remove: (n: string) => `${n} kategorisini sil`,
    defaultName: (i: number) => `Kategori ${i}`,
    example: [
      { name: "Otobüs", observed: "48", expected: "30" },
      { name: "Metro", observed: "62", expected: "35" },
      { name: "Bisiklet", observed: "18", expected: "10" },
      { name: "Otomobil", observed: "72", expected: "25" },
    ],
    table: "Gözlenen ve beklenen frekanslar",
    expected: "Beklenen",
    residual: "Standart artık",
    observedPct: "Gözlenen %",
    expectedPct: "Beklenen %",
    total: "Toplam",
    tableNote: "Standart artık = (gözlenen − beklenen) / √beklenen. |artık| > 2 olan kategoriler (vurgulu) beklenenden belirgin biçimde sapar.",
    lowExpected: (min: string) => `En küçük beklenen frekans ${min}; beklenen frekansı 5'ten küçük kategoriler ki-kare yaklaşımını zayıflatır. Kategorileri birleştirmeyi düşünün.`,
    invalid: "Gözlenen frekanslar sıfır ya da pozitif sayı olmalı; en az iki kategori gerekli.",
    invalidExpected: "Kendi oranlarınızı kullanırken her kategori için pozitif bir beklenen oran girin.",
    figure: "Gözlenen ve beklenen frekanslar",
    figureDesc: "Her kategoride gözlenen ve beklenen frekanslar",
    frequency: "Frekans",
    verdict: (sig: boolean) => (sig ? "Gözlenen dağılım beklenenden farklıdır." : "Gözlenen dağılım ile beklenen arasındaki fark tesadüfle açıklanabilir."),
    report: (r: Result, equal: boolean, sig: boolean, locale: Locale): ApaText =>
      apa`Gözlenen frekanslar ${equal ? "eşit dağılımdan" : "beklenen dağılımdan"} anlamlı düzeyde ${sig ? "farklıdır" : "farklı değildir"}, χ²(${r.df}, ${it("N")} = ${r.n}) = ${f2(r.chi2, locale)}, ${apaP(r.p, locale)}, ${it("w")} = ${fmtUnit(r.w, locale, 2)}.`,
  },
  en: {
    category: "Category",
    observed: "Observed count",
    expectedShare: "Expected proportion",
    expectedHint: "Enter percentages or proportions (30 or 0.30); they are rescaled to sum to 1.",
    mode: "Expected distribution",
    equal: "Equal proportions",
    custom: "My own proportions",
    add: "Add category",
    remove: (n: string) => `Remove ${n}`,
    defaultName: (i: number) => `Category ${i}`,
    example: [
      { name: "Bus", observed: "48", expected: "30" },
      { name: "Metro", observed: "62", expected: "35" },
      { name: "Bicycle", observed: "18", expected: "10" },
      { name: "Car", observed: "72", expected: "25" },
    ],
    table: "Observed and expected counts",
    expected: "Expected",
    residual: "Std. residual",
    observedPct: "Observed %",
    expectedPct: "Expected %",
    total: "Total",
    tableNote: "Standardized residual = (observed − expected) / √expected. Highlighted categories with |residual| > 2 deviate clearly from expectation.",
    lowExpected: (min: string) => `The smallest expected count is ${min}; categories expected below 5 weaken the chi-square approximation. Consider merging categories.`,
    invalid: "Observed counts must be zero or positive numbers, with at least two categories.",
    invalidExpected: "With your own proportions, enter a positive expected proportion for every category.",
    figure: "Observed and expected counts",
    figureDesc: "Observed and expected count in each category",
    frequency: "Count",
    verdict: (sig: boolean) => (sig ? "The observed distribution differs from the expected one." : "The difference from the expected distribution could be due to chance."),
    report: (r: Result, equal: boolean, sig: boolean, locale: Locale): ApaText =>
      apa`The observed frequencies ${sig ? "differed" : "did not differ"} significantly from ${equal ? "an equal distribution" : "the expected distribution"}, χ²(${r.df}, ${it("N")} = ${r.n}) = ${f2(r.chi2, locale)}, ${apaP(r.p, locale)}, ${it("w")} = ${fmtUnit(r.w, locale, 2)}.`,
  },
};

export default function ChiSquareGoodness({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const blank = (): Row[] => [1, 2, 3].map((i) => ({ name: t.defaultName(i), observed: "", expected: "" }));
  const [rows, setRows] = useState<Row[]>(blank);
  const [mode, setMode] = useState<"equal" | "custom">("equal");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    if (rows.every((r) => r.observed.trim() === "")) return { kind: "empty" as const };
    const observed = rows.map((r) => (r.observed.trim() === "" ? 0 : parseNumber(r.observed)));
    if (rows.length < 2 || observed.some((v) => !Number.isFinite(v) || v < 0) || observed.every((v) => v === 0))
      return { kind: "error" as const, message: t.invalid };
    let proportions: number[] | undefined;
    if (mode === "custom") {
      proportions = rows.map((r) => parseNumber(r.expected));
      if (proportions.some((v) => !(v > 0))) return { kind: "error" as const, message: t.invalidExpected };
    }
    return { kind: "ok" as const, r: chiSquareGoodness(observed, proportions), observed };
  }, [rows, mode, t]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([rows, mode, alphaText]) : null);

  const setRow = (i: number, patch: Partial<Row>) => setRows((list) => list.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!/[\t\n]/.test(text.trim())) return;
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
    const parsed = lines.map((l) => l.split(/\t|;/).map((c) => c.trim()));
    const body = parsed.filter((cells) => cells.length >= 2 && Number.isFinite(parseNumber(cells[1])));
    if (body.length < 2) return;
    e.preventDefault();
    setRows(body.slice(0, 30).map((cells, i) => ({ name: cells[0] || t.defaultName(i + 1), observed: cells[1], expected: cells[2] ?? "" })));
    if (body.some((cells) => cells[2])) setMode("custom");
  };

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, observed } = analysis;
    const sig = r.p < alpha;
    const names = rows.map((row, i) => row.name.trim() || t.defaultName(i + 1));
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <>χ²({r.df})</>, value: f2(r.chi2, locale) },
              { label: <i>p</i>, value: fmtP(r.p, locale), mark: sig },
              { label: <>Cohen <i>w</i></>, value: fmtUnit(r.w, locale, 3), hint: magnitudeWord(magnitudeOfW(r.w), locale) },
              { label: <i>N</i>, value: fmtInt(r.n, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={t.report(r, mode === "equal", sig, locale)} labels={L} toolId={TOOL} />
        {r.minExpected < 5 ? (
          <Notice tone="warn">
            <p>{t.lowExpected(f2(r.minExpected, locale))}</p>
          </Notice>
        ) : null}
        <ResultTable
          number={1}
          title={t.table}
          labels={L}
          toolId={TOOL}
          head={[t.category, t.observed, t.expected, t.residual, t.observedPct, t.expectedPct]}
          rows={[
            ...names.map((name, i) => ({
              highlight: Math.abs(r.residuals[i]) > 2,
              cells: [name, fmtInt(observed[i], locale), f2(r.expected[i], locale), f2(r.residuals[i], locale), fmtPct(observed[i] / r.n, locale), fmtPct(r.expected[i] / r.n, locale)],
            })),
            { rule: true, cells: [t.total, fmtInt(r.n, locale), fmtInt(r.n, locale), "", fmtPct(1, locale, 0), fmtPct(1, locale, 0)] },
          ]}
          note={t.tableNote}
        />
        <BarChart
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="chi-square-goodness"
          locale={locale}
          categories={names}
          series={[
            { name: t.observed, values: observed },
            { name: t.expected, values: r.expected },
          ]}
          yTitle={t.frequency}
          format={(v) => fmt(v, locale, Number.isInteger(v) ? 0 : 1)}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => setRows(t.example)}
      onClear={() => {
        setRows(blank());
        setMode("equal");
      }}
      toolbar={
        <Choice
          legend={t.mode}
          value={mode}
          onChange={setMode}
          options={[
            { value: "equal", label: t.equal },
            { value: "custom", label: t.custom },
          ]}
        />
      }
      input={
        <>
          <div className="overflow-x-auto">
            <table className="border-separate border-spacing-1 text-sm">
              <thead>
                <tr>
                  <th scope="col" className="px-1 text-left font-medium">{t.category}</th>
                  <th scope="col" className="px-1 text-left font-medium">{t.observed}</th>
                  {mode === "custom" ? <th scope="col" className="px-1 text-left font-medium">{t.expectedShare}</th> : null}
                  <th scope="col" className="sr-only">{L.removeRow}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    <td>
                      <input type="text" className="control w-44" value={row.name} onChange={(e) => setRow(i, { name: e.target.value })} onPaste={onPaste} aria-label={`${t.category} ${i + 1}`} />
                    </td>
                    <td>
                      <input type="text" inputMode="numeric" className="control w-32 text-right tabular-nums" value={row.observed} onChange={(e) => setRow(i, { observed: e.target.value })} onPaste={onPaste} aria-label={`${row.name}: ${t.observed}`} />
                    </td>
                    {mode === "custom" ? (
                      <td>
                        <input type="text" inputMode="decimal" className="control w-32 text-right tabular-nums" value={row.expected} onChange={(e) => setRow(i, { expected: e.target.value })} onPaste={onPaste} aria-label={`${row.name}: ${t.expectedShare}`} />
                      </td>
                    ) : null}
                    <td>
                      {rows.length > 2 ? (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRows((list) => list.filter((_, k) => k !== i))} aria-label={t.remove(row.name)}>
                          <Icon name="close" size={16} />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            className="btn btn-quiet btn-sm mt-2"
            onClick={() => setRows((list) => [...list, { name: t.defaultName(list.length + 1), observed: "", expected: "" }])}
            disabled={rows.length >= 30}
          >
            <Icon name="plus" size={16} />
            {t.add}
          </button>
          <p className="field-hint">{mode === "custom" ? t.expectedHint : L.gridHint}</p>
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

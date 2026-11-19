"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";
import { InteractionPlot } from "@/components/charts/InteractionPlot";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, apaP, it, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { parseNumber } from "@/lib/parse";
import { twoWayAnova, type AnovaEffect, type TwoWayAnova as Result } from "@/lib/stats/anova";
import { f2, type ToolProps } from "./shared";

const TOOL = "two-way-anova";

interface Factorial {
  names: [string, string, string];
  a: string[];
  b: string[];
  y: number[];
  skipped: number;
}

/** Reads three columns: factor A, factor B (text or numbers) and the outcome. */
function parseFactorial(text: string, fallback: [string, string, string]): Factorial {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  const out: Factorial = { names: fallback, a: [], b: [], y: [], skipped: 0 };
  if (lines.length === 0) return out;
  const delimiter = lines.some((l) => l.includes("\t")) ? /\t/ : lines.some((l) => l.includes(";")) ? /;/ : /\s+/;
  const rows = lines.map((l) => l.trim().split(delimiter).map((c) => c.trim()));
  let start = 0;
  if (rows[0].length >= 3 && !Number.isFinite(parseNumber(rows[0][2]))) {
    out.names = [rows[0][0] || fallback[0], rows[0][1] || fallback[1], rows[0][2] || fallback[2]];
    start = 1;
  }
  for (const row of rows.slice(start)) {
    const value = parseNumber(row[2] ?? "");
    if (!row[0] || !row[1] || !Number.isFinite(value)) {
      out.skipped += 1;
      continue;
    }
    out.a.push(row[0]);
    out.b.push(row[1]);
    out.y.push(value);
  }
  return out;
}

const EXAMPLE = {
  tr: { header: "Cinsiyet\tYöntem\tBaşarı", a: ["Kadın", "Erkek"], b: ["Geleneksel", "Etkileşimli"] },
  en: { header: "Gender\tMethod\tScore", a: ["Female", "Male"], b: ["Traditional", "Interactive"] },
};
const EXAMPLE_CELLS = [
  [[62, 66, 59, 64, 68, 61], [78, 82, 75, 80, 84, 77]],
  [[64, 69, 61, 66, 70, 63], [68, 71, 65, 70, 73, 67]],
];

const T = {
  tr: {
    data: "Veriler (faktör A, faktör B, bağımlı değişken)",
    hint: "Üç sütun yapıştırın: birinci faktör, ikinci faktör, puan. Faktör düzeyleri metin ya da sayı olabilir; ilk satır değişken adları olabilir.",
    fallback: ["A", "B", "Puan"] as [string, string, string],
    read: (n: number, skipped: number) => `${n} gözlem okundu${skipped ? ` · ${skipped} satır atlandı` : ""}`,
    cells: "Hücre istatistikleri",
    anova: "İki yönlü varyans analizi (Tip III)",
    source: "Varyans kaynağı",
    error: "Hata",
    total: "Toplam (düzeltilmiş)",
    ss: "KT",
    ms: "KO",
    partial: "kısmi η²",
    note: (r2: string, adj: string, balanced: boolean) =>
      `Tip III kareler toplamı. R² = ${r2}, düzeltilmiş R² = ${adj}.${balanced ? "" : " Hücre büyüklükleri eşit değil; Tip III yöntemi bu durum için uygundur."}`,
    figure: "Hücre ortalamaları (etkileşim grafiği)",
    figureDesc: "Birinci faktör yatay eksende, ikinci faktörün her düzeyi ayrı bir çizgi",
    need: "Her faktörün en az iki düzeyi olmalı ve her hücrede en az bir gözlem bulunmalı.",
    noError: "Hata serbestlik derecesi sıfır: hücrelerde birden fazla gözlem olmalı.",
  },
  en: {
    data: "Data (factor A, factor B, outcome)",
    hint: "Paste three columns: first factor, second factor, score. Factor levels may be text or numbers; the first row may hold the variable names.",
    fallback: ["A", "B", "Score"] as [string, string, string],
    read: (n: number, skipped: number) => `${n} observations read${skipped ? ` · ${skipped} rows skipped` : ""}`,
    cells: "Cell statistics",
    anova: "Two-way analysis of variance (Type III)",
    source: "Source",
    error: "Error",
    total: "Corrected total",
    ss: "SS",
    ms: "MS",
    partial: "partial η²",
    note: (r2: string, adj: string, balanced: boolean) =>
      `Type III sums of squares. R² = ${r2}, adjusted R² = ${adj}.${balanced ? "" : " Cell sizes are unequal; Type III sums of squares suit this case."}`,
    figure: "Cell means (interaction plot)",
    figureDesc: "First factor on the horizontal axis, one line per level of the second factor",
    need: "Each factor needs at least two levels and every cell at least one observation.",
    noError: "The error term has zero degrees of freedom: cells need more than one observation.",
  },
};

function report(r: Result, names: [string, string], alpha: number, locale: Locale): ApaText {
  const dfe = String(r.dfError);
  const stat = (e: AnovaEffect) =>
    apa`${it("F")}(${e.df}, ${dfe}) = ${f2(e.F, locale)}, ${apaP(e.p, locale)}, ${locale === "tr" ? "kısmi" : "partial"} η² = ${fmtUnit(e.partialEtaSquared, locale, 2)}`;
  const s = (e: AnovaEffect) => e.p < alpha;
  if (locale === "tr") {
    return apa`İki yönlü varyans analizi sonuçlarına göre ${names[0]} × ${names[1]} ortak etkisi ${s(r.interaction) ? "anlamlıdır" : "anlamlı değildir"}, ${stat(r.interaction)}. ${names[0]} ana etkisi ${s(r.a) ? "anlamlıdır" : "anlamlı değildir"}, ${stat(r.a)}; ${names[1]} ana etkisi ${s(r.b) ? "anlamlıdır" : "anlamlı değildir"}, ${stat(r.b)}.${s(r.interaction) ? " Ortak etki anlamlı olduğundan ana etkiler hücre ortalamalarıyla birlikte yorumlanmalıdır." : ""}`;
  }
  return apa`A two-way ANOVA showed ${s(r.interaction) ? "a significant" : "no significant"} ${names[0]} × ${names[1]} interaction, ${stat(r.interaction)}. The main effect of ${names[0]} ${s(r.a) ? "was significant" : "was not significant"}, ${stat(r.a)}, and the main effect of ${names[1]} ${s(r.b) ? "was significant" : "was not significant"}, ${stat(r.b)}.${s(r.interaction) ? " Because the interaction was significant, the main effects should be read together with the cell means." : ""}`;
}

export default function TwoWayAnova({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const id = useId();
  const [text, setText] = useState("");
  const deferred = useDeferredValue(text);
  const data = useMemo(() => parseFactorial(deferred, t.fallback), [deferred, t]);
  const alpha = 0.05;

  const analysis = useMemo(() => {
    if (text.trim() === "") return { kind: "empty" as const };
    const levelsA = new Set(data.a);
    const levelsB = new Set(data.b);
    if (levelsA.size < 2 || levelsB.size < 2) return { kind: "error" as const, message: t.need };
    let r: Result;
    try {
      r = twoWayAnova(data.a, data.b, data.y);
    } catch {
      return { kind: "error" as const, message: t.need };
    }
    if (r.cells.flat().some((c) => c.n === 0)) return { kind: "error" as const, message: t.need };
    if (!(r.dfError > 0)) return { kind: "error" as const, message: t.noError };
    if (!(r.msError > 0)) return { kind: "error" as const, message: L.noVariance };
    return { kind: "ok" as const, r };
  }, [text, data, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? text : null);

  const names: [string, string] = [data.names[0], data.names[1]];
  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r } = analysis;
    const dfLabel = locale === "tr" ? "sd" : "df";
    const effectRow = (label: string, e: AnovaEffect) => ({
      highlight: e.p < alpha,
      cells: [label, f2(e.ss, locale), String(e.df), f2(e.ms, locale), f2(e.F, locale), fmtP(e.p, locale), fmtUnit(e.partialEtaSquared, locale, 3)],
    });
    output = (
      <Results>
        <KeyFigures
          items={[
            { label: <>{names[0]} × {names[1]}: <i>F</i></>, value: f2(r.interaction.F, locale), hint: <><i>p</i> = {fmtP(r.interaction.p, locale)}</>, mark: r.interaction.p < alpha },
            { label: <>{names[0]}: <i>F</i></>, value: f2(r.a.F, locale), hint: <><i>p</i> = {fmtP(r.a.p, locale)}</>, mark: r.a.p < alpha },
            { label: <>{names[1]}: <i>F</i></>, value: f2(r.b.F, locale), hint: <><i>p</i> = {fmtP(r.b.p, locale)}</>, mark: r.b.p < alpha },
            { label: "R²", value: fmtUnit(r.rSquared, locale, 3) },
          ]}
        />
        <ApaBox text={report(r, names, alpha, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.cells}
          labels={L}
          toolId={TOOL}
          head={[names[0], names[1], <i key="n">n</i>, <i key="m">{locale === "tr" ? "Ort." : "M"}</i>, <i key="s">{locale === "tr" ? "SS" : "SD"}</i>]}
          rows={r.levelsA.flatMap((la, i) =>
            r.levelsB.map((lb, j) => ({
              rule: j === 0 && i > 0,
              cells: [j === 0 ? la : "", lb, fmtInt(r.cells[i][j].n, locale), f2(r.cells[i][j].mean, locale), Number.isFinite(r.cells[i][j].sd) ? f2(r.cells[i][j].sd, locale) : "—"],
            })),
          )}
        />
        <ResultTable
          number={2}
          title={t.anova}
          labels={L}
          toolId={TOOL}
          head={[t.source, <i key="ss">{t.ss}</i>, <i key="df">{dfLabel}</i>, <i key="ms">{t.ms}</i>, <i key="F">F</i>, <i key="p">p</i>, t.partial]}
          rows={[
            effectRow(names[0], r.a),
            effectRow(names[1], r.b),
            effectRow(`${names[0]} × ${names[1]}`, r.interaction),
            { rule: true, cells: [t.error, f2(r.ssError, locale), String(r.dfError), f2(r.msError, locale), "", "", ""] },
            { cells: [t.total, f2(r.ssTotal, locale), String(r.dfTotal), "", "", "", ""] },
          ]}
          note={t.note(fmtUnit(r.rSquared, locale, 3), fmtUnit(r.adjustedRSquared, locale, 3), r.balanced)}
        />
        <InteractionPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="interaction-plot"
          locale={locale}
          levelsA={r.levelsA}
          levelsB={r.levelsB}
          means={r.cells.map((row) => row.map((c) => c.mean))}
          yTitle={data.names[2]}
          xTitle={names[0]}
        />
      </Results>
    );
  }

  const ex = EXAMPLE[locale];
  return (
    <ToolShell
      labels={L}
      onExample={() =>
        setText(
          [
            ex.header,
            ...EXAMPLE_CELLS.flatMap((row, i) => row.flatMap((cell, j) => cell.map((y) => `${ex.a[i]}\t${ex.b[j]}\t${y}`))),
          ].join("\n"),
        )
      }
      onClear={() => setText("")}
      input={
        <div>
          <label htmlFor={id} className="field-label">
            {t.data}
          </label>
          <textarea
            id={id}
            className="control whitespace-pre"
            rows={10}
            value={text}
            spellCheck={false}
            onChange={(e) => setText(e.target.value)}
            aria-describedby={`${id}-hint`}
          />
          <p id={`${id}-hint`} className="field-hint">
            {text.trim() === "" ? t.hint : t.read(data.y.length, data.skipped)}
          </p>
        </div>
      }
      output={output}
    />
  );
}

"use client";

import { useMemo, useState } from "react";
import { MeansPlot } from "@/components/charts/MeansPlot";
import { AlphaChoice, OptionsRow, TableField, type AlphaText } from "@/components/tools/kit/fields";
import { useTable, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, fmtDf, it, joinApa, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { repeatedMeasuresAnova, type RepeatedMeasuresAnova as Result } from "@/lib/stats/anova";
import { fSf } from "@/lib/stats/distributions";
import { alphaOf, ciText, f2, levelText, PairwiseTable, pairwiseSentence, type ToolProps } from "./shared";

const TOOL = "repeated-measures-anova";

const EXAMPLE_ROWS = [
  [52, 58, 63], [47, 49, 57], [60, 66, 64], [55, 54, 64], [43, 52, 51], [58, 61, 72],
  [50, 59, 57], [62, 63, 75], [45, 48, 58], [53, 61, 60], [57, 56, 68], [49, 57, 59],
];

const T = {
  tr: {
    data: "Veriler (satır = katılımcı, sütun = ölçüm)",
    hint: "Her satır bir katılımcı, her sütun bir ölçüm olsun. İlk satır ölçüm adları olabilir; eksik değerli satırlar çıkarılır.",
    header: "1. hafta\t4. hafta\t8. hafta",
    condition: (j: number) => `Ölçüm ${j}`,
    stats: "Ölçümlere göre tanımlayıcı istatistikler",
    mauchly: "Mauchly küresellik testi",
    effects: "Denekler içi etkilerin testi",
    rows: { sphericity: "Küresellik varsayıldı", gg: "Greenhouse-Geisser", hf: "Huynh-Feldt", lb: "Alt sınır", error: "Hata (küresellik varsayıldı)" },
    epsilon: "ε",
    ss: "KT",
    ms: "KO",
    partial: "kısmi η²",
    mauchlyNote: (useGG: boolean) =>
      useGG
        ? "Mauchly testi anlamlı: küresellik varsayımı sağlanmıyor. Greenhouse-Geisser satırını raporlayın."
        : "Mauchly testi anlamlı değil: küresellik varsayımı sağlanıyor.",
    noMauchly: "Küresellik testi için en az üç ölçüm ve ölçüm sayısından fazla katılımcı gerekir.",
    pairs: "İkili karşılaştırmalar (Bonferroni)",
    pairsNote: "Fark = (I) − (J). p-değerleri Bonferroni yöntemiyle düzeltilmiştir; vurgulu satırlar anlamlıdır.",
    diff: "Fark",
    method: "Bonferroni düzeltmeli ikili karşılaştırmalar",
    figure: "Ölçüm ortalamaları ve güven aralıkları",
    figureDesc: "Her ölçümün ortalaması; çizgi aynı katılımcıların ölçümlerini birleştirir.",
    meanLabel: "Ortalama",
    need: "En az iki ölçüm (sütun) ve en az üç katılımcı (satır) gerekli.",
    verdict: (sig: boolean) => (sig ? "Ölçümler arasında anlamlı fark var." : "Ölçümler arasındaki farklar tesadüfle açıklanabilir."),
  },
  en: {
    data: "Data (row = participant, column = measurement)",
    hint: "One row per participant, one column per measurement. The first row may hold the names; rows with missing values are removed.",
    header: "Week 1\tWeek 4\tWeek 8",
    condition: (j: number) => `Measurement ${j}`,
    stats: "Descriptive statistics by measurement",
    mauchly: "Mauchly's test of sphericity",
    effects: "Tests of within-subjects effects",
    rows: { sphericity: "Sphericity assumed", gg: "Greenhouse-Geisser", hf: "Huynh-Feldt", lb: "Lower bound", error: "Error (sphericity assumed)" },
    epsilon: "ε",
    ss: "SS",
    ms: "MS",
    partial: "partial η²",
    mauchlyNote: (useGG: boolean) =>
      useGG
        ? "Mauchly's test is significant: sphericity is violated. Report the Greenhouse-Geisser row."
        : "Mauchly's test is not significant: sphericity can be assumed.",
    noMauchly: "Testing sphericity needs at least three measurements and more participants than measurements.",
    pairs: "Pairwise comparisons (Bonferroni)",
    pairsNote: "Difference = (I) − (J). p-values are Bonferroni-adjusted; highlighted rows are significant.",
    diff: "Difference",
    method: "Bonferroni-corrected pairwise comparisons",
    figure: "Means of the measurements with confidence intervals",
    figureDesc: "Mean of each measurement; the line joins measurements of the same participants.",
    meanLabel: "Mean",
    need: "At least two measurements (columns) and three participants (rows) are needed.",
    verdict: (sig: boolean) => (sig ? "The measurements differ significantly." : "The differences between the measurements could be due to chance."),
  },
};

function report(r: Result, names: string[], useGG: boolean, alpha: number, locale: Locale): ApaText {
  const p = useGG ? r.pGG : r.p;
  const sig = p < alpha;
  const df1 = useGG ? r.dfConditions * r.epsilonGG : r.dfConditions;
  const df2 = useGG ? r.dfError * r.epsilonGG : r.dfError;
  const partial = locale === "tr" ? "kısmi η²" : "partial η²";
  const stat = apa`${it("F")}(${fmtDf(df1, locale)}, ${fmtDf(df2, locale)}) = ${f2(r.F, locale)}, ${apaP(p, locale)}, ${partial} = ${fmtUnit(r.partialEtaSquared, locale, 2)}`;
  const gg = useGG && r.mauchly
    ? locale === "tr"
      ? apa`Küresellik varsayımı sağlanmadığından (Mauchly ${it("W")} = ${fmtUnit(r.mauchly.W, locale, 2)}, ${apaP(r.mauchly.p, locale)}) Greenhouse-Geisser düzeltmesi uygulanmıştır (ε = ${fmtUnit(r.epsilonGG, locale, 2)}). `
      : apa`Because sphericity was violated (Mauchly's ${it("W")} = ${fmtUnit(r.mauchly.W, locale, 2)}, ${apaP(r.mauchly.p, locale)}), the Greenhouse-Geisser correction was applied (ε = ${fmtUnit(r.epsilonGG, locale, 2)}). `
    : apa``;
  const main =
    locale === "tr"
      ? apa`${gg}Tekrarlı ölçümler varyans analizi sonuçlarına göre ölçümler arasında ${sig ? "anlamlı bir fark vardır" : "anlamlı bir fark bulunmamıştır"}, ${stat}.`
      : apa`${gg}A repeated measures ANOVA showed ${sig ? "a significant difference" : "no significant difference"} between the measurements, ${stat}.`;
  return sig ? joinApa([main, pairwiseSentence(r.pairwise, names, alpha, T[locale].method, locale)]) : main;
}

export default function RepeatedAnova({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [text, setText] = useState("");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const table = useTable(text, true);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo(() => {
    if (text.trim() === "") return { kind: "empty" as const };
    const k = table.columns.length;
    const n = table.rowCount;
    if (k < 2 || n < 3) return { kind: "error" as const, message: t.need };
    const rows = Array.from({ length: n }, (_, i) => table.columns.map((col) => col[i]));
    const r = repeatedMeasuresAnova(rows, level);
    if (!(r.msError > 0)) return { kind: "error" as const, message: L.noVariance };
    const names = table.columns.map((_, j) => table.headers[j]?.trim() || t.condition(j + 1));
    return { kind: "ok" as const, r, names };
  }, [text, table, level, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? `${text}|${alphaText}` : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, names } = analysis;
    const useGG = Boolean(r.mauchly && r.mauchly.p < 0.05);
    const p = useGG ? r.pGG : r.p;
    const sig = p < alpha;
    const lv = levelText(level, locale);
    const dfLabel = locale === "tr" ? "sd" : "df";
    const rowFor = (label: string, eps: number, pValue: number, highlight: boolean) => {
      const df1 = r.dfConditions * eps;
      return {
        highlight,
        cells: [label, f2(r.ssConditions, locale), fmtDf(Number(df1.toFixed(6)), locale), f2(r.ssConditions / df1, locale), f2(r.F, locale), fmtP(pValue, locale), fmtUnit(r.partialEtaSquared, locale, 3)],
      };
    };
    const pLower = fSf(r.F, r.dfConditions * r.epsilonLowerBound, r.dfError * r.epsilonLowerBound);
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              {
                label: (
                  <>
                    <i>F</i>({fmtDf(Number((r.dfConditions * (useGG ? r.epsilonGG : 1)).toFixed(6)), locale)}, {fmtDf(Number((r.dfError * (useGG ? r.epsilonGG : 1)).toFixed(6)), locale)})
                  </>
                ),
                value: f2(r.F, locale),
                hint: useGG ? "Greenhouse-Geisser" : undefined,
              },
              { label: <i>p</i>, value: fmtP(p, locale), mark: sig },
              { label: t.partial, value: fmtUnit(r.partialEtaSquared, locale, 3) },
              { label: "ε (GG)", value: fmtUnit(r.epsilonGG, locale, 3) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(r, names, useGG, alpha, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, <i key="m">{S.M}</i>, <i key="s">{S.SD}</i>, `${lv} ${S.CI}`]}
          rows={r.conditions.map((c, j) => ({
            cells: [names[j], fmtInt(c.n, locale), f2(c.mean, locale), f2(c.sd, locale), ciText(f2(c.ciLower, locale), f2(c.ciUpper, locale), locale)],
          }))}
        />
        {r.mauchly ? (
          <ResultTable
            number={2}
            title={t.mauchly}
            labels={L}
            toolId={TOOL}
            head={[<i key="W">W</i>, "χ²", <i key="df">{dfLabel}</i>, <i key="p">p</i>, "ε (GG)", "ε (HF)", locale === "tr" ? "ε (alt sınır)" : "ε (lower bound)"]}
            rows={[
              {
                cells: [
                  fmtUnit(r.mauchly.W, locale, 3),
                  f2(r.mauchly.chi2, locale),
                  String(r.mauchly.df),
                  fmtP(r.mauchly.p, locale),
                  fmtUnit(r.epsilonGG, locale, 3),
                  fmtUnit(r.epsilonHF, locale, 3),
                  fmtUnit(r.epsilonLowerBound, locale, 3),
                ],
              },
            ]}
            note={t.mauchlyNote(useGG)}
          />
        ) : (
          <Notice>
            <p>{t.noMauchly}</p>
          </Notice>
        )}
        <ResultTable
          number={3}
          title={t.effects}
          labels={L}
          toolId={TOOL}
          head={["", <i key="ss">{t.ss}</i>, <i key="df">{dfLabel}</i>, <i key="ms">{t.ms}</i>, <i key="F">F</i>, <i key="p">p</i>, t.partial]}
          rows={[
            rowFor(t.rows.sphericity, 1, r.p, !useGG),
            rowFor(t.rows.gg, r.epsilonGG, r.pGG, useGG),
            rowFor(t.rows.hf, r.epsilonHF, r.pHF, false),
            rowFor(t.rows.lb, r.epsilonLowerBound, pLower, false),
            { rule: true, cells: [t.rows.error, f2(r.ssError, locale), String(r.dfError), f2(r.msError, locale), "", "", ""] },
          ]}
        />
        {r.pairwise.length > 0 ? (
          <PairwiseTable
            number={4}
            title={t.pairs}
            pairs={r.pairwise}
            names={names}
            alpha={alpha}
            statistic="t"
            labels={L}
            toolId={TOOL}
            locale={locale}
            level={level}
            diffLabel={t.diff}
            note={t.pairsNote}
          />
        ) : null}
        <MeansPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="repeated-measures-anova"
          locale={locale}
          ciLabel={`${lv} ${S.CI}`}
          meanLabel={t.meanLabel}
          connect
          items={r.conditions.map((c, j) => ({ name: names[j], mean: c.mean, lower: c.ciLower, upper: c.ciUpper, n: c.n }))}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => setText([t.header, ...EXAMPLE_ROWS.map((row) => row.join("\t"))].join("\n"))}
      onClear={() => setText("")}
      input={
        <>
          <TableField label={t.data} value={text} onChange={setText} table={table} labels={L} hint={t.hint} />
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

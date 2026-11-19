"use client";

import { useMemo, useState } from "react";
import { BoxPlot } from "@/components/charts/BoxPlot";
import { AlphaChoice, OptionsRow, TableField, type AlphaText } from "@/components/tools/kit/fields";
import { useTable, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, joinApa, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { friedman, type Friedman as Result } from "@/lib/stats/nonparametric";
import { alphaOf, f2, PairwiseTable, pairwiseSentence, type ToolProps } from "./shared";

const TOOL = "friedman";

const EXAMPLE_ROWS = [
  [3, 4, 5], [2, 4, 4], [3, 3, 5], [1, 3, 4], [2, 2, 3], [3, 5, 5],
  [2, 3, 5], [4, 4, 5], [1, 2, 4], [3, 4, 4], [2, 4, 3], [3, 3, 4],
];

const T = {
  tr: {
    data: "Veriler (satır = katılımcı, sütun = ölçüm)",
    hint: "Her satır bir katılımcı, her sütun bir ölçüm ya da koşul olsun. İlk satır adlar olabilir; eksik değerli satırlar çıkarılır.",
    header: "Başlangıç\t3. ay\t6. ay",
    condition: (j: number) => `Ölçüm ${j}`,
    ranks: "Sıra ortalamaları",
    stats: "Friedman testi",
    median: "Medyan",
    meanRank: "Sıra ortalaması",
    pairs: "İkili karşılaştırmalar (Wilcoxon, Bonferroni düzeltmeli)",
    diff: "Sıra ort. farkı",
    pairsNote: "Her çift Wilcoxon işaretli sıralar testiyle karşılaştırılmış, p-değerleri Bonferroni yöntemiyle düzeltilmiştir.",
    method: "Bonferroni düzeltmeli Wilcoxon karşılaştırmaları",
    figure: "Ölçümlerin dağılımı",
    figureDesc: "Her ölçümün kutu grafiği",
    boxNames: { median: "Medyan", mean: "Ortalama", whiskers: "Bıyıklar" },
    need: "En az iki ölçüm (sütun) ve en az iki katılımcı (satır) gerekli.",
    verdict: (sig: boolean) => (sig ? "Ölçümler arasında anlamlı fark var." : "Ölçümler arasındaki farklar tesadüfle açıklanabilir."),
  },
  en: {
    data: "Data (row = participant, column = measurement)",
    hint: "One row per participant, one column per measurement or condition. The first row may hold the names; rows with missing values are removed.",
    header: "Baseline\tMonth 3\tMonth 6",
    condition: (j: number) => `Measurement ${j}`,
    ranks: "Mean ranks",
    stats: "Friedman test",
    median: "Median",
    meanRank: "Mean rank",
    pairs: "Pairwise comparisons (Wilcoxon, Bonferroni-corrected)",
    diff: "Mean rank diff.",
    pairsNote: "Each pair is compared with the Wilcoxon signed-rank test; p-values are Bonferroni-adjusted.",
    method: "Bonferroni-corrected Wilcoxon comparisons",
    figure: "Distribution of the measurements",
    figureDesc: "Box plot of each measurement",
    boxNames: { median: "Median", mean: "Mean", whiskers: "Whiskers" },
    need: "At least two measurements (columns) and two participants (rows) are needed.",
    verdict: (sig: boolean) => (sig ? "The measurements differ significantly." : "The differences between the measurements could be due to chance."),
  },
};

function report(r: Result, names: string[], alpha: number, locale: Locale): ApaText {
  const sig = r.p < alpha;
  const stat = apa`χ²(${r.df}, ${it("N")} = ${r.n}) = ${f2(r.chi2, locale)}, ${apaP(r.p, locale)}, Kendall${locale === "tr" ? " " : "’s "}${it("W")} = ${fmtUnit(r.kendallW, locale, 2)}`;
  const main =
    locale === "tr"
      ? apa`Friedman testine göre ölçümler arasında ${sig ? "anlamlı bir fark vardır" : "anlamlı bir fark bulunmamıştır"}, ${stat}.`
      : apa`A Friedman test showed ${sig ? "a significant difference" : "no significant difference"} between the measurements, ${stat}.`;
  return sig && r.pairwise.length > 0 ? joinApa([main, pairwiseSentence(r.pairwise, names, alpha, T[locale].method, locale)]) : main;
}

export default function Friedman({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [text, setText] = useState("");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const table = useTable(text, true);
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    if (text.trim() === "") return { kind: "empty" as const };
    const k = table.columns.length;
    const n = table.rowCount;
    if (k < 2 || n < 2) return { kind: "error" as const, message: t.need };
    const rows = Array.from({ length: n }, (_, i) => table.columns.map((col) => col[i]));
    const r = friedman(rows);
    if (!Number.isFinite(r.chi2)) return { kind: "error" as const, message: L.noVariance };
    const names = table.columns.map((_, j) => table.headers[j]?.trim() || t.condition(j + 1));
    return { kind: "ok" as const, r, names };
  }, [text, table, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? `${text}|${alphaText}` : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, names } = analysis;
    const sig = r.p < alpha;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <>χ²({r.df})</>, value: f2(r.chi2, locale) },
              { label: <i>p</i>, value: fmtP(r.p, locale), mark: sig },
              { label: <>Kendall <i>W</i></>, value: fmtUnit(r.kendallW, locale, 3) },
              { label: <i>N</i>, value: fmtInt(r.n, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(r, names, alpha, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.ranks}
          labels={L}
          toolId={TOOL}
          head={["", t.median, <i key="m">{S.M}</i>, t.meanRank]}
          rows={r.conditions.map((c, j) => ({ cells: [names[j], f2(c.median, locale), f2(c.mean, locale), f2(c.meanRank, locale)] }))}
        />
        <ResultTable
          number={2}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={[<i key="N">N</i>, "χ²", <i key="df">{locale === "tr" ? "sd" : "df"}</i>, <i key="p">p</i>, <>Kendall <i>W</i></>]}
          rows={[{ cells: [fmtInt(r.n, locale), f2(r.chi2, locale), String(r.df), fmtP(r.p, locale), fmtUnit(r.kendallW, locale, 3)] }]}
        />
        {r.pairwise.length > 0 ? (
          <PairwiseTable
            number={3}
            title={t.pairs}
            pairs={r.pairwise}
            names={names}
            alpha={alpha}
            statistic="z"
            labels={L}
            toolId={TOOL}
            locale={locale}
            level={1 - alpha}
            diffLabel={t.diff}
            note={t.pairsNote}
          />
        ) : null}
        <BoxPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="friedman"
          locale={locale}
          groups={names.map((name, j) => ({ name, values: table.columns[j] }))}
          names={t.boxNames}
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

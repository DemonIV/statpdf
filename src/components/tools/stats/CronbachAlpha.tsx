"use client";

import { useMemo, useState } from "react";
import { TableField } from "@/components/tools/kit/fields";
import { useTable, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, it, type ApaText } from "@/lib/apa";
import { fmtInt, fmtUnit, joinList } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { cronbachAlpha, type CronbachAlpha as Result } from "@/lib/stats/reliability";
import { f2, gauss, seeded, type ToolProps } from "./shared";

const TOOL = "cronbach-alpha";

type Level = "excellent" | "good" | "acceptable" | "questionable" | "poor" | "unacceptable";

function levelOf(alpha: number): Level {
  if (alpha >= 0.9) return "excellent";
  if (alpha >= 0.8) return "good";
  if (alpha >= 0.7) return "acceptable";
  if (alpha >= 0.6) return "questionable";
  if (alpha >= 0.5) return "poor";
  return "unacceptable";
}

/** Eight Likert items for 40 people; item 6 is deliberately weak. */
function exampleData(prefix: string): string {
  const rand = seeded(42);
  const k = 8;
  const header = Array.from({ length: k }, (_, j) => `${prefix}${j + 1}`).join("\t");
  const rows: string[] = [];
  for (let i = 0; i < 40; i += 1) {
    const trait = gauss(rand);
    const items = Array.from({ length: k }, (_, j) => {
      const noise = j === 5 ? 1.6 : 0.75;
      return Math.min(5, Math.max(1, Math.round(3.2 + 0.9 * trait + gauss(rand) * noise)));
    });
    rows.push(items.join("\t"));
  }
  return [header, ...rows].join("\n");
}

const T = {
  tr: {
    data: "Madde puanları (satır = katılımcı, sütun = madde)",
    hint: "Excel'den başlık satırıyla birlikte kopyalayın. Ters maddeleri yapıştırmadan önce ters kodlayın; eksik değerli satırlar çıkarılır.",
    prefix: "M",
    item: (j: number) => `Madde ${j}`,
    alpha: "Cronbach alfa",
    standardized: "Standartlaştırılmış alfa",
    items: "Madde sayısı",
    reliability: "Güvenirlik istatistikleri",
    itemTotal: "Madde-toplam istatistikleri",
    split: "Yarıya bölme güvenirliği",
    meanR: "Maddeler arası ortalama korelasyon",
    scale: "Ölçek ortalaması (SS)",
    meanDel: "Madde silinirse ölçek ortalaması",
    varDel: "Madde silinirse ölçek varyansı",
    rit: "Düzeltilmiş madde-toplam r",
    alphaDel: "Madde silinirse α",
    halves: "İki yarı arasındaki korelasyon",
    spearmanBrown: "Spearman-Brown katsayısı",
    guttman: "Guttman yarıya bölme katsayısı",
    splitNote: "Maddeler sırasıyla ilk yarı ve ikinci yarı olarak ayrılmıştır (SPSS ile aynı).",
    itemNote: "Vurgulu maddelerin düzeltilmiş madde-toplam korelasyonu ,30'un altında ya da silindiklerinde alfa belirgin biçimde yükseliyor.",
    weak: (list: string) => `Gözden geçirilmesi önerilen maddeler: ${list}.`,
    negative: (list: string) => `Negatif madde-toplam korelasyonu: ${list}. Bu maddeler ters kodlanmamış olabilir.`,
    need: "En az iki madde (sütun) ve iki katılımcı (satır) gerekli.",
    levels: {
      excellent: "mükemmel",
      good: "yüksek",
      acceptable: "kabul edilebilir",
      questionable: "sınırda",
      poor: "düşük",
      unacceptable: "kabul edilemez",
    } as Record<Level, string>,
    report: (r: Result, locale: Locale): ApaText =>
      apa`Ölçeğin iç tutarlılık katsayısı Cronbach α = ${fmtUnit(r.alpha, locale, 2)} olarak bulunmuştur (${it("k")} = ${r.k} madde, ${it("n")} = ${r.n}). Bu değer ${T.tr.levels[levelOf(r.alpha)]} düzeyde güvenirliğe işaret etmektedir.`,
  },
  en: {
    data: "Item scores (row = participant, column = item)",
    hint: "Copy from Excel together with the header row. Recode reverse-worded items before pasting; rows with missing values are removed.",
    prefix: "Q",
    item: (j: number) => `Item ${j}`,
    alpha: "Cronbach's alpha",
    standardized: "Standardized alpha",
    items: "Number of items",
    reliability: "Reliability statistics",
    itemTotal: "Item-total statistics",
    split: "Split-half reliability",
    meanR: "Mean inter-item correlation",
    scale: "Scale mean (SD)",
    meanDel: "Scale mean if item deleted",
    varDel: "Scale variance if item deleted",
    rit: "Corrected item-total r",
    alphaDel: "α if item deleted",
    halves: "Correlation between the halves",
    spearmanBrown: "Spearman-Brown coefficient",
    guttman: "Guttman split-half coefficient",
    splitNote: "Items are split in order into a first and a second half (as in SPSS).",
    itemNote: "Highlighted items have a corrected item-total correlation below .30, or alpha rises clearly when they are removed.",
    weak: (list: string) => `Items worth reviewing: ${list}.`,
    negative: (list: string) => `Negative item-total correlation: ${list}. These items may not have been reverse-coded.`,
    need: "At least two items (columns) and two participants (rows) are needed.",
    levels: {
      excellent: "excellent",
      good: "good",
      acceptable: "acceptable",
      questionable: "questionable",
      poor: "poor",
      unacceptable: "unacceptable",
    } as Record<Level, string>,
    report: (r: Result, locale: Locale): ApaText =>
      apa`The scale showed ${T.en.levels[levelOf(r.alpha)]} internal consistency, Cronbach's α = ${fmtUnit(r.alpha, locale, 2)} (${it("k")} = ${r.k} items, ${it("n")} = ${r.n}).`,
  },
};

export default function CronbachAlpha({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [text, setText] = useState("");
  const table = useTable(text, true);

  const analysis = useMemo(() => {
    if (text.trim() === "") return { kind: "empty" as const };
    if (table.columns.length < 2 || table.rowCount < 2) return { kind: "error" as const, message: t.need };
    const names = table.columns.map((_, j) => table.headers[j]?.trim() || t.item(j + 1));
    const r = cronbachAlpha(table.columns, names);
    if (!Number.isFinite(r.alpha)) return { kind: "error" as const, message: L.noVariance };
    return { kind: "ok" as const, r };
  }, [text, table, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? text : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r } = analysis;
    const flagged = r.items.filter((i) => i.correctedItemTotal < 0.3 || i.alphaIfDeleted > r.alpha + 0.01);
    const negative = r.items.filter((i) => i.correctedItemTotal < 0);
    output = (
      <Results>
        <KeyFigures
          items={[
            { label: t.alpha, value: fmtUnit(r.alpha, locale, 3), hint: t.levels[levelOf(r.alpha)], mark: r.alpha >= 0.7 },
            { label: t.standardized, value: fmtUnit(r.standardizedAlpha, locale, 3) },
            { label: t.items, value: fmtInt(r.k, locale) },
            { label: <i>n</i>, value: fmtInt(r.n, locale) },
          ]}
        />
        <ApaBox text={t.report(r, locale)} labels={L} toolId={TOOL} />
        {negative.length > 0 ? (
          <Notice tone="warn">
            <p>{t.negative(joinList(negative.map((i) => i.name), locale))}</p>
          </Notice>
        ) : null}
        {flagged.length > 0 ? (
          <Notice>
            <p>{t.weak(joinList(flagged.map((i) => i.name), locale))}</p>
          </Notice>
        ) : null}
        <ResultTable
          number={1}
          title={t.reliability}
          labels={L}
          toolId={TOOL}
          head={[t.alpha, t.standardized, t.items, <i key="n">n</i>, t.meanR, t.scale]}
          rows={[
            {
              cells: [
                fmtUnit(r.alpha, locale, 3),
                fmtUnit(r.standardizedAlpha, locale, 3),
                fmtInt(r.k, locale),
                fmtInt(r.n, locale),
                fmtUnit(r.meanInterItemCorrelation, locale, 3),
                `${f2(r.scaleMean, locale)} (${f2(r.scaleSd, locale)})`,
              ],
            },
          ]}
        />
        <ResultTable
          number={2}
          title={t.itemTotal}
          labels={L}
          toolId={TOOL}
          head={["", <i key="m">{locale === "tr" ? "Ort." : "M"}</i>, <i key="s">{locale === "tr" ? "SS" : "SD"}</i>, t.meanDel, t.varDel, t.rit, t.alphaDel]}
          rows={r.items.map((i) => ({
            highlight: flagged.includes(i),
            cells: [
              i.name,
              f2(i.mean, locale),
              f2(i.sd, locale),
              f2(i.scaleMeanIfDeleted, locale),
              f2(i.scaleVarianceIfDeleted, locale),
              fmtUnit(i.correctedItemTotal, locale, 3),
              fmtUnit(i.alphaIfDeleted, locale, 3),
            ],
          }))}
          note={flagged.length > 0 ? t.itemNote : undefined}
        />
        {r.splitHalf ? (
          <ResultTable
            number={3}
            title={t.split}
            labels={L}
            toolId={TOOL}
            head={["", locale === "tr" ? "Değer" : "Value"]}
            rows={[
              { cells: [t.halves, fmtUnit(r.splitHalf.correlation, locale, 3)] },
              { cells: [t.spearmanBrown, fmtUnit(r.splitHalf.spearmanBrown, locale, 3)] },
              { cells: [t.guttman, fmtUnit(r.splitHalf.guttman, locale, 3)] },
            ]}
            note={t.splitNote}
          />
        ) : null}
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => setText(exampleData(t.prefix))}
      onClear={() => setText("")}
      input={<TableField label={t.data} value={text} onChange={setText} table={table} labels={L} hint={t.hint} rows={10} />}
      output={output}
    />
  );
}

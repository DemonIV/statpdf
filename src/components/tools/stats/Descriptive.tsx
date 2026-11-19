"use client";

import { useMemo, useState } from "react";
import { BoxPlot } from "@/components/charts/BoxPlot";
import { Histogram } from "@/components/charts/Histogram";
import { Choice, DataField, OptionsRow, TextField } from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, it, symbols, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtPct } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { describe, type Descriptives } from "@/lib/stats/descriptive";
import { ciText, f2, fv, levelText, ToolLink, type ToolProps } from "./shared";

const TOOL = "descriptive-statistics";

const T = {
  tr: {
    data: "Veriler",
    name: "Değişken adı",
    defaultName: "Puan",
    exampleName: "Sınav puanı",
    example:
      "78 85 62 91 74 88 69 95 81 77 73 84 90 66 79 87 72 58 83 76 80 92 70 86 75 68 82 89 71 99",
    level: "Güven aralığı",
    table: "Tanımlayıcı istatistikler",
    stat: "İstatistik",
    value: "Değer",
    se: "Standart hata",
    rows: {
      n: "Geçerli gözlem (n)",
      mean: "Ortalama",
      sem: "Ortalamanın standart hatası",
      ci: (lv: string) => `Ortalama için ${lv} güven aralığı`,
      median: "Medyan",
      mode: "Mod",
      sd: "Standart sapma",
      variance: "Varyans",
      min: "En küçük",
      max: "En büyük",
      range: "Ranj (açıklık)",
      q1: "1. çeyrek (Q1)",
      q3: "3. çeyrek (Q3)",
      iqr: "Çeyrekler açıklığı",
      skew: "Çarpıklık",
      kurt: "Basıklık",
      cv: "Değişim katsayısı",
      geo: "Geometrik ortalama",
      sum: "Toplam",
    },
    noMode: "Yok (her değer bir kez)",
    tableNote: "Standart sapma ve varyans örneklem formülüyle (n − 1) hesaplanmıştır. Çeyrekler Excel ÇEYREK.DHL ile aynı yöntemle bulunur.",
    outliers: (list: string) => `Kutu grafiği ölçütüne göre (1,5 × çeyrekler açıklığı) olası aykırı değerler: ${list}.`,
    shape: "Çarpıklık ya da basıklık ±1 aralığının dışında; dağılım normalden belirgin biçimde sapıyor olabilir.",
    shapeLink: "Normallik testi",
    histogram: "Frekans dağılımı",
    histogramDesc: "Değerlerin histogramı ve normal eğri",
    box: "Kutu grafiği",
    boxDesc: "Medyan, çeyrekler ve aykırı değerler",
    frequency: "Frekans",
    normalCurve: "Normal eğri",
    boxNames: { median: "Medyan", mean: "Ortalama", whiskers: "Bıyıklar" },
    report: (d: Descriptives, name: string, locale: Locale): ApaText => {
      const S = symbols(locale);
      return apa`${name} değişkeni için ortalama ${it(S.M)} = ${f2(d.mean, locale)}, ${it(S.SD)} = ${f2(d.sd, locale)} olarak bulunmuştur (${it("n")} = ${d.n}). Değerler ${fv(d.min, locale)} ile ${fv(d.max, locale)} arasında değişmektedir (${it("Mdn")} = ${f2(d.median, locale)}). Çarpıklık değeri ${f2(d.skewness, locale)}, basıklık değeri ${f2(d.kurtosis, locale)} olarak hesaplanmıştır.`;
    },
  },
  en: {
    data: "Data",
    name: "Variable name",
    defaultName: "Score",
    exampleName: "Exam score",
    example:
      "78 85 62 91 74 88 69 95 81 77 73 84 90 66 79 87 72 58 83 76 80 92 70 86 75 68 82 89 71 99",
    level: "Confidence interval",
    table: "Descriptive statistics",
    stat: "Statistic",
    value: "Value",
    se: "Standard error",
    rows: {
      n: "Valid observations (n)",
      mean: "Mean",
      sem: "Standard error of the mean",
      ci: (lv: string) => `${lv} confidence interval for the mean`,
      median: "Median",
      mode: "Mode",
      sd: "Standard deviation",
      variance: "Variance",
      min: "Minimum",
      max: "Maximum",
      range: "Range",
      q1: "First quartile (Q1)",
      q3: "Third quartile (Q3)",
      iqr: "Interquartile range",
      skew: "Skewness",
      kurt: "Kurtosis",
      cv: "Coefficient of variation",
      geo: "Geometric mean",
      sum: "Sum",
    },
    noMode: "None (every value occurs once)",
    tableNote: "Standard deviation and variance use the sample formula (n − 1). Quartiles match Excel QUARTILE.INC.",
    outliers: (list: string) => `Possible outliers by the box-plot rule (1.5 × interquartile range): ${list}.`,
    shape: "Skewness or kurtosis lies outside ±1; the distribution may depart clearly from normal.",
    shapeLink: "Normality test",
    histogram: "Frequency distribution",
    histogramDesc: "Histogram of the values with the normal curve",
    box: "Box plot",
    boxDesc: "Median, quartiles and outliers",
    frequency: "Frequency",
    normalCurve: "Normal curve",
    boxNames: { median: "Median", mean: "Mean", whiskers: "Whiskers" },
    report: (d: Descriptives, name: string, locale: Locale): ApaText => {
      const S = symbols(locale);
      return apa`The ${name} variable had a mean of ${it(S.M)} = ${f2(d.mean, locale)} (${it(S.SD)} = ${f2(d.sd, locale)}, ${it("n")} = ${d.n}), with values ranging from ${fv(d.min, locale)} to ${fv(d.max, locale)} (${it("Mdn")} = ${f2(d.median, locale)}). Skewness was ${f2(d.skewness, locale)} and kurtosis was ${f2(d.kurtosis, locale)}.`;
    },
  },
};

type Level = "0.90" | "0.95" | "0.99";

export default function Descriptive({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [text, setText] = useState("");
  const [name, setName] = useState(t.defaultName);
  const [levelText_, setLevelText] = useState<Level>("0.95");
  const parsed = useNumbers(text);
  const level = Number(levelText_);

  const analysis = useMemo(() => {
    const n = parsed.values.length;
    if (n === 0) return { kind: "empty" as const };
    if (n < 2) return { kind: "error" as const, message: L.needValues(2) };
    return { kind: "ok" as const, d: describe(parsed.values, level) };
  }, [parsed, level, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? `${text}|${levelText_}` : null);

  const varName = name.trim() || t.defaultName;
  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const d = analysis.d;
    const lv = levelText(level, locale);
    const v = (x: number, digits = 2) => (Number.isFinite(x) ? fmt(x, locale, digits) : "—");
    const modes = d.modes.length === 0 ? t.noMode : d.modes.slice(0, 4).map((m) => v(m)).join(", ") + (d.modes.length > 4 ? " …" : "");
    const r = t.rows;
    const S = symbols(locale);
    output = (
      <Results>
        <KeyFigures
          items={[
            { label: <i>n</i>, value: fmtInt(d.n, locale) },
            { label: r.mean, value: v(d.mean), hint: `${lv} ${S.CI} ${ciText(v(d.ciLower), v(d.ciUpper), locale)}` },
            { label: r.sd, value: v(d.sd) },
            { label: r.median, value: v(d.median), hint: `Q1 = ${v(d.q1)}, Q3 = ${v(d.q3)}` },
          ]}
        />
        <ApaBox text={t.report(d, varName, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.table}
          labels={L}
          toolId={TOOL}
          head={[t.stat, t.value, t.se]}
          rows={[
            { cells: [r.n, fmtInt(d.n, locale), ""] },
            { cells: [r.mean, v(d.mean, 3), v(d.sem, 3)] },
            { cells: [r.ci(lv), ciText(v(d.ciLower, 3), v(d.ciUpper, 3), locale), ""] },
            { cells: [r.median, v(d.median, 3), ""] },
            { cells: [r.mode, modes, ""] },
            { cells: [r.sd, v(d.sd, 3), ""], rule: true },
            { cells: [r.variance, v(d.variance, 3), ""] },
            { cells: [r.cv, Number.isFinite(d.cv) ? fmtPct(d.cv, locale) : "—", ""] },
            { cells: [r.min, v(d.min, 3), ""], rule: true },
            { cells: [r.max, v(d.max, 3), ""] },
            { cells: [r.range, v(d.range, 3), ""] },
            { cells: [r.q1, v(d.q1, 3), ""] },
            { cells: [r.q3, v(d.q3, 3), ""] },
            { cells: [r.iqr, v(d.iqr, 3), ""] },
            { cells: [r.skew, v(d.skewness, 3), v(d.seSkewness, 3)], rule: true },
            { cells: [r.kurt, v(d.kurtosis, 3), v(d.seKurtosis, 3)] },
            { cells: [r.geo, v(d.geometricMean, 3), ""], rule: true },
            { cells: [r.sum, v(d.sum, 3), ""] },
          ]}
          note={t.tableNote}
        />
        {d.outliers.length > 0 ? (
          <Notice tone="warn">
            <p>{t.outliers(d.outliers.slice(0, 12).map((o) => v(o)).join(", ") + (d.outliers.length > 12 ? " …" : ""))}</p>
          </Notice>
        ) : null}
        {Math.abs(d.skewness) > 1 || Math.abs(d.kurtosis) > 1 ? (
          <Notice tone="info">
            <p>
              {t.shape}{" "}
              <ToolLink id="normality-test" locale={locale}>
                {t.shapeLink}
              </ToolLink>
            </p>
          </Notice>
        ) : null}
        <Histogram
          number={1}
          title={t.histogram}
          description={t.histogramDesc}
          labels={L}
          toolId={TOOL}
          fileName="histogram"
          locale={locale}
          values={parsed.values}
          xTitle={varName}
          yTitle={t.frequency}
          normal={d.sd > 0 ? { mean: d.mean, sd: d.sd } : undefined}
          curveLabel={t.normalCurve}
          barsLabel={t.frequency}
        />
        <BoxPlot
          number={2}
          title={t.box}
          description={t.boxDesc}
          labels={L}
          toolId={TOOL}
          fileName="box-plot"
          locale={locale}
          groups={[{ name: varName, values: parsed.values }]}
          yTitle={varName}
          names={t.boxNames}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setText(t.example);
        setName(t.exampleName);
      }}
      onClear={() => {
        setText("");
        setName(t.defaultName);
      }}
      input={
        <>
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <DataField label={t.data} value={text} onChange={setText} parsed={parsed} labels={L} rows={8} />
            <TextField label={t.name} value={name} onChange={setName} />
          </div>
          <OptionsRow>
            <Choice
              legend={t.level}
              value={levelText_}
              onChange={setLevelText}
              options={(["0.90", "0.95", "0.99"] as const).map((x) => ({ value: x, label: levelText(Number(x), locale) }))}
            />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

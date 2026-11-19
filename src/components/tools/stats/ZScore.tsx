"use client";

import { useMemo, useState } from "react";
import { DensityPlot } from "@/components/charts/DensityPlot";
import { Choice, DataField, NumberField } from "@/components/tools/kit/fields";
import { useNumber, useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, it, symbols } from "@/lib/apa";
import { fmt, fmtInt, fmtPct } from "@/lib/format";
import { mean as meanOf, sd as sdOf } from "@/lib/stats/descriptive";
import { normalCdf, normalPdf, normalSf } from "@/lib/stats/distributions";
import { f2, fv, type ToolProps } from "./shared";

const TOOL = "z-score";
const MAX_ROWS = 500;

type Mode = "toZ" | "toRaw" | "dataset";

const T = {
  tr: {
    modes: { toZ: "Ham puan → z", toRaw: "z → ham puan", dataset: "Veri seti" },
    mode: "Hesaplama",
    raw: "Ham puan (x)",
    z: "z-puanı",
    mean: "Ortalama (μ)",
    sd: "Standart sapma (σ)",
    data: "Veriler",
    percentile: "Yüzdelik sıra",
    above: "Üst kuyruk P(Z > z)",
    tScore: "T-puanı",
    rawValue: "Ham puan",
    sdError: "Pozitif bir standart sapma girin.",
    table: "Standart puanlar",
    tableNote: (m: string, s: string) => `z = (x − Ort.) / SS; T = 50 + 10z. Ortalama = ${m}, standart sapma (n − 1) = ${s}.`,
    truncated: (n: number) => ` İlk ${n} satır gösteriliyor.`,
    curve: "Standart normal dağılımda z-puanının yeri",
    curveDesc: "Taralı alan, z-puanının altındaki olasılığı (yüzdelik sırayı) gösterir.",
    density: "Yoğunluk",
    cumulative: "P(Z ≤ z)",
    example: { x: "85", mean: "70", sd: "10", z: "1,5", data: "62 70 74 81 85 66 90 77 73 79 88 58 69 83 75" },
  },
  en: {
    modes: { toZ: "Raw score → z", toRaw: "z → raw score", dataset: "Data set" },
    mode: "Calculate",
    raw: "Raw score (x)",
    z: "z-score",
    mean: "Mean (μ)",
    sd: "Standard deviation (σ)",
    data: "Data",
    percentile: "Percentile rank",
    above: "Upper tail P(Z > z)",
    tScore: "T score",
    rawValue: "Raw score",
    sdError: "Enter a positive standard deviation.",
    table: "Standard scores",
    tableNote: (m: string, s: string) => `z = (x − M) / SD; T = 50 + 10z. Mean = ${m}, standard deviation (n − 1) = ${s}.`,
    truncated: (n: number) => ` The first ${n} rows are shown.`,
    curve: "Position of the z-score in the standard normal distribution",
    curveDesc: "The shaded area is the probability below the z-score (its percentile rank).",
    density: "Density",
    cumulative: "P(Z ≤ z)",
    example: { x: "85", mean: "70", sd: "10", z: "1.5", data: "62 70 74 81 85 66 90 77 73 79 88 58 69 83 75" },
  },
};

export default function ZScore({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [mode, setMode] = useState<Mode>("toZ");
  const [xText, setXText] = useState("");
  const [zText, setZText] = useState("");
  const [meanText, setMeanText] = useState("");
  const [sdText, setSdText] = useState("");
  const [data, setData] = useState("");
  const x = useNumber(xText);
  const zIn = useNumber(zText);
  const mu = useNumber(meanText);
  const sigma = useNumber(sdText);
  const parsed = useNumbers(data);

  const result = useMemo(() => {
    if (mode === "dataset") {
      const v = parsed.values;
      if (v.length === 0) return null;
      if (v.length < 2) return { kind: "error" as const, message: L.needValues(2) };
      const m = meanOf(v);
      const s = sdOf(v);
      if (!(s > 0)) return { kind: "error" as const, message: L.noVariance };
      return { kind: "dataset" as const, rows: v.map((val) => ({ x: val, z: (val - m) / s })), m, s };
    }
    if (!Number.isFinite(mu) || !(sigma > 0)) return null;
    if (mode === "toZ") {
      if (!Number.isFinite(x)) return null;
      return { kind: "single" as const, z: (x - mu) / sigma, x };
    }
    if (!Number.isFinite(zIn)) return null;
    return { kind: "single" as const, z: zIn, x: mu + zIn * sigma };
  }, [mode, parsed, mu, sigma, x, zIn, L]);

  useTrackResult(TOOL, result && result.kind !== "error" ? JSON.stringify([mode, xText, zText, meanText, sdText, data]) : null);

  const sdError = sdText.trim() !== "" && !(sigma > 0) ? t.sdError : null;

  let output = null;
  if (result?.kind === "error") output = <Notice tone="error">{result.message}</Notice>;
  else if (result?.kind === "dataset") {
    const { rows, m, s } = result;
    output = (
      <Results>
        <ResultTable
          number={1}
          title={t.table}
          labels={L}
          toolId={TOOL}
          head={["#", <i key="x">x</i>, <i key="z">z</i>, <i key="T">T</i>, t.percentile]}
          rows={rows.slice(0, MAX_ROWS).map((r, i) => ({
            cells: [String(i + 1), fmt(r.x, locale, 2), f2(r.z, locale), fmt(50 + 10 * r.z, locale, 1), fmtPct(normalCdf(r.z), locale)],
          }))}
          note={t.tableNote(f2(m, locale), f2(s, locale)) + (rows.length > MAX_ROWS ? t.truncated(MAX_ROWS) : "")}
        />
        <p className="text-sm text-ink-3">
          <i>n</i> = {fmtInt(rows.length, locale)}
        </p>
      </Results>
    );
  } else if (result?.kind === "single") {
    const { z, x: rawX } = result;
    const pct = normalCdf(z);
    output = (
      <Results>
        <KeyFigures
          items={[
            { label: t.z, value: f2(z, locale) },
            ...(mode === "toRaw" ? [{ label: t.rawValue, value: f2(rawX, locale) }] : []),
            { label: t.percentile, value: fmtPct(pct, locale) },
            { label: t.above, value: fmt(normalSf(z), locale, 4) },
            { label: t.tScore, value: fmt(50 + 10 * z, locale, 1) },
          ]}
        />
        <ApaBox
          text={
            locale === "tr"
              ? mode === "toZ"
                ? apa`Ham puan (${it("x")} = ${fv(rawX, locale)}), ortalaması ${it(S.M)} = ${fv(mu, locale)} ve standart sapması ${it(S.SD)} = ${fv(sigma, locale)} olan dağılımda ${it("z")} = ${f2(z, locale)} değerine karşılık gelmektedir; bu puanın yüzdelik sırası ${fmtPct(pct, locale)} olarak bulunur.`
                : apa`${it("z")} = ${f2(z, locale)} değeri, ortalaması ${it(S.M)} = ${fv(mu, locale)} ve standart sapması ${it(S.SD)} = ${fv(sigma, locale)} olan dağılımda ${it("x")} = ${f2(rawX, locale)} ham puanına karşılık gelmektedir (yüzdelik sıra ${fmtPct(pct, locale)}).`
              : mode === "toZ"
                ? apa`A raw score of ${it("x")} = ${fv(rawX, locale)} in a distribution with ${it(S.M)} = ${fv(mu, locale)} and ${it(S.SD)} = ${fv(sigma, locale)} corresponds to ${it("z")} = ${f2(z, locale)}, a percentile rank of ${fmtPct(pct, locale)}.`
                : apa`A score of ${it("z")} = ${f2(z, locale)} corresponds to a raw score of ${it("x")} = ${f2(rawX, locale)} when ${it(S.M)} = ${fv(mu, locale)} and ${it(S.SD)} = ${fv(sigma, locale)} (percentile rank ${fmtPct(pct, locale)}).`
          }
          labels={L}
          toolId={TOOL}
        />
        <DensityPlot
          kind="continuous"
          number={1}
          title={t.curve}
          description={t.curveDesc}
          labels={L}
          toolId={TOOL}
          fileName="z-score"
          locale={locale}
          pdf={normalPdf}
          cdf={normalCdf}
          domain={[-4, 4]}
          shade={[[-4, Math.max(-4, Math.min(4, z))]]}
          markers={[{ x: Math.max(-4, Math.min(4, z)), label: `z = ${f2(z, locale)}` }]}
          names={{ density: t.density, cumulative: t.cumulative }}
          xTitle="z"
        />
      </Results>
    );
  }

  const ex = t.example;
  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setXText(ex.x);
        setZText(ex.z);
        setMeanText(ex.mean);
        setSdText(ex.sd);
        setData(ex.data);
      }}
      onClear={() => {
        setXText("");
        setZText("");
        setMeanText("");
        setSdText("");
        setData("");
      }}
      toolbar={
        <Choice
          legend={t.mode}
          value={mode}
          onChange={setMode}
          options={(["toZ", "toRaw", "dataset"] as const).map((m) => ({ value: m, label: t.modes[m] }))}
        />
      }
      input={
        mode === "dataset" ? (
          <DataField label={t.data} value={data} onChange={setData} parsed={parsed} labels={L} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {mode === "toZ" ? (
              <NumberField label={t.raw} value={xText} onChange={setXText} />
            ) : (
              <NumberField label={t.z} value={zText} onChange={setZText} />
            )}
            <NumberField label={t.mean} value={meanText} onChange={setMeanText} />
            <NumberField label={t.sd} value={sdText} onChange={setSdText} error={sdError} />
          </div>
        )
      }
      output={output}
    />
  );
}

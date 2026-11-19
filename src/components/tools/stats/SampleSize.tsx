"use client";

import { useMemo, useState } from "react";
import { Choice, NumberField } from "@/components/tools/kit/fields";
import { useNumber, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, it, type ApaText } from "@/lib/apa";
import { fmt, fmtInt, fmtPct, fmtUnit } from "@/lib/format";
import { normalInv } from "@/lib/stats/distributions";
import { sampleSizeMean, sampleSizeProportion } from "@/lib/stats/power";
import { fv, levelText, type ToolProps } from "./shared";

const TOOL = "sample-size";

type Mode = "proportion" | "mean";
type Conf = "0.90" | "0.95" | "0.99";

interface Sentence {
  conf: string;
  margin: string;
  p?: string;
  sigma?: string;
  N?: string;
  n: number;
  contact?: number;
  rate?: string;
}

/** "5", "5%" and "0,05" all mean 5 %. */
const asShare = (v: number) => (v >= 1 ? v / 100 : v);

const T = {
  tr: {
    mode: "Kestirilecek değer",
    modes: { proportion: "Oran (anket)", mean: "Ortalama" },
    population: "Evren büyüklüğü (N)",
    populationHint: "Bilinmiyorsa ya da çok büyükse boş bırakın.",
    confidence: "Güven düzeyi",
    margin: "Hata payı (%)",
    marginMean: "Hata payı (ölçüm biriminde)",
    p: "Beklenen oran",
    pHint: "Bilinmiyorsa 0,50 (en büyük örneklemi verir).",
    sigma: "Beklenen standart sapma (σ)",
    response: "Beklenen yanıt oranı (%)",
    responseHint: "Boş bırakılırsa %100 kabul edilir.",
    required: "Gerekli örneklem (n)",
    infinite: "Sonsuz evren için n₀",
    yamane: "Yamane formülü",
    contact: "Ulaşılması gereken kişi",
    steps: "Hesaplama adımları",
    grid: "Farklı hata payları ve güven düzeyleri için örneklem büyüklüğü",
    step: "Adım",
    formula: "Formül",
    result: "Sonuç",
    zLabel: "Güven düzeyine karşılık gelen z",
    cochran: "Cochran formülü (sonsuz evren)",
    fpc: "Sonlu evren düzeltmesi",
    gridNote: (p: string, N: string) => `Beklenen oran ${p}${N ? `, evren ${N}` : ", sonsuz evren"}. Değerler yukarı yuvarlanmıştır.`,
    invalid: "Hata payı ve beklenen oran 0 ile 100 (ya da 0 ile 1) arasında olmalı.",
    invalidMean: "Hata payı ve standart sapma pozitif olmalı.",
    sentence: (s: Sentence): ApaText =>
      apa`Örneklem büyüklüğü ${s.conf} güven düzeyi ve ${s.margin} hata payı${s.p ? apa`, beklenen oran ${it("p")} = ${s.p}` : ""}${s.sigma ? apa`, beklenen standart sapma σ = ${s.sigma}` : ""} varsayımıyla ${s.p ? "Cochran formülü" : "ortalama için örneklem formülü"} kullanılarak hesaplanmıştır. ${s.N ? apa`${it("N")} = ${s.N} olan evren için` : "Evren büyüklüğü bilinmediğinden"} en az ${s.n} katılımcı gerekmektedir${s.contact && s.rate ? apa`; ${s.rate} yanıt oranı beklendiğinden ${s.contact} kişiye ulaşılması planlanmıştır` : ""}.`,
    exampleN: "2000",
  },
  en: {
    mode: "Estimate",
    modes: { proportion: "Proportion (survey)", mean: "Mean" },
    population: "Population size (N)",
    populationHint: "Leave empty if unknown or very large.",
    confidence: "Confidence level",
    margin: "Margin of error (%)",
    marginMean: "Margin of error (in measurement units)",
    p: "Expected proportion",
    pHint: "Use 0.50 if unknown (it gives the largest sample).",
    sigma: "Expected standard deviation (σ)",
    response: "Expected response rate (%)",
    responseHint: "Empty means 100%.",
    required: "Required sample (n)",
    infinite: "n₀ for an infinite population",
    yamane: "Yamane's formula",
    contact: "People to contact",
    steps: "Calculation steps",
    grid: "Sample size for other margins of error and confidence levels",
    step: "Step",
    formula: "Formula",
    result: "Result",
    zLabel: "z for the confidence level",
    cochran: "Cochran's formula (infinite population)",
    fpc: "Finite population correction",
    gridNote: (p: string, N: string) => `Expected proportion ${p}${N ? `, population ${N}` : ", infinite population"}. Values are rounded up.`,
    invalid: "The margin of error and the expected proportion must lie between 0 and 100 (or 0 and 1).",
    invalidMean: "The margin of error and the standard deviation must be positive.",
    sentence: (s: Sentence): ApaText =>
      apa`Sample size was calculated ${s.p ? "with Cochran's formula" : "with the formula for estimating a mean"} for a ${s.conf} confidence level and a ${s.margin} margin of error${s.p ? apa`, assuming an expected proportion of ${it("p")} = ${s.p}` : ""}${s.sigma ? apa`, assuming a standard deviation of σ = ${s.sigma}` : ""}. ${s.N ? apa`For a population of ${it("N")} = ${s.N}, at least` : "With the population size unknown, at least"} ${s.n} participants are required${s.contact && s.rate ? apa`; with an expected response rate of ${s.rate}, ${s.contact} people should be contacted` : ""}.`,
    exampleN: "2000",
  },
};

export default function SampleSize({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [mode, setMode] = useState<Mode>("proportion");
  const [nText, setNText] = useState("");
  const [conf, setConf] = useState<Conf>("0.95");
  const [marginText, setMarginText] = useState("5");
  const [pText, setPText] = useState(locale === "tr" ? "0,50" : "0.50");
  const [sigmaText, setSigmaText] = useState("");
  const [marginMeanText, setMarginMeanText] = useState("");
  const [rateText, setRateText] = useState("");
  const N = useNumber(nText);
  const marginRaw = useNumber(marginText);
  const pRaw = useNumber(pText);
  const sigma = useNumber(sigmaText);
  const marginMean = useNumber(marginMeanText);
  const rateRaw = useNumber(rateText);
  const confidence = Number(conf);
  const population = Number.isFinite(N) && N > 0 ? N : undefined;
  const rate = Number.isFinite(rateRaw) && rateRaw > 0 ? asShare(rateRaw) : 1;

  const analysis = useMemo(() => {
    if (mode === "proportion") {
      const margin = asShare(marginRaw);
      const p = asShare(pRaw);
      if (!Number.isFinite(margin) || !Number.isFinite(p)) return { kind: "empty" as const };
      if (!(margin > 0 && margin < 1) || !(p > 0 && p < 1)) return { kind: "error" as const, message: t.invalid };
      return { kind: "proportion" as const, margin, p, r: sampleSizeProportion(confidence, margin, p, population) };
    }
    if (!Number.isFinite(sigma) || !Number.isFinite(marginMean)) return { kind: "empty" as const };
    if (!(sigma > 0) || !(marginMean > 0)) return { kind: "error" as const, message: t.invalidMean };
    return { kind: "mean" as const, r: sampleSizeMean(confidence, marginMean, sigma, population) };
  }, [mode, marginRaw, pRaw, sigma, marginMean, confidence, population, t]);

  // The defaults already give a result; count only calculations the visitor asked for.
  const untouched =
    mode === "proportion" && nText === "" && conf === "0.95" && marginText === "5" && /^0[.,]50?$/.test(pText) && rateText === "";
  useTrackResult(
    TOOL,
    !untouched && (analysis.kind === "proportion" || analysis.kind === "mean")
      ? JSON.stringify([mode, nText, conf, marginText, pText, sigmaText, marginMeanText, rateText])
      : null,
  );

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "proportion" || analysis.kind === "mean") {
    const { r } = analysis;
    const n = Math.ceil(r.n - 1e-9);
    const n0 = Math.ceil(r.n0 - 1e-9);
    const contact = Math.ceil(n / rate - 1e-9);
    const z = normalInv(1 - (1 - confidence) / 2);
    const conf_ = levelText(confidence, locale);
    const marginLabel = analysis.kind === "proportion" ? fmtPct(analysis.margin, locale, Number.isInteger(analysis.margin * 100) ? 0 : 1) : `±${fv(marginMean, locale)}`;
    const pLabel = analysis.kind === "proportion" ? fmtUnit(analysis.p, locale, 2) : undefined;
    const NLabel = population ? fmtInt(population, locale) : undefined;
    const v = (x: number) => fmt(x, locale, 2);
    const steps = analysis.kind === "proportion"
      ? [
          { cells: [`1. ${t.zLabel}`, `z = ${v(z)}`, v(z)] },
          { cells: [`2. ${t.cochran}`, `n₀ = z² · p(1 − p) / e² = ${v(z)}² · ${v(analysis.p)} · ${v(1 - analysis.p)} / ${fmt(analysis.margin, locale, 3)}²`, v(r.n0)] },
          ...(population ? [{ cells: [`3. ${t.fpc}`, `n = n₀ / (1 + (n₀ − 1) / N) = ${v(r.n0)} / (1 + ${v(r.n0 - 1)} / ${fmtInt(population, locale)})`, v(r.n)] }] : []),
          ...(population && r.yamane !== null ? [{ cells: [`4. ${t.yamane}`, `n = N / (1 + N · e²)`, v(r.yamane)] }] : []),
        ]
      : [
          { cells: [`1. ${t.zLabel}`, `z = ${v(z)}`, v(z)] },
          { cells: [`2. n₀`, `n₀ = (z · σ / e)² = (${v(z)} · ${fv(sigma, locale)} / ${fv(marginMean, locale)})²`, v(r.n0)] },
          ...(population ? [{ cells: [`3. ${t.fpc}`, `n = n₀ / (1 + (n₀ − 1) / N)`, v(r.n)] }] : []),
        ];
    const margins = [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1];
    const levels = [0.9, 0.95, 0.99];
    output = (
      <Results>
        <KeyFigures
          items={[
            { label: t.required, value: fmtInt(n, locale), mark: true },
            { label: t.infinite, value: fmtInt(n0, locale) },
            ...(r.yamane !== null ? [{ label: t.yamane, value: fmtInt(Math.ceil(r.yamane - 1e-9), locale) }] : []),
            ...(rate < 1 ? [{ label: t.contact, value: fmtInt(contact, locale), hint: fmtPct(rate, locale, 0) }] : []),
          ]}
        />
        <ApaBox
          text={t.sentence({
            conf: conf_,
            margin: marginLabel,
            p: pLabel,
            sigma: analysis.kind === "mean" ? fv(sigma, locale) : undefined,
            N: NLabel,
            n,
            contact: rate < 1 ? contact : undefined,
            rate: rate < 1 ? fmtPct(rate, locale, 0) : undefined,
          })}
          labels={L}
          toolId={TOOL}
        />
        <ResultTable number={1} title={t.steps} labels={L} toolId={TOOL} head={[t.step, t.formula, t.result]} rows={steps} />
        {analysis.kind === "proportion" ? (
          <ResultTable
            number={2}
            title={t.grid}
            labels={L}
            toolId={TOOL}
            head={[locale === "tr" ? "Hata payı" : "Margin", ...levels.map((l) => levelText(l, locale))]}
            rows={margins.map((e) => ({
              highlight: Math.abs(e - analysis.margin) < 1e-9,
              cells: [fmtPct(e, locale, 0), ...levels.map((l) => fmtInt(Math.ceil(sampleSizeProportion(l, e, analysis.p, population).n - 1e-9), locale))],
            }))}
            note={t.gridNote(fmt(analysis.p, locale, 2), NLabel ?? "")}
          />
        ) : null}
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setNText(t.exampleN);
        setMarginText("5");
        setPText(locale === "tr" ? "0,50" : "0.50");
        setSigmaText("12");
        setMarginMeanText("2");
        setRateText("70");
      }}
      onClear={() => {
        setNText("");
        setMarginText("5");
        setPText(locale === "tr" ? "0,50" : "0.50");
        setSigmaText("");
        setMarginMeanText("");
        setRateText("");
      }}
      toolbar={<Choice legend={t.mode} value={mode} onChange={setMode} options={(["proportion", "mean"] as const).map((m) => ({ value: m, label: t.modes[m] }))} />}
      input={
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField label={t.population} value={nText} onChange={setNText} hint={t.populationHint} />
          <Choice
            legend={t.confidence}
            value={conf}
            onChange={setConf}
            options={(["0.90", "0.95", "0.99"] as const).map((c) => ({ value: c, label: levelText(Number(c), locale) }))}
          />
          {mode === "proportion" ? (
            <>
              <NumberField label={t.margin} value={marginText} onChange={setMarginText} suffix="%" />
              <NumberField label={t.p} value={pText} onChange={setPText} hint={t.pHint} />
            </>
          ) : (
            <>
              <NumberField label={t.marginMean} value={marginMeanText} onChange={setMarginMeanText} />
              <NumberField label={t.sigma} value={sigmaText} onChange={setSigmaText} />
            </>
          )}
          <NumberField label={t.response} value={rateText} onChange={setRateText} hint={t.responseHint} suffix="%" />
        </div>
      }
      output={output}
    />
  );
}

"use client";

import { useMemo, useState } from "react";
import { MeansPlot } from "@/components/charts/MeansPlot";
import {
  AlphaChoice,
  AlternativeChoice,
  Choice,
  NumberField,
  OptionsRow,
  TextField,
  type AlphaText,
} from "@/components/tools/kit/fields";
import { useNumber, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCiUnit, apaP, it, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtPct, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import {
  oneProportionTest,
  twoProportionTest,
  wilsonInterval,
  type OneProportion,
  type TwoProportions,
} from "@/lib/stats/categorical";
import type { Alternative } from "@/lib/stats/ttests";
import { alphaOf, cap, ciText, f2, groupIn, levelText, type ToolProps } from "./shared";

const TOOL = "proportion-test";

type Mode = "one" | "two";

const T = {
  tr: {
    modes: { one: "Tek oran", two: "İki oran" },
    mode: "Test",
    events: "Olay sayısı (x)",
    total: "Toplam gözlem (n)",
    p0: "Beklenen oran (p₀)",
    p0Hint: "0 ile 1 arasında; %50 için 0,50 yazın.",
    names: ["Deney", "Kontrol"] as [string, string],
    oneTable: "Tek oran testi",
    ciTable: "Oran için güven aralıkları",
    groupsTable: "Grup oranları",
    twoTable: "İki oran z testi",
    method: "Yöntem",
    lower: "Alt sınır",
    upper: "Üst sınır",
    wilson: "Wilson (önerilen)",
    wald: "Wald",
    exact: "Clopper-Pearson (kesin)",
    pz: "p (z testi)",
    pExact: "p (kesin binom)",
    diff: "Fark (p₁ − p₂)",
    rr: "Risk oranı",
    or: "Odds oranı",
    proportion: "Oran",
    figure: "Oranlar ve Wilson güven aralıkları",
    figureDesc: "Gözlenen oranlar ve güven aralıkları",
    exactNote: "Beklenen olay sayısı küçük (n·p₀ < 10 ya da n·(1 − p₀) < 10); kesin binom testinin p-değerini raporlayın.",
    invalid: "Olay sayısı ve toplam gözlem sıfır ya da pozitif tam sayı olmalı ve olay sayısı toplamı aşmamalı.",
    p0Invalid: "Beklenen oran 0 ile 1 arasında olmalı.",
    exampleOne: { x: "31", n: "50", p0: "0,50" },
    exampleTwo: { x1: "31", n1: "50", x2: "19", n2: "50" },
    altOne: ["p ≠ p₀", "p < p₀", "p > p₀"] as [string, string, string],
    altTwo: ["p₁ ≠ p₂", "p₁ < p₂", "p₁ > p₂"] as [string, string, string],
    verdictOne: (sig: boolean) => (sig ? "Gözlenen oran beklenen orandan farklıdır." : "Gözlenen oran ile beklenen oran arasındaki fark tesadüfle açıklanabilir."),
    verdictTwo: (sig: boolean) => (sig ? "İki grubun oranları farklıdır." : "Oranlar arasındaki fark tesadüfle açıklanabilir."),
  },
  en: {
    modes: { one: "One proportion", two: "Two proportions" },
    mode: "Test",
    events: "Events (x)",
    total: "Total (n)",
    p0: "Expected proportion (p₀)",
    p0Hint: "Between 0 and 1; enter 0.50 for 50%.",
    names: ["Treatment", "Control"] as [string, string],
    oneTable: "One-proportion test",
    ciTable: "Confidence intervals for the proportion",
    groupsTable: "Group proportions",
    twoTable: "Two-proportion z-test",
    method: "Method",
    lower: "Lower",
    upper: "Upper",
    wilson: "Wilson (recommended)",
    wald: "Wald",
    exact: "Clopper-Pearson (exact)",
    pz: "p (z-test)",
    pExact: "p (exact binomial)",
    diff: "Difference (p₁ − p₂)",
    rr: "Risk ratio",
    or: "Odds ratio",
    proportion: "Proportion",
    figure: "Proportions with Wilson confidence intervals",
    figureDesc: "Observed proportions and their confidence intervals",
    exactNote: "Few expected events (n·p₀ < 10 or n·(1 − p₀) < 10); report the p-value of the exact binomial test.",
    invalid: "Events and total must be zero or positive whole numbers, and events cannot exceed the total.",
    p0Invalid: "The expected proportion must lie between 0 and 1.",
    exampleOne: { x: "31", n: "50", p0: "0.50" },
    exampleTwo: { x1: "31", n1: "50", x2: "19", n2: "50" },
    altOne: ["p ≠ p₀", "p < p₀", "p > p₀"] as [string, string, string],
    altTwo: ["p₁ ≠ p₂", "p₁ < p₂", "p₁ > p₂"] as [string, string, string],
    verdictOne: (sig: boolean) => (sig ? "The observed proportion differs from the expected one." : "The difference from the expected proportion could be due to chance."),
    verdictTwo: (sig: boolean) => (sig ? "The two proportions differ." : "The difference between the proportions could be due to chance."),
  },
};

const isCount = (v: number) => Number.isInteger(v) && v >= 0;

/** "(%62,0; 31/50)" / "(62.0%, 31/50)". */
function share(x: number, n: number, locale: Locale): string {
  return locale === "tr" ? `(${fmtPct(x / n, locale)}; ${x}/${n})` : `(${fmtPct(x / n, locale)}, ${x}/${n})`;
}

function reportOne(r: OneProportion, useExact: boolean, alt: Alternative, alpha: number, level: number, locale: Locale): ApaText {
  const p = useExact ? r.pExact : r.p;
  const sig = p < alpha;
  const higher = alt === "two-sided" ? r.pHat > r.p0 : alt === "greater";
  const tail = alt === "two-sided" ? "" : locale === "tr" ? " (tek yönlü)" : " (one-tailed)";
  const test = useExact
    ? apa`${locale === "tr" ? "kesin binom testi" : "exact binomial test"} ${apaP(p, locale)}${tail}`
    : apa`${it("z")} = ${f2(r.z, locale)}, ${apaP(p, locale)}${tail}`;
  const stat = apa`${test}, ${apaCiUnit(r.wilson[0], r.wilson[1], level, locale)}`;
  const obs = apa`(${it("p̂")} = ${fmtUnit(r.pHat, locale, 2)}${locale === "tr" ? ";" : ","} ${r.x}/${r.n})`;
  const exp = apa`(${it("p")}₀ = ${fmtUnit(r.p0, locale, 2)})`;
  if (locale === "tr") {
    if (sig) return apa`Örneklemdeki oran ${obs} beklenen orandan ${exp} anlamlı düzeyde ${higher ? "yüksektir" : "düşüktür"}, ${stat}.`;
    if (alt === "two-sided") return apa`Örneklemdeki oran ${obs} ile beklenen oran ${exp} arasında anlamlı bir fark bulunmamıştır, ${stat}.`;
    return apa`Örneklemdeki oranın ${obs} beklenen orandan ${exp} anlamlı düzeyde ${alt === "greater" ? "yüksek" : "düşük"} olduğu bulunmamıştır, ${stat}.`;
  }
  if (sig) return apa`The observed proportion ${obs} was significantly ${higher ? "higher" : "lower"} than the expected proportion ${exp}, ${stat}.`;
  if (alt === "two-sided") return apa`The observed proportion ${obs} did not differ significantly from the expected proportion ${exp}, ${stat}.`;
  return apa`The observed proportion ${obs} was not significantly ${alt === "greater" ? "higher" : "lower"} than the expected proportion ${exp}, ${stat}.`;
}

function reportTwo(
  r: TwoProportions,
  counts: [number, number, number, number],
  names: [string, string],
  alt: Alternative,
  alpha: number,
  level: number,
  locale: Locale,
): ApaText {
  const sig = r.p < alpha;
  const higher = alt === "two-sided" ? r.diff > 0 : alt === "greater";
  const tail = alt === "two-sided" ? "" : locale === "tr" ? " (tek yönlü)" : " (one-tailed)";
  const stat = apa`${it("z")} = ${f2(r.z, locale)}, ${apaP(r.p, locale)}${tail}, ${apaCiUnit(r.ci[0], r.ci[1], level, locale)}, ${it("h")} = ${f2(r.h, locale)}`;
  const [x1, n1, x2, n2] = counts;
  const a = share(x1, n1, locale);
  const b = share(x2, n2, locale);
  const [g1, g2] = [groupIn(names[0], locale), groupIn(names[1], locale)];
  if (locale === "tr") {
    if (sig) return apa`${g1} oran ${a} ${g2} orandan ${b} anlamlı düzeyde ${higher ? "yüksektir" : "düşüktür"}, ${stat}.`;
    if (alt === "two-sided") return apa`${g1} oran ${a} ile ${g2} oran ${b} arasında anlamlı bir fark bulunmamıştır, ${stat}.`;
    return apa`${g1} oranın ${a} ${g2} orandan ${b} anlamlı düzeyde ${alt === "greater" ? "yüksek" : "düşük"} olduğu bulunmamıştır, ${stat}.`;
  }
  if (sig) return apa`The proportion ${g1} ${a} was significantly ${higher ? "higher" : "lower"} than ${g2} ${b}, ${stat}.`;
  if (alt === "two-sided") return apa`${cap(`the proportion ${g1}`)} ${a} did not differ significantly from that ${g2} ${b}, ${stat}.`;
  return apa`The proportion ${g1} ${a} was not significantly ${alt === "greater" ? "higher" : "lower"} than ${g2} ${b}, ${stat}.`;
}

export default function ProportionTest({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [mode, setMode] = useState<Mode>("one");
  const [xText, setXText] = useState("");
  const [nText, setNText] = useState("");
  const [p0Text, setP0Text] = useState("");
  const [names, setNames] = useState<[string, string]>([L.group(1), L.group(2)]);
  const [twoTexts, setTwoTexts] = useState<[string, string, string, string]>(["", "", "", ""]);
  const [alt, setAlt] = useState<Alternative>("two-sided");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const x = useNumber(xText);
  const n = useNumber(nText);
  const p0Raw = useNumber(p0Text);
  const x1 = useNumber(twoTexts[0]);
  const n1 = useNumber(twoTexts[1]);
  const x2 = useNumber(twoTexts[2]);
  const n2 = useNumber(twoTexts[3]);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;
  // "50" or "50%" mean a percentage.
  const p0 = p0Raw > 1 && p0Raw <= 100 ? p0Raw / 100 : p0Raw;

  const analysis = useMemo(() => {
    if (mode === "one") {
      if (xText.trim() === "" || nText.trim() === "") return { kind: "empty" as const };
      if (!isCount(x) || !isCount(n) || n < 1 || x > n) return { kind: "error" as const, message: t.invalid };
      if (p0Text.trim() === "") return { kind: "empty" as const };
      if (!(p0 > 0 && p0 < 1)) return { kind: "error" as const, message: t.p0Invalid };
      return { kind: "one" as const, r: oneProportionTest(x, n, p0, alt, level) };
    }
    if (twoTexts.some((s) => s.trim() === "")) return { kind: "empty" as const };
    if (![x1, n1, x2, n2].every(isCount) || n1 < 1 || n2 < 1 || x1 > n1 || x2 > n2) return { kind: "error" as const, message: t.invalid };
    return { kind: "two" as const, r: twoProportionTest(x1, n1, x2, n2, alt, level), counts: [x1, n1, x2, n2] as [number, number, number, number] };
  }, [mode, xText, nText, p0Text, x, n, p0, twoTexts, x1, n1, x2, n2, alt, level, t]);

  useTrackResult(TOOL, analysis.kind === "one" || analysis.kind === "two" ? JSON.stringify([mode, xText, nText, p0Text, twoTexts, alt, alphaText]) : null);

  const lv = levelText(level, locale);
  const u3 = (v: number) => fmtUnit(v, locale, 3);
  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "one") {
    const { r } = analysis;
    const useExact = r.n * r.p0 < 10 || r.n * (1 - r.p0) < 10;
    const p = useExact ? r.pExact : r.p;
    const sig = p < alpha;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <i>p̂</i>, value: u3(r.pHat), hint: `${r.x}/${r.n} · ${fmtPct(r.pHat, locale)}` },
              { label: <i>z</i>, value: f2(r.z, locale) },
              { label: <><i>p</i>{useExact ? (locale === "tr" ? " (kesin)" : " (exact)") : ""}</>, value: fmtP(p, locale), mark: sig },
              { label: <>Cohen <i>h</i></>, value: f2(r.h, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdictOne(sig)}
          </Verdict>
        </div>
        <ApaBox text={reportOne(r, useExact, alt, alpha, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.oneTable}
          labels={L}
          toolId={TOOL}
          head={[<i key="x">x</i>, <i key="n">n</i>, <i key="ph">p̂</i>, <><i>p</i>₀</>, <i key="z">z</i>, t.pz, t.pExact]}
          rows={[{ highlight: false, cells: [fmtInt(r.x, locale), fmtInt(r.n, locale), u3(r.pHat), u3(r.p0), f2(r.z, locale), fmtP(r.p, locale), fmtP(r.pExact, locale)] }]}
          note={useExact ? t.exactNote : undefined}
        />
        <ResultTable
          number={2}
          title={t.ciTable}
          labels={L}
          toolId={TOOL}
          head={[t.method, `${lv} ${S.CI}`]}
          rows={[
            { highlight: true, cells: [t.wilson, ciText(u3(r.wilson[0]), u3(r.wilson[1]), locale)] },
            { cells: [t.wald, ciText(u3(r.wald[0]), u3(r.wald[1]), locale)] },
            { cells: [t.exact, ciText(u3(r.exact[0]), u3(r.exact[1]), locale)] },
          ]}
        />
        <MeansPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="proportion-test"
          locale={locale}
          yTitle={t.proportion}
          ciLabel={`${lv} ${S.CI}`}
          meanLabel={t.proportion}
          digits={3}
          items={[{ name: `${r.x}/${r.n}`, mean: r.pHat, lower: r.wilson[0], upper: r.wilson[1], n: r.n }]}
          reference={{ value: r.p0, label: `p₀ = ${u3(r.p0)}` }}
        />
      </Results>
    );
  }
  if (analysis.kind === "two") {
    const { r, counts } = analysis;
    const sig = r.p < alpha;
    const w1 = wilsonInterval(counts[0], counts[1], level);
    const w2 = wilsonInterval(counts[2], counts[3], level);
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: t.diff, value: fmtUnit(r.diff, locale, 3), hint: `${lv} ${S.CI} ${ciText(u3(r.ci[0]), u3(r.ci[1]), locale)}` },
              { label: <i>z</i>, value: f2(r.z, locale) },
              { label: <i>p</i>, value: fmtP(r.p, locale), mark: sig },
              { label: <>Cohen <i>h</i></>, value: f2(r.h, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdictTwo(sig)}
          </Verdict>
        </div>
        <ApaBox text={reportTwo(r, counts, names, alt, alpha, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.groupsTable}
          labels={L}
          toolId={TOOL}
          head={["", <i key="x">x</i>, <i key="n">n</i>, <i key="p">p̂</i>, `${lv} ${S.CI} (Wilson)`]}
          rows={[
            { cells: [names[0], fmtInt(counts[0], locale), fmtInt(counts[1], locale), u3(r.p1), ciText(u3(w1[0]), u3(w1[1]), locale)] },
            { cells: [names[1], fmtInt(counts[2], locale), fmtInt(counts[3], locale), u3(r.p2), ciText(u3(w2[0]), u3(w2[1]), locale)] },
          ]}
        />
        <ResultTable
          number={2}
          title={t.twoTable}
          labels={L}
          toolId={TOOL}
          head={[t.diff, <i key="z">z</i>, <i key="p">p</i>, `${lv} ${S.CI}`, <i key="h">h</i>, t.rr, t.or]}
          rows={[
            {
              cells: [
                fmtUnit(r.diff, locale, 3),
                f2(r.z, locale),
                fmtP(r.p, locale),
                ciText(u3(r.ci[0]), u3(r.ci[1]), locale),
                f2(r.h, locale),
                Number.isFinite(r.riskRatio) ? f2(r.riskRatio, locale) : "—",
                Number.isFinite(r.oddsRatio) ? f2(r.oddsRatio, locale) : "—",
              ],
            },
          ]}
        />
        <MeansPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="two-proportions"
          locale={locale}
          yTitle={t.proportion}
          ciLabel={`${lv} ${S.CI}`}
          meanLabel={t.proportion}
          digits={3}
          items={[
            { name: names[0], mean: r.p1, lower: w1[0], upper: w1[1], n: counts[1] },
            { name: names[1], mean: r.p2, lower: w2[0], upper: w2[1], n: counts[3] },
          ]}
        />
      </Results>
    );
  }

  const setTwo = (i: number, value: string) =>
    setTwoTexts((prev) => prev.map((v, k) => (k === i ? value : v)) as [string, string, string, string]);

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setXText(t.exampleOne.x);
        setNText(t.exampleOne.n);
        setP0Text(t.exampleOne.p0);
        setNames(t.names);
        const e = t.exampleTwo;
        setTwoTexts([e.x1, e.n1, e.x2, e.n2]);
      }}
      onClear={() => {
        setXText("");
        setNText("");
        setP0Text("");
        setNames([L.group(1), L.group(2)]);
        setTwoTexts(["", "", "", ""]);
      }}
      toolbar={
        <Choice legend={t.mode} value={mode} onChange={setMode} options={(["one", "two"] as const).map((m) => ({ value: m, label: t.modes[m] }))} />
      }
      input={
        <>
          {mode === "one" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField label={t.events} value={xText} onChange={setXText} />
              <NumberField label={t.total} value={nText} onChange={setNText} />
              <NumberField label={t.p0} value={p0Text} onChange={setP0Text} hint={t.p0Hint} />
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {[0, 1].map((g) => (
                <div key={g} className="space-y-3">
                  <TextField
                    label={L.groupName(g + 1)}
                    value={names[g]}
                    onChange={(name) => setNames((v) => (g === 0 ? [name, v[1]] : [v[0], name]))}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField label={t.events} value={twoTexts[g * 2]} onChange={(v) => setTwo(g * 2, v)} />
                    <NumberField label={t.total} value={twoTexts[g * 2 + 1]} onChange={(v) => setTwo(g * 2 + 1, v)} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <OptionsRow>
            <AlternativeChoice value={alt} onChange={setAlt} labels={L} symbols={mode === "one" ? t.altOne : t.altTwo} />
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

"use client";

import { useMemo, useState } from "react";
import { ScatterPlot } from "@/components/charts/ScatterPlot";
import { AlphaChoice, Choice, GroupField, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCiUnit, apaP, it, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { kendall, pearson, spearman, type CorrelationResult } from "@/lib/stats/correlation";
import { mean, sd } from "@/lib/stats/descriptive";
import { magnitudeOfR, type Magnitude } from "@/lib/stats/effect";
import { alphaOf, ciText, f2, levelText, NormalityHint, type ToolProps } from "./shared";

const TOOL = "correlation";

type Method = "pearson" | "spearman" | "kendall";

const T = {
  tr: {
    names: ["Sınav kaygısı", "Başarı puanı"] as [string, string],
    defaults: ["X", "Y"] as [string, string],
    example: [
      "42 35 51 28 46 39 55 31 48 37 44 26 50 33 41 58 30 47 36 53",
      "76 77 78 79 76 82 52 70 62 84 82 76 75 77 71 57 80 56 70 56",
    ],
    method: "Rapordaki katsayı",
    methods: { pearson: "Pearson r", spearman: "Spearman rho", kendall: "Kendall tau" },
    coefficients: "Korelasyon katsayıları",
    descriptives: "Tanımlayıcı istatistikler",
    coefficient: "Katsayı",
    statistic: "İstatistik",
    r2: "Belirleme katsayısı (r²)",
    note: "Pearson ve Spearman için istatistik t, Kendall için z'dir. Güven aralıkları Fisher z dönüşümüyle hesaplanmıştır.",
    advice:
      "Pearson r doğrusal ilişkiyi ölçer ve normallik ister. Sıralı veride, normal olmayan dağılımlarda ya da aykırı değer varsa Spearman rho'yu; küçük örneklemde ve çok sayıda eşit değerde Kendall tau'yu raporlayın.",
    figure: "Saçılım grafiği ve doğrusal eğilim",
    figureDesc: "Her nokta bir katılımcıdır; çizgi en küçük kareler doğrusudur.",
    unequal: "İki değişkenin değer sayısı eşit olmalı; her satır aynı kişiye ait olmalıdır.",
    strength: { negligible: "çok zayıf", small: "zayıf", medium: "orta düzeyde", large: "güçlü" } as Record<Magnitude, string>,
    verdict: (sig: boolean) => (sig ? "İki değişken arasında anlamlı bir ilişki var." : "Değişkenler arasında anlamlı bir ilişki bulunmadı."),
  },
  en: {
    names: ["Test anxiety", "Achievement"] as [string, string],
    defaults: ["X", "Y"] as [string, string],
    example: [
      "42 35 51 28 46 39 55 31 48 37 44 26 50 33 41 58 30 47 36 53",
      "76 77 78 79 76 82 52 70 62 84 82 76 75 77 71 57 80 56 70 56",
    ],
    method: "Coefficient to report",
    methods: { pearson: "Pearson r", spearman: "Spearman rho", kendall: "Kendall tau" },
    coefficients: "Correlation coefficients",
    descriptives: "Descriptive statistics",
    coefficient: "Coefficient",
    statistic: "Statistic",
    r2: "Coefficient of determination (r²)",
    note: "The statistic is t for Pearson and Spearman and z for Kendall. Confidence intervals use Fisher's z transformation.",
    advice:
      "Pearson's r measures linear association and assumes normality. For ordinal data, non-normal distributions or outliers report Spearman's rho; for small samples with many ties, Kendall's tau.",
    figure: "Scatter plot with linear trend",
    figureDesc: "Each point is one participant; the line is the least squares fit.",
    unequal: "Both variables need the same number of values; each row must belong to the same person.",
    strength: { negligible: "negligible", small: "weak", medium: "moderate", large: "strong" } as Record<Magnitude, string>,
    verdict: (sig: boolean) => (sig ? "There is a significant relationship between the variables." : "No significant relationship was found between the variables."),
  },
};

/** Symbol of each coefficient: r, rₛ and τ (Greek letters stay upright). */
function symbolOf(method: Method): ApaText {
  return method === "pearson" ? [it("r")] : method === "spearman" ? [it("r"), "ₛ"] : ["τ"];
}

function report(c: CorrelationResult, method: Method, names: [string, string], alpha: number, level: number, locale: Locale): ApaText {
  const t = T[locale];
  const sig = c.p < alpha;
  const sym = symbolOf(method);
  const value = fmtUnit(c.coefficient, locale, 2);
  const stat =
    method === "kendall"
      ? apa`${sym} = ${value}, ${apaP(c.p, locale)}, ${apaCiUnit(c.ci[0], c.ci[1], level, locale)}`
      : apa`${sym}(${c.df}) = ${value}, ${apaP(c.p, locale)}, ${apaCiUnit(c.ci[0], c.ci[1], level, locale)}`;
  const strength = t.strength[magnitudeOfR(c.coefficient)];
  const positive = c.coefficient > 0;
  if (locale === "tr") {
    if (sig) return apa`${names[0]} ile ${names[1]} arasında ${strength}, ${positive ? "pozitif" : "negatif"} ve anlamlı bir ilişki vardır, ${stat}.`;
    return apa`${names[0]} ile ${names[1]} arasında anlamlı bir ilişki bulunmamıştır, ${stat}.`;
  }
  if (sig) return apa`There was a significant ${strength} ${positive ? "positive" : "negative"} correlation between ${names[0]} and ${names[1]}, ${stat}.`;
  return apa`There was no significant correlation between ${names[0]} and ${names[1]}, ${stat}.`;
}

export default function Correlation({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [names, setNames] = useState<[string, string]>(t.defaults);
  const [texts, setTexts] = useState<[string, string]>(["", ""]);
  const [method, setMethod] = useState<Method>("pearson");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const px = useNumbers(texts[0]);
  const py = useNumbers(texts[1]);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo(() => {
    const x = px.values;
    const y = py.values;
    if (x.length === 0 && y.length === 0) return { kind: "empty" as const };
    if (x.length !== y.length) return { kind: "error" as const, message: t.unequal };
    if (x.length < 3) return { kind: "error" as const, message: L.needPairs(3) };
    if (!(sd(x) > 0) || !(sd(y) > 0)) return { kind: "error" as const, message: L.noVariance };
    return {
      kind: "ok" as const,
      x,
      y,
      results: { pearson: pearson(x, y, level), spearman: spearman(x, y, level), kendall: kendall(x, y, level) },
    };
  }, [px, py, level, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([texts, method, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { x, y, results } = analysis;
    const c = results[method];
    const sig = c.p < alpha;
    const lv = levelText(level, locale);
    const mx = mean(x);
    const my = mean(y);
    const slope = (results.pearson.coefficient * sd(y)) / sd(x);
    const methods: Method[] = ["pearson", "spearman", "kendall"];
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <>{t.methods[method]}</>, value: fmtUnit(c.coefficient, locale, 3), hint: t.strength[magnitudeOfR(c.coefficient)] },
              { label: <i>p</i>, value: fmtP(c.p, locale), mark: sig },
              { label: `${lv} ${S.CI}`, value: ciText(fmtUnit(c.ci[0], locale, 2), fmtUnit(c.ci[1], locale, 2), locale) },
              { label: <i>n</i>, value: fmtInt(c.n, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(c, method, names, alpha, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.coefficients}
          labels={L}
          toolId={TOOL}
          head={["", t.coefficient, t.statistic, <i key="df">{locale === "tr" ? "sd" : "df"}</i>, <i key="p">p</i>, `${lv} ${S.CI}`]}
          rows={methods.map((m) => {
            const r = results[m];
            return {
              highlight: m === method,
              cells: [
                t.methods[m],
                fmtUnit(r.coefficient, locale, 3),
                f2(r.statistic, locale),
                m === "kendall" ? "—" : String(r.df),
                fmtP(r.p, locale),
                ciText(fmtUnit(r.ci[0], locale, 2), fmtUnit(r.ci[1], locale, 2), locale),
              ],
            };
          })}
          note={`${t.note} ${t.r2}: ${fmtUnit(results.pearson.coefficient ** 2, locale, 3)}.`}
        />
        <ResultTable
          number={2}
          title={t.descriptives}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, <i key="m">{S.M}</i>, <i key="s">{S.SD}</i>]}
          rows={[
            { cells: [names[0], fmtInt(x.length, locale), f2(mx, locale), f2(sd(x), locale)] },
            { cells: [names[1], fmtInt(y.length, locale), f2(my, locale), f2(sd(y), locale)] },
          ]}
        />
        <Notice>
          <p>{t.advice}</p>
        </Notice>
        <ScatterPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="correlation-scatter"
          locale={locale}
          x={x}
          y={y}
          xTitle={names[0]}
          yTitle={names[1]}
          line={{ intercept: my - slope * mx, slope }}
        />
        <NormalityHint
          groups={[
            { name: names[0], values: x },
            { name: names[1], values: y },
          ]}
          locale={locale}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setNames(t.names);
        setTexts([t.example[0], t.example[1]]);
      }}
      onClear={() => {
        setNames(t.defaults);
        setTexts(["", ""]);
      }}
      input={
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <GroupField
                key={i}
                index={i + 1}
                name={names[i]}
                onName={(name) => setNames((n) => (i === 0 ? [name, n[1]] : [n[0], name]))}
                value={texts[i]}
                onChange={(text) => setTexts((v) => (i === 0 ? [text, v[1]] : [v[0], text]))}
                parsed={i === 0 ? px : py}
                labels={L}
              />
            ))}
          </div>
          <OptionsRow>
            <Choice
              legend={t.method}
              value={method}
              onChange={setMethod}
              options={(["pearson", "spearman", "kendall"] as const).map((m) => ({ value: m, label: t.methods[m] }))}
            />
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

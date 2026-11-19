"use client";

import { useMemo, useState } from "react";
import { ScatterPlot } from "@/components/charts/ScatterPlot";
import { AlphaChoice, GroupField, NumberField, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { useNumber, useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCi, apaP, it, symbols, type ApaText } from "@/lib/apa";
import { fmtP, fmtPct, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { linearRegression, predictSimple, RegressionError, type LinearRegression as Model } from "@/lib/stats/regression";
import { alphaOf, ciText, f2, levelText, regressionMessage, type ToolProps } from "./shared";

const TOOL = "linear-regression";

const T = {
  tr: {
    names: ["Haftalık çalışma süresi", "Sınav puanı"] as [string, string],
    defaults: ["X", "Y"] as [string, string],
    example: [
      "4 7 2 9 5 11 6 3 8 10 12 5 7 9 4 13 6 8 10 3",
      "58 71 64 73 51 85 59 47 55 75 84 66 63 78 57 78 63 69 73 57",
    ],
    predictAt: "Tahmin için X değeri",
    summary: "Model özeti",
    anova: "Regresyon için varyans analizi",
    coefficients: "Regresyon katsayıları",
    source: "Varyans kaynağı",
    regression: "Regresyon",
    residual: "Artık",
    total: "Toplam",
    constant: "Sabit",
    ss: "KT",
    ms: "KO",
    see: "Tahminin standart hatası",
    dw: "Durbin-Watson",
    equation: "Regresyon denklemi",
    prediction: "Tahmin",
    fit: "Tahmin edilen Y",
    meanInterval: "Ortalama yanıt için güven aralığı",
    newInterval: "Yeni bir gözlem için tahmin aralığı",
    dwWarn: "Durbin-Watson değeri 1,5–2,5 aralığının dışında; artıklar arasında otokorelasyon olabilir.",
    coefNote: "B = standartlaştırılmamış, β = standartlaştırılmış katsayı.",
    figure: "Saçılım grafiği, regresyon doğrusu ve güven bandı",
    figureDesc: "Noktalar gözlemler, çizgi regresyon doğrusu, gölgeli alan ortalama yanıtın güven bandıdır.",
    residuals: "Artık grafiği",
    residualsDesc: "Tahmin edilen değerlere karşı artıklar; belirgin bir örüntü olmamalıdır.",
    fitted: "Tahmin edilen değer",
    residualAxis: "Artık",
    band: "Güven bandı",
    line: "Regresyon doğrusu",
    unequal: "İki değişkenin değer sayısı eşit olmalı; her satır aynı kişiye ait olmalıdır.",
    verdict: (sig: boolean) => (sig ? "X, Y'yi anlamlı düzeyde yordamaktadır." : "X'in Y'yi yordadığına dair anlamlı bir kanıt yok."),
  },
  en: {
    names: ["Weekly study hours", "Exam score"] as [string, string],
    defaults: ["X", "Y"] as [string, string],
    example: [
      "4 7 2 9 5 11 6 3 8 10 12 5 7 9 4 13 6 8 10 3",
      "58 71 64 73 51 85 59 47 55 75 84 66 63 78 57 78 63 69 73 57",
    ],
    predictAt: "X value to predict at",
    summary: "Model summary",
    anova: "Analysis of variance for the regression",
    coefficients: "Regression coefficients",
    source: "Source",
    regression: "Regression",
    residual: "Residual",
    total: "Total",
    constant: "Constant",
    ss: "SS",
    ms: "MS",
    see: "Standard error of the estimate",
    dw: "Durbin-Watson",
    equation: "Regression equation",
    prediction: "Prediction",
    fit: "Predicted Y",
    meanInterval: "Confidence interval for the mean response",
    newInterval: "Prediction interval for a new observation",
    dwWarn: "The Durbin-Watson value lies outside 1.5–2.5; the residuals may be autocorrelated.",
    coefNote: "B = unstandardized, β = standardized coefficient.",
    figure: "Scatter plot with regression line and confidence band",
    figureDesc: "Points are observations, the line is the regression line, the shaded area the confidence band of the mean response.",
    residuals: "Residual plot",
    residualsDesc: "Residuals against predicted values; there should be no clear pattern.",
    fitted: "Predicted value",
    residualAxis: "Residual",
    band: "Confidence band",
    line: "Regression line",
    unequal: "Both variables need the same number of values; each row must belong to the same person.",
    verdict: (sig: boolean) => (sig ? "X significantly predicts Y." : "There is no significant evidence that X predicts Y."),
  },
};

function report(m: Model, names: [string, string], alpha: number, level: number, locale: Locale): ApaText {
  const c = m.coefficients[0];
  const sig = c.p < alpha;
  const coef = apa`${it("b")} = ${f2(c.b, locale)}, ${it("t")}(${m.dfResidual}) = ${f2(c.t, locale)}, ${apaP(c.p, locale)}, ${apaCi(c.ciLower, c.ciUpper, level, locale)}`;
  const model = apa`${it("R")}² = ${fmtUnit(m.rSquared, locale, 2)}, ${it("F")}(${m.dfRegression}, ${m.dfResidual}) = ${f2(m.F, locale)}, ${apaP(m.pF, locale)}`;
  const pct = fmtPct(m.rSquared, locale);
  if (locale === "tr") {
    if (sig)
      return apa`Basit doğrusal regresyon analizi sonuçlarına göre ${names[0]} değişkeni ${names[1]} değişkenini anlamlı düzeyde yordamaktadır, ${coef}. Model ${names[1]} değişkenindeki varyansın ${pct} kadarını açıklamaktadır, ${model}.`;
    return apa`Basit doğrusal regresyon analizi sonuçlarına göre ${names[0]} değişkeni ${names[1]} değişkenini anlamlı düzeyde yordamamaktadır, ${coef}; ${model}.`;
  }
  if (sig)
    return apa`A simple linear regression showed that ${names[0]} significantly predicted ${names[1]}, ${coef}. The model explained ${pct} of the variance in ${names[1]}, ${model}.`;
  return apa`A simple linear regression showed that ${names[0]} did not significantly predict ${names[1]}, ${coef}; ${model}.`;
}

export default function LinearRegression({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [names, setNames] = useState<[string, string]>(t.defaults);
  const [texts, setTexts] = useState<[string, string]>(["", ""]);
  const [x0Text, setX0Text] = useState("");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const px = useNumbers(texts[0]);
  const py = useNumbers(texts[1]);
  const x0 = useNumber(x0Text);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo(() => {
    const x = px.values;
    const y = py.values;
    if (x.length === 0 && y.length === 0) return { kind: "empty" as const };
    if (x.length !== y.length) return { kind: "error" as const, message: t.unequal };
    if (x.length < 3) return { kind: "error" as const, message: L.needPairs(3) };
    try {
      const model = linearRegression([x], y, [names[0]], level);
      const lo = Math.min(...x);
      const hi = Math.max(...x);
      const band = Array.from({ length: 41 }, (_, i) => {
        const xi = lo + ((hi - lo) * i) / 40;
        const p = predictSimple(model, x, xi, level);
        return { x: xi, lower: p.confidence[0], upper: p.confidence[1] };
      });
      return { kind: "ok" as const, model, x, y, band };
    } catch (e) {
      return { kind: "error" as const, message: e instanceof RegressionError ? regressionMessage(e.reason, locale) : L.noVariance };
    }
  }, [px, py, names, level, t, L, locale]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([texts, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { model, x, y, band } = analysis;
    const c = model.coefficients[0];
    const b0 = model.intercept;
    const sig = c.p < alpha;
    const lv = levelText(level, locale);
    const dfLabel = locale === "tr" ? "sd" : "df";
    const prediction = Number.isFinite(x0) ? predictSimple(model, x, x0, level) : null;
    const eq = `Ŷ = ${f2(b0.b, locale)} ${c.b < 0 ? "−" : "+"} ${f2(Math.abs(c.b), locale)} × ${names[0]}`;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <><i>R</i>²</>, value: fmtUnit(model.rSquared, locale, 3), hint: fmtPct(model.rSquared, locale) },
              { label: <><i>F</i>({model.dfRegression}, {model.dfResidual})</>, value: f2(model.F, locale) },
              { label: <i>p</i>, value: fmtP(model.pF, locale), mark: sig },
              { label: <><i>B</i> ({names[0]})</>, value: f2(c.b, locale), hint: <>β = {fmtUnit(c.beta, locale, 2)}</> },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
          <p className="font-serif text-lg text-ink">
            <span className="text-sm text-ink-3">{t.equation}: </span>
            {eq}
          </p>
        </div>
        <ApaBox text={report(model, names, alpha, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.summary}
          labels={L}
          toolId={TOOL}
          head={[<i key="R">R</i>, <><i>R</i>²</>, <>{locale === "tr" ? "Düzeltilmiş" : "Adjusted"} <i>R</i>²</>, t.see, t.dw]}
          rows={[{ cells: [fmtUnit(model.r, locale, 3), fmtUnit(model.rSquared, locale, 3), fmtUnit(model.adjustedRSquared, locale, 3), f2(model.see, locale), f2(model.durbinWatson, locale)] }]}
        />
        <ResultTable
          number={2}
          title={t.anova}
          labels={L}
          toolId={TOOL}
          head={[t.source, <i key="ss">{t.ss}</i>, <i key="df">{dfLabel}</i>, <i key="ms">{t.ms}</i>, <i key="F">F</i>, <i key="p">p</i>]}
          rows={[
            { cells: [t.regression, f2(model.ssRegression, locale), String(model.dfRegression), f2(model.msRegression, locale), f2(model.F, locale), fmtP(model.pF, locale)] },
            { cells: [t.residual, f2(model.ssResidual, locale), String(model.dfResidual), f2(model.msResidual, locale), "", ""] },
            { rule: true, cells: [t.total, f2(model.ssTotal, locale), String(model.dfRegression + model.dfResidual), "", "", ""] },
          ]}
        />
        <ResultTable
          number={3}
          title={t.coefficients}
          labels={L}
          toolId={TOOL}
          head={["", <i key="B">B</i>, <i key="se">{S.SE}</i>, "β", <i key="t">t</i>, <i key="p">p</i>, `${lv} ${S.CI}`]}
          rows={[
            { cells: [t.constant, f2(b0.b, locale), f2(b0.se, locale), "", f2(b0.t, locale), fmtP(b0.p, locale), ciText(f2(b0.ciLower, locale), f2(b0.ciUpper, locale), locale)] },
            { highlight: sig, cells: [names[0], f2(c.b, locale), f2(c.se, locale), fmtUnit(c.beta, locale, 3), f2(c.t, locale), fmtP(c.p, locale), ciText(f2(c.ciLower, locale), f2(c.ciUpper, locale), locale)] },
          ]}
          note={t.coefNote}
        />
        {model.durbinWatson < 1.5 || model.durbinWatson > 2.5 ? (
          <Notice tone="warn">
            <p>{t.dwWarn}</p>
          </Notice>
        ) : null}
        <section className="max-w-[52rem] rounded-lg border border-line bg-surface p-4">
          <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-2">{t.prediction}</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-[minmax(0,14rem)_1fr]">
            <NumberField label={`${t.predictAt} (${names[0]})`} value={x0Text} onChange={setX0Text} />
            {prediction ? (
              <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-ink-3">{t.fit}</dt>
                  <dd className="text-xl font-semibold">{f2(prediction.fit, locale)}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">{t.meanInterval}</dt>
                  <dd className="font-medium">{ciText(f2(prediction.confidence[0], locale), f2(prediction.confidence[1], locale), locale)}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">{t.newInterval}</dt>
                  <dd className="font-medium">{ciText(f2(prediction.prediction[0], locale), f2(prediction.prediction[1], locale), locale)}</dd>
                </div>
              </dl>
            ) : null}
          </div>
        </section>
        <ScatterPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="regression-line"
          locale={locale}
          x={x}
          y={y}
          xTitle={names[0]}
          yTitle={names[1]}
          line={{ intercept: b0.b, slope: c.b }}
          band={band}
        />
        <ScatterPlot
          number={2}
          title={t.residuals}
          description={t.residualsDesc}
          labels={L}
          toolId={TOOL}
          fileName="residual-plot"
          locale={locale}
          x={model.fitted}
          y={model.residuals}
          xTitle={t.fitted}
          yTitle={t.residualAxis}
          zeroLine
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
        setX0Text("8");
      }}
      onClear={() => {
        setNames(t.defaults);
        setTexts(["", ""]);
        setX0Text("");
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
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

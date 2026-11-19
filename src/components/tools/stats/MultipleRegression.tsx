"use client";

import { useMemo, useState } from "react";
import { ScatterPlot } from "@/components/charts/ScatterPlot";
import { AlphaChoice, OptionsRow, TableField, type AlphaText } from "@/components/tools/kit/fields";
import { useTable, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, joinApa, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtPct, fmtUnit, joinList } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { linearRegression, RegressionError, type LinearRegression as Model } from "@/lib/stats/regression";
import { alphaOf, ciText, f2, gauss, levelText, joinApaList, regressionMessage, resolveVariables, seeded, VariablePicker, type ToolProps } from "./shared";

const TOOL = "multiple-regression";

function exampleData(header: string[]): string {
  const rand = seeded(2026);
  const rows: string[] = [];
  for (let i = 0; i < 40; i += 1) {
    const study = Math.round(3 + rand() * 15);
    const attendance = Math.round(60 + rand() * 40);
    const anxiety = Math.round(15 + rand() * 30);
    const score = Math.round(20 + 2.1 * study + 0.35 * attendance - 0.25 * anxiety + gauss(rand) * 6);
    rows.push([score, study, attendance, anxiety].join("\t"));
  }
  return [header.join("\t"), ...rows].join("\n");
}

const T = {
  tr: {
    data: "Veri tablosu (başlık satırıyla)",
    hint: "Excel'den başlık satırıyla birlikte kopyalayın; her sütun bir değişken, her satır bir katılımcı olsun. Eksik değerli satırlar çıkarılır.",
    header: ["Başarı", "Çalışma süresi", "Devam", "Kaygı"],
    variable: (j: number) => `Değişken ${j}`,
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
    tolerance: "Tolerans",
    coefNote: "B = standartlaştırılmamış, β = standartlaştırılmış katsayı. VIF = varyans büyütme faktörü.",
    vifWarn: (list: string) => `Çoklu bağlantı uyarısı: VIF değeri 10'dan büyük değişkenler var (${list}). Bu değişkenlerden birini çıkarmayı ya da birleştirmeyi düşünün.`,
    vifNote: (list: string) => `VIF değeri 5'ten büyük değişkenler (${list}) orta düzeyde çoklu bağlantıya işaret edebilir.`,
    dwWarn: "Durbin-Watson değeri 1,5–2,5 aralığının dışında; artıklar arasında otokorelasyon olabilir.",
    sampleWarn: (need: number) => `Örneklem küçük olabilir: Green (1991) ölçütüne göre bu model için en az ${need} gözlem önerilir.`,
    residuals: "Artık grafiği",
    residualsDesc: "Tahmin edilen değerlere karşı artıklar; belirgin bir örüntü olmamalıdır.",
    fitted: "Tahmin edilen değer",
    residualAxis: "Artık",
    needColumns: "En az iki sayısal sütun gerekli (bir bağımlı, en az bir bağımsız değişken).",
    needPredictor: "En az bir bağımsız değişken seçin.",
    verdict: (sig: boolean) => (sig ? "Model, bağımlı değişkendeki varyansı anlamlı düzeyde açıklıyor." : "Model anlamlı değil."),
  },
  en: {
    data: "Data table (with a header row)",
    hint: "Copy from Excel together with the header row; one column per variable, one row per participant. Rows with missing values are removed.",
    header: ["Score", "Study hours", "Attendance", "Anxiety"],
    variable: (j: number) => `Variable ${j}`,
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
    tolerance: "Tolerance",
    coefNote: "B = unstandardized, β = standardized coefficient. VIF = variance inflation factor.",
    vifWarn: (list: string) => `Multicollinearity warning: some variables have a VIF above 10 (${list}). Consider removing or combining one of them.`,
    vifNote: (list: string) => `Variables with a VIF above 5 (${list}) may indicate moderate multicollinearity.`,
    dwWarn: "The Durbin-Watson value lies outside 1.5–2.5; the residuals may be autocorrelated.",
    sampleWarn: (need: number) => `The sample may be small: Green's (1991) rule suggests at least ${need} cases for this model.`,
    residuals: "Residual plot",
    residualsDesc: "Residuals against predicted values; there should be no clear pattern.",
    fitted: "Predicted value",
    residualAxis: "Residual",
    needColumns: "At least two numeric columns are needed (one outcome and at least one predictor).",
    needPredictor: "Select at least one predictor.",
    verdict: (sig: boolean) => (sig ? "The model explains a significant share of the variance in the outcome." : "The model is not significant."),
  },
};

const EXAMPLES = { tr: exampleData(T.tr.header), en: exampleData(T.en.header) };

function report(m: Model, outcome: string, alpha: number, locale: Locale): ApaText {
  const sig = m.pF < alpha;
  const stat = apa`${it("R")}² = ${fmtUnit(m.rSquared, locale, 2)}, ${locale === "tr" ? "düzeltilmiş" : "adjusted"} ${it("R")}² = ${fmtUnit(m.adjustedRSquared, locale, 2)}, ${it("F")}(${m.dfRegression}, ${m.dfResidual}) = ${f2(m.F, locale)}, ${apaP(m.pF, locale)}`;
  const main =
    locale === "tr"
      ? apa`Çoklu doğrusal regresyon modeli ${sig ? "anlamlıdır" : "anlamlı değildir"} ve ${outcome} değişkenindeki varyansın ${fmtPct(m.rSquared, locale)} kadarını açıklamaktadır, ${stat}.`
      : apa`The multiple linear regression model was ${sig ? "significant" : "not significant"} and explained ${fmtPct(m.rSquared, locale)} of the variance in ${outcome}, ${stat}.`;
  if (!sig) return main;
  const significant = m.coefficients.filter((c) => c.p < alpha);
  const others = m.coefficients.filter((c) => c.p >= alpha);
  const describe = (c: Model["coefficients"][number]) =>
    apa`${c.name} (β = ${fmtUnit(c.beta, locale, 2)}, ${it("t")}(${m.dfResidual}) = ${f2(c.t, locale)}, ${apaP(c.p, locale)})`;
  const parts: ApaText[] = [main];
  if (significant.length > 0) {
    const list = joinApaList(significant.map(describe), locale);
    parts.push(
      locale === "tr"
        ? apa`${list} ${outcome} değişkenini anlamlı düzeyde yordamaktadır.`
        : apa`${list} significantly predicted ${outcome}.`,
    );
  }
  if (others.length > 0) {
    const list = joinList(others.map((c) => c.name), locale);
    parts.push(
      locale === "tr"
        ? apa`${list} anlamlı ${others.length === 1 ? "bir yordayıcı değildir" : "yordayıcılar değildir"}.`
        : apa`${list} did not significantly predict ${outcome}.`,
    );
  }
  return joinApa(parts);
}

export default function MultipleRegression({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [text, setText] = useState("");
  const [outcomeChoice, setOutcome] = useState(0);
  const [predictorChoice, setPredictors] = useState<number[] | null>(null);
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const table = useTable(text, true);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const k = table.columns.length;
  const { names, outcome, predictors } = resolveVariables(table, outcomeChoice, predictorChoice, t.variable);

  const analysis = useMemo(() => {
    if (text.trim() === "") return { kind: "empty" as const };
    const v = resolveVariables(table, outcomeChoice, predictorChoice, t.variable);
    if (table.columns.length < 2) return { kind: "error" as const, message: t.needColumns };
    if (v.predictors.length === 0) return { kind: "error" as const, message: t.needPredictor };
    try {
      const m = linearRegression(
        v.predictors.map((j) => table.columns[j]),
        table.columns[v.outcome],
        v.predictors.map((j) => v.names[j]),
        level,
      );
      return { kind: "ok" as const, m };
    } catch (e) {
      return { kind: "error" as const, message: e instanceof RegressionError ? regressionMessage(e.reason, locale) : t.needColumns };
    }
  }, [text, table, outcomeChoice, predictorChoice, level, t, locale]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([text, outcome, predictorChoice, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { m } = analysis;
    const sig = m.pF < alpha;
    const lv = levelText(level, locale);
    const dfLabel = locale === "tr" ? "sd" : "df";
    const highVif = m.coefficients.filter((c) => c.vif > 10).map((c) => c.name);
    const midVif = m.coefficients.filter((c) => c.vif > 5 && c.vif <= 10).map((c) => c.name);
    const need = 50 + 8 * m.k;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <><i>R</i>²</>, value: fmtUnit(m.rSquared, locale, 3), hint: <>{locale === "tr" ? "düzeltilmiş" : "adjusted"} {fmtUnit(m.adjustedRSquared, locale, 3)}</> },
              { label: <><i>F</i>({m.dfRegression}, {m.dfResidual})</>, value: f2(m.F, locale) },
              { label: <i>p</i>, value: fmtP(m.pF, locale), mark: sig },
              { label: <i>N</i>, value: fmtInt(m.n, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(m, names[outcome], alpha, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.summary}
          labels={L}
          toolId={TOOL}
          head={[<i key="R">R</i>, <><i>R</i>²</>, <>{locale === "tr" ? "Düzeltilmiş" : "Adjusted"} <i>R</i>²</>, t.see, t.dw]}
          rows={[{ cells: [fmtUnit(m.r, locale, 3), fmtUnit(m.rSquared, locale, 3), fmtUnit(m.adjustedRSquared, locale, 3), f2(m.see, locale), f2(m.durbinWatson, locale)] }]}
        />
        <ResultTable
          number={2}
          title={t.anova}
          labels={L}
          toolId={TOOL}
          head={[t.source, <i key="ss">{t.ss}</i>, <i key="df">{dfLabel}</i>, <i key="ms">{t.ms}</i>, <i key="F">F</i>, <i key="p">p</i>]}
          rows={[
            { cells: [t.regression, f2(m.ssRegression, locale), String(m.dfRegression), f2(m.msRegression, locale), f2(m.F, locale), fmtP(m.pF, locale)] },
            { cells: [t.residual, f2(m.ssResidual, locale), String(m.dfResidual), f2(m.msResidual, locale), "", ""] },
            { rule: true, cells: [t.total, f2(m.ssTotal, locale), String(m.dfRegression + m.dfResidual), "", "", ""] },
          ]}
        />
        <ResultTable
          number={3}
          title={t.coefficients}
          labels={L}
          toolId={TOOL}
          head={["", <i key="B">B</i>, <i key="se">{S.SE}</i>, "β", <i key="t">t</i>, <i key="p">p</i>, `${lv} ${S.CI}`, t.tolerance, "VIF"]}
          rows={[
            {
              cells: [
                t.constant,
                f2(m.intercept.b, locale),
                f2(m.intercept.se, locale),
                "",
                f2(m.intercept.t, locale),
                fmtP(m.intercept.p, locale),
                ciText(f2(m.intercept.ciLower, locale), f2(m.intercept.ciUpper, locale), locale),
                "",
                "",
              ],
            },
            ...m.coefficients.map((c) => ({
              highlight: c.p < alpha,
              cells: [
                c.name,
                f2(c.b, locale),
                f2(c.se, locale),
                fmtUnit(c.beta, locale, 3),
                f2(c.t, locale),
                fmtP(c.p, locale),
                ciText(f2(c.ciLower, locale), f2(c.ciUpper, locale), locale),
                fmtUnit(c.tolerance, locale, 3),
                f2(c.vif, locale),
              ],
            })),
          ]}
          note={t.coefNote}
        />
        {highVif.length > 0 ? (
          <Notice tone="warn">
            <p>{t.vifWarn(joinList(highVif, locale))}</p>
          </Notice>
        ) : midVif.length > 0 ? (
          <Notice>
            <p>{t.vifNote(joinList(midVif, locale))}</p>
          </Notice>
        ) : null}
        {m.durbinWatson < 1.5 || m.durbinWatson > 2.5 ? (
          <Notice tone="warn">
            <p>{t.dwWarn}</p>
          </Notice>
        ) : null}
        {m.n < need ? (
          <Notice>
            <p>{t.sampleWarn(need)}</p>
          </Notice>
        ) : null}
        <ScatterPlot
          number={1}
          title={t.residuals}
          description={t.residualsDesc}
          labels={L}
          toolId={TOOL}
          fileName="multiple-regression-residuals"
          locale={locale}
          x={m.fitted}
          y={m.residuals}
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
        setText(EXAMPLES[locale]);
        setOutcome(0);
        setPredictors(null);
      }}
      onClear={() => {
        setText("");
        setOutcome(0);
        setPredictors(null);
      }}
      input={
        <>
          <TableField label={t.data} value={text} onChange={setText} table={table} labels={L} hint={t.hint} />
          {k >= 2 ? (
            <div className="mt-5">
              <VariablePicker
                names={names}
                outcome={outcome}
                onOutcome={(j) => {
                  setOutcome(j);
                  setPredictors(null);
                }}
                predictors={predictors}
                onPredictors={setPredictors}
                locale={locale}
              />
            </div>
          ) : null}
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}

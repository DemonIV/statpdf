"use client";

import { useMemo, useState } from "react";
import { AlphaChoice, OptionsRow, TableField, type AlphaText } from "@/components/tools/kit/fields";
import { useTable, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaCi, apaP, it, joinApa, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtPct, fmtUnit, joinList } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { logisticRegression, RegressionError, type LogisticRegression as Model } from "@/lib/stats/regression";
import { alphaOf, ciText, f2, levelText, joinApaList, regressionMessage, resolveVariables, seeded, VariablePicker, type ToolProps } from "./shared";

const TOOL = "logistic-regression";

function exampleData(header: string[]): string {
  const rand = seeded(7);
  const rows: string[] = [];
  for (let i = 0; i < 80; i += 1) {
    const study = Math.round(2 + rand() * 16);
    const anxiety = Math.round(15 + rand() * 30);
    const logit = -1.2 + 0.32 * study - 0.06 * anxiety;
    const passed = rand() < 1 / (1 + Math.exp(-logit)) ? 1 : 0;
    rows.push([passed, study, anxiety].join("\t"));
  }
  return [header.join("\t"), ...rows].join("\n");
}

const T = {
  tr: {
    data: "Veri tablosu (başlık satırıyla)",
    hint: "Bağımlı değişken 0 ve 1 olarak kodlanmalı (örneğin 1 = geçti, 0 = kaldı). Her sütun bir değişken, her satır bir katılımcı olsun.",
    header: ["Geçti", "Çalışma süresi", "Kaygı"],
    variable: (j: number) => `Değişken ${j}`,
    fit: "Model uyumu",
    coefficients: "Lojistik regresyon katsayıları",
    classification: "Sınıflandırma tablosu (kesim noktası ,50)",
    deviance: "−2 log olabilirlik",
    chi: "Model χ²",
    coxSnell: "Cox ve Snell R²",
    nagelkerke: "Nagelkerke R²",
    mcFadden: "McFadden R²",
    constant: "Sabit",
    wald: "Wald",
    or: "Exp(B) (odds oranı)",
    observed: "Gözlenen",
    predicted: (v: number) => `Tahmin: ${v}`,
    correct: "Doğru %",
    overall: "Genel",
    coefNote: "Odds oranı 1'den büyükse değişken arttıkça olayın (1) odds'u artar; 1'den küçükse azalır.",
    classNote: (sens: string, spec: string) => `Duyarlılık = ${sens}, özgüllük = ${spec}.`,
    eventsNote: (events: number, k: number) =>
      `Olay sayısı (${events}) bağımsız değişken sayısına göre az; değişken başına en az 10 olay önerilir (${k} değişken için ${10 * k}).`,
    needColumns: "En az iki sayısal sütun gerekli (0/1 kodlu bir bağımlı ve en az bir bağımsız değişken).",
    needPredictor: "En az bir bağımsız değişken seçin.",
    verdict: (sig: boolean) => (sig ? "Model, sonucu yalnızca sabit içeren modelden anlamlı düzeyde daha iyi yordamaktadır." : "Model anlamlı değil."),
  },
  en: {
    data: "Data table (with a header row)",
    hint: "The outcome must be coded 0 and 1 (for example 1 = passed, 0 = failed). One column per variable, one row per participant.",
    header: ["Passed", "Study hours", "Anxiety"],
    variable: (j: number) => `Variable ${j}`,
    fit: "Model fit",
    coefficients: "Logistic regression coefficients",
    classification: "Classification table (cut-off .50)",
    deviance: "−2 log likelihood",
    chi: "Model χ²",
    coxSnell: "Cox and Snell R²",
    nagelkerke: "Nagelkerke R²",
    mcFadden: "McFadden R²",
    constant: "Constant",
    wald: "Wald",
    or: "Exp(B) (odds ratio)",
    observed: "Observed",
    predicted: (v: number) => `Predicted: ${v}`,
    correct: "Correct %",
    overall: "Overall",
    coefNote: "An odds ratio above 1 means the odds of the event (1) rise as the variable increases; below 1, they fall.",
    classNote: (sens: string, spec: string) => `Sensitivity = ${sens}, specificity = ${spec}.`,
    eventsNote: (events: number, k: number) =>
      `There are few events (${events}) for the number of predictors; at least 10 events per predictor are recommended (${10 * k} for ${k}).`,
    needColumns: "At least two numeric columns are needed (a 0/1 outcome and at least one predictor).",
    needPredictor: "Select at least one predictor.",
    verdict: (sig: boolean) => (sig ? "The model predicts the outcome significantly better than the intercept-only model." : "The model is not significant."),
  },
};

const EXAMPLES = { tr: exampleData(T.tr.header), en: exampleData(T.en.header) };

function report(m: Model, outcome: string, alpha: number, level: number, locale: Locale): ApaText {
  const sig = m.p < alpha;
  const accuracy = fmtPct(m.classification.accuracy, locale);
  const fit = apa`χ²(${m.df}, ${it("N")} = ${m.n}) = ${f2(m.chi2, locale)}, ${apaP(m.p, locale)}, Nagelkerke ${it("R")}² = ${fmtUnit(m.nagelkerke, locale, 2)}`;
  const main =
    locale === "tr"
      ? apa`Lojistik regresyon modeli ${sig ? "anlamlıdır" : "anlamlı değildir"}, ${fit} (doğru sınıflandırma: ${accuracy}).`
      : apa`The logistic regression model was ${sig ? "significant" : "not significant"}, ${fit}, and correctly classified ${accuracy} of cases.`;
  if (!sig) return main;
  const significant = m.coefficients.filter((c) => c.p < alpha);
  const others = m.coefficients.filter((c) => c.p >= alpha);
  const parts: ApaText[] = [main];
  if (significant.length > 0) {
    const list = joinApaList(
      significant.map((c) => apa`${c.name} (${it("OR")} = ${f2(c.oddsRatio, locale)}, ${apaCi(c.orLower, c.orUpper, level, locale)}, ${apaP(c.p, locale)})`),
      locale,
    );
    parts.push(locale === "tr" ? apa`${list} ${outcome} değişkenini anlamlı düzeyde yordamaktadır.` : apa`${list} significantly predicted ${outcome}.`);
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

export default function LogisticRegression({ locale }: ToolProps) {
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
      const m = logisticRegression(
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
    const sig = m.p < alpha;
    const lv = levelText(level, locale);
    const c = m.classification;
    const pct = (a: number, b: number) => (a + b > 0 ? fmtPct(a / (a + b), locale) : "—");
    const nonEvents = m.n - m.events;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <>χ²({m.df})</>, value: f2(m.chi2, locale) },
              { label: <i>p</i>, value: fmtP(m.p, locale), mark: sig },
              { label: <>Nagelkerke <i>R</i>²</>, value: fmtUnit(m.nagelkerke, locale, 3) },
              { label: t.correct, value: fmtPct(c.accuracy, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(m, names[outcome], alpha, level, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.fit}
          labels={L}
          toolId={TOOL}
          head={[t.deviance, t.chi, <i key="df">{locale === "tr" ? "sd" : "df"}</i>, <i key="p">p</i>, t.coxSnell, t.nagelkerke, t.mcFadden, "AIC"]}
          rows={[
            {
              cells: [
                f2(m.deviance, locale),
                f2(m.chi2, locale),
                String(m.df),
                fmtP(m.p, locale),
                fmtUnit(m.coxSnell, locale, 3),
                fmtUnit(m.nagelkerke, locale, 3),
                fmtUnit(m.mcFadden, locale, 3),
                f2(m.aic, locale),
              ],
            },
          ]}
        />
        <ResultTable
          number={2}
          title={t.coefficients}
          labels={L}
          toolId={TOOL}
          head={["", <i key="B">B</i>, <i key="se">{S.SE}</i>, t.wald, <i key="p">p</i>, t.or, `${lv} ${S.CI}`]}
          rows={[
            ...m.coefficients.map((co) => ({
              highlight: co.p < alpha,
              cells: [co.name, f2(co.b, locale), f2(co.se, locale), f2(co.wald, locale), fmtP(co.p, locale), f2(co.oddsRatio, locale), ciText(f2(co.orLower, locale), f2(co.orUpper, locale), locale)],
            })),
            {
              rule: true,
              cells: [t.constant, f2(m.intercept.b, locale), f2(m.intercept.se, locale), f2(m.intercept.wald, locale), fmtP(m.intercept.p, locale), f2(m.intercept.oddsRatio, locale), ""],
            },
          ]}
          note={t.coefNote}
        />
        <ResultTable
          number={3}
          title={t.classification}
          labels={L}
          toolId={TOOL}
          head={[t.observed, t.predicted(0), t.predicted(1), t.correct]}
          rows={[
            { cells: ["0", fmtInt(c.tn, locale), fmtInt(c.fp, locale), pct(c.tn, c.fp)] },
            { cells: ["1", fmtInt(c.fn, locale), fmtInt(c.tp, locale), pct(c.tp, c.fn)] },
            { rule: true, cells: [t.overall, "", "", fmtPct(c.accuracy, locale)] },
          ]}
          note={t.classNote(fmtPct(c.sensitivity, locale), fmtPct(c.specificity, locale))}
        />
        {Math.min(m.events, nonEvents) < 10 * m.k ? (
          <Notice>
            <p>{t.eventsNote(Math.min(m.events, nonEvents), m.k)}</p>
          </Notice>
        ) : null}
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

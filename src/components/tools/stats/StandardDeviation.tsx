"use client";

import { useMemo, useState } from "react";
import { DataField } from "@/components/tools/kit/fields";
import { useNumbers, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell } from "@/components/tools/kit/results";
import { apa, it, symbols } from "@/lib/apa";
import { fmt, fmtInt } from "@/lib/format";
import { mean, sum, sumSquares } from "@/lib/stats/descriptive";
import { f2, type ToolProps } from "./shared";

const TOOL = "standard-deviation";
const MAX_ROWS = 100;

const T = {
  tr: {
    data: "Değerler",
    example: "12 15 11 18 14 13 16 10 17 14",
    sampleSd: "Örneklem standart sapması (s)",
    popSd: "Evren standart sapması (σ)",
    sampleVar: "Örneklem varyansı (s²)",
    popVar: "Evren varyansı (σ²)",
    steps: "Adım adım hesaplama",
    deviations: "Ortalamadan sapmalar",
    step: "Adım",
    formula: "Formül",
    result: "Sonuç",
    rows: ["Değerlerin toplamı", "Ortalama", "Sapmaların kareleri toplamı", "Örneklem varyansı", "Örneklem standart sapması", "Evren varyansı", "Evren standart sapması"],
    stepsNote: "Verileriniz bir örneklemse (genellikle böyledir) s ve s² raporlanır; yalnızca evrenin tamamını ölçtüyseniz σ kullanılır.",
    truncated: (shown: number, total: number) => `İlk ${shown} değer gösteriliyor; toplamlar ${total} değerin tamamıyla hesaplanmıştır.`,
    total: "Toplam",
  },
  en: {
    data: "Values",
    example: "12 15 11 18 14 13 16 10 17 14",
    sampleSd: "Sample standard deviation (s)",
    popSd: "Population standard deviation (σ)",
    sampleVar: "Sample variance (s²)",
    popVar: "Population variance (σ²)",
    steps: "Step-by-step calculation",
    deviations: "Deviations from the mean",
    step: "Step",
    formula: "Formula",
    result: "Result",
    rows: ["Sum of the values", "Mean", "Sum of squared deviations", "Sample variance", "Sample standard deviation", "Population variance", "Population standard deviation"],
    stepsNote: "If your data are a sample (they usually are), report s and s²; use σ only when you measured the whole population.",
    truncated: (shown: number, total: number) => `The first ${shown} values are shown; the totals use all ${total}.`,
    total: "Total",
  },
};

export default function StandardDeviation({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [text, setText] = useState("");
  const parsed = useNumbers(text);

  const analysis = useMemo(() => {
    const x = parsed.values;
    const n = x.length;
    if (n === 0) return { kind: "empty" as const };
    if (n < 2) return { kind: "error" as const, message: L.needValues(2) };
    const total = sum(x);
    const m = mean(x);
    const ss = sumSquares(x, m);
    return { kind: "ok" as const, x, n, total, m, ss, s2: ss / (n - 1), sigma2: ss / n };
  }, [parsed, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? text : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { x, n, total, m, ss, s2, sigma2 } = analysis;
    const v = (val: number, digits = 4) => fmt(val, locale, digits);
    output = (
      <Results>
        <KeyFigures
          items={[
            { label: t.sampleSd, value: v(Math.sqrt(s2)) },
            { label: t.popSd, value: v(Math.sqrt(sigma2)) },
            { label: t.sampleVar, value: v(s2) },
            { label: t.popVar, value: v(sigma2) },
          ]}
        />
        <ApaBox
          text={
            locale === "tr"
              ? apa`Değerlerin ortalaması ${it(S.M)} = ${f2(m, locale)}, standart sapması ${it(S.SD)} = ${f2(Math.sqrt(s2), locale)} olarak hesaplanmıştır (${it("n")} = ${n}).`
              : apa`The values had a mean of ${it(S.M)} = ${f2(m, locale)} and a standard deviation of ${it(S.SD)} = ${f2(Math.sqrt(s2), locale)} (${it("n")} = ${n}).`
          }
          labels={L}
          toolId={TOOL}
        />
        <ResultTable
          number={1}
          title={t.steps}
          labels={L}
          toolId={TOOL}
          head={[t.step, t.formula, t.result]}
          rows={[
            { cells: [`1. ${t.rows[0]}`, `Σx = ${v(total)}`, v(total)] },
            { cells: [`2. ${t.rows[1]}`, `x̄ = Σx / n = ${v(total)} / ${n}`, v(m)] },
            { cells: [`3. ${t.rows[2]}`, "SS = Σ(x − x̄)²", v(ss)] },
            { cells: [`4. ${t.rows[3]}`, `s² = SS / (n − 1) = ${v(ss)} / ${n - 1}`, v(s2)], rule: true },
            { cells: [`5. ${t.rows[4]}`, `s = √s²`, v(Math.sqrt(s2))] },
            { cells: [`6. ${t.rows[5]}`, `σ² = SS / N = ${v(ss)} / ${n}`, v(sigma2)], rule: true },
            { cells: [`7. ${t.rows[6]}`, "σ = √σ²", v(Math.sqrt(sigma2))] },
          ]}
          note={t.stepsNote}
        />
        <ResultTable
          number={2}
          title={t.deviations}
          labels={L}
          toolId={TOOL}
          head={["#", <i key="x">x</i>, <><i>x</i> − <i>x̄</i></>, <>(<i>x</i> − <i>x̄</i>)²</>]}
          rows={[
            ...x.slice(0, MAX_ROWS).map((val, i) => ({ cells: [String(i + 1), v(val), v(val - m), v((val - m) ** 2)] })),
            { cells: [t.total, v(total), v(0), v(ss)], rule: true },
          ]}
          note={n > MAX_ROWS ? t.truncated(MAX_ROWS, n) : undefined}
        />
        <p className="text-sm text-ink-3">
          <i>n</i> = {fmtInt(n, locale)}
        </p>
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => setText(t.example)}
      onClear={() => setText("")}
      input={<DataField label={t.data} value={text} onChange={setText} parsed={parsed} labels={L} rows={6} />}
      output={output}
    />
  );
}

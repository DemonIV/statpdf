"use client";

import { useMemo, useState } from "react";
import { Choice, NumberField } from "@/components/tools/kit/fields";
import { useNumber, useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { KeyFigures, Results, ToolShell } from "@/components/tools/kit/results";
import { fmt, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { chi2Inv, fInv, normalCdf, normalInv, normalSf, tInv } from "@/lib/stats/distributions";
import { ReferenceTable } from "./ReferenceTable";
import type { ToolProps } from "./shared";

// The four critical-value tables. Values are computed, not typed in, so
// they match the calculators to the last digit; the page is prerendered,
// so the full table is in the HTML.

/** α as tables print it: ",05", ",10", ",0025" (at least two decimals). */
const alphaText = (a: number, locale: Locale) => {
  const decimals = (String(a).split(".")[1] ?? "").length;
  return fmtUnit(a, locale, Math.max(2, Math.min(4, decimals)));
};

// ── z table ────────────────────────────────────────────────────────────

const Z_T = {
  tr: {
    z: "z değeri",
    title: "Standart normal dağılım: P(Z ≤ z)",
    below: "P(Z ≤ z)",
    above: "P(Z > z)",
    two: "Çift yönlü p",
    note: "Satır z'nin ilk ondalığını, sütun ikinci ondalığını verir. Negatif z için tablonun üst yarısını kullanın: −1,9 satırı ve 0,06 sütunu z = −1,96'dır.",
  },
  en: {
    z: "z value",
    title: "Standard normal distribution: P(Z ≤ z)",
    below: "P(Z ≤ z)",
    above: "P(Z > z)",
    two: "Two-tailed p",
    note: "The row gives z to one decimal, the column the second decimal. For negative z use the upper half: row −1.9 and column 0.06 give z = −1.96.",
  },
};

const Z_ROWS = [...Array.from({ length: 35 }, (_, i) => -(3.4 - i / 10)), ...Array.from({ length: 35 }, (_, i) => i / 10)];

export function ZTable({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = Z_T[locale];
  const [zText, setZText] = useState("");
  const z = useNumber(zText);
  useTrackResult("z-table", Number.isFinite(z) ? zText : null);

  const rows = useMemo(
    () =>
      Z_ROWS.map((r, i) => {
        const negative = i < 35;
        const head = negative ? `−${fmt(Math.abs(r), locale, 1)}` : fmt(r, locale, 1);
        const cells = Array.from({ length: 10 }, (_, c) => fmt(normalCdf(negative ? r - c / 100 : r + c / 100), locale, 4));
        return { head, cells };
      }),
    [locale],
  );

  let highlight = null;
  if (Number.isFinite(z) && Math.abs(z) < 3.5) {
    const abs = Math.round(Math.abs(z) * 100);
    const tenth = Math.floor(abs / 10);
    const col = abs % 10;
    const row = z < 0 ? 34 - tenth : 35 + tenth;
    highlight = { row, col };
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => setZText(locale === "tr" ? "1,96" : "1.96")}
      onClear={() => setZText("")}
      input={<div className="max-w-xs"><NumberField label={t.z} value={zText} onChange={setZText} /></div>}
      output={
        <Results>
          {Number.isFinite(z) ? (
            <KeyFigures
              items={[
                { label: t.below, value: fmt(normalCdf(z), locale, 4), mark: true },
                { label: t.above, value: fmt(normalSf(z), locale, 4) },
                { label: t.two, value: fmt(Math.min(1, 2 * normalSf(Math.abs(z))), locale, 4) },
              ]}
            />
          ) : null}
          <ReferenceTable
            title={t.title}
            corner="z"
            headRows={[Array.from({ length: 10 }, (_, c) => fmt(c / 100, locale, 2))]}
            rows={rows}
            highlight={highlight}
            labels={L}
            toolId="z-table"
            note={t.note}
          />
        </Results>
      }
    />
  );
}

// ── t table ────────────────────────────────────────────────────────────

const T_DF = [...Array.from({ length: 30 }, (_, i) => i + 1), 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 150, 200, 500, 1000, Infinity];
const T_ALPHA = [0.25, 0.1, 0.05, 0.025, 0.01, 0.005, 0.0025, 0.001, 0.0005];

const T_T = {
  tr: {
    title: "t dağılımının kritik değerleri",
    df: "Serbestlik derecesi (sd)",
    alpha: "Anlamlılık düzeyi (α)",
    tails: "Yön",
    one: "Tek yönlü",
    two: "Çift yönlü",
    critical: "Kritik t",
    note: "Üst başlık satırı tek yönlü, alt satır çift yönlü α değerleridir. Tabloda olmayan sd için hesaplanan kesin değer üstte verilir; vurgulu satır tablodaki en yakın küçük sd'dir.",
  },
  en: {
    title: "Critical values of the t distribution",
    df: "Degrees of freedom (df)",
    alpha: "Significance level (α)",
    tails: "Tails",
    one: "One-tailed",
    two: "Two-tailed",
    critical: "Critical t",
    note: "The upper header row gives one-tailed and the lower row two-tailed α. For a df not in the table the exact value is shown above; the highlighted row is the nearest smaller df.",
  },
};

export function TTable({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T_T[locale];
  const [dfText, setDfText] = useState("");
  const [aText, setAText] = useState(locale === "tr" ? "0,05" : "0.05");
  const [tails, setTails] = useState<"two" | "one">("two");
  const df = useNumber(dfText);
  const alpha = useNumber(aText);
  const valid = df > 0 && alpha > 0 && alpha < 1;
  useTrackResult("t-table", valid && dfText !== "" ? `${dfText}|${aText}|${tails}` : null);

  const rows = useMemo(
    () =>
      T_DF.map((d) => ({
        head: Number.isFinite(d) ? String(d) : "∞",
        cells: T_ALPHA.map((a) => fmt(Number.isFinite(d) ? tInv(1 - a, d) : normalInv(1 - a), locale, 3)),
      })),
    [locale],
  );

  const oneTail = tails === "two" ? alpha / 2 : alpha;
  const crit = valid ? tInv(1 - oneTail, df) : NaN;
  let highlight = null;
  if (valid) {
    let row = -1;
    T_DF.forEach((d, i) => {
      if (d <= df) row = i;
    });
    const col = T_ALPHA.findIndex((a) => Math.abs(a - oneTail) < 1e-9);
    if (row >= 0) highlight = { row, col };
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setDfText("24");
        setAText(locale === "tr" ? "0,05" : "0.05");
        setTails("two");
      }}
      onClear={() => setDfText("")}
      input={
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField label={t.df} value={dfText} onChange={setDfText} />
          <NumberField label={t.alpha} value={aText} onChange={setAText} />
          <Choice legend={t.tails} value={tails} onChange={setTails} options={[{ value: "two", label: t.two }, { value: "one", label: t.one }]} />
        </div>
      }
      output={
        <Results>
          {valid && dfText !== "" ? (
            <KeyFigures
              items={[
                { label: t.critical, value: `${tails === "two" ? "±" : ""}${fmt(crit, locale, 3)}`, mark: true },
                { label: t.df, value: String(df) },
                { label: "α", value: `${alphaText(alpha, locale)} (${tails === "two" ? t.two : t.one})` },
              ]}
            />
          ) : null}
          <ReferenceTable
            title={t.title}
            corner={locale === "tr" ? "sd \\ α" : "df \\ α"}
            headRows={[T_ALPHA.map((a) => alphaText(a, locale)), T_ALPHA.map((a) => alphaText(2 * a, locale))]}
            rows={rows}
            highlight={highlight}
            labels={L}
            toolId="t-table"
            note={t.note}
          />
        </Results>
      }
    />
  );
}

// ── χ² table ───────────────────────────────────────────────────────────

const C_ALPHA = [0.995, 0.99, 0.975, 0.95, 0.9, 0.1, 0.05, 0.025, 0.01, 0.005, 0.001];

const C_T = {
  tr: {
    title: "Ki-kare dağılımının kritik değerleri (sağ kuyruk alanı α)",
    df: "Serbestlik derecesi (sd)",
    alpha: "Anlamlılık düzeyi (α)",
    critical: "Kritik χ²",
    note: "Sütun başlıkları sağ kuyruktaki alandır: sd = 1 ve α = 0,05 için kritik değer 3,841'dir. Hesaplanan χ² bu değerden büyükse sonuç anlamlıdır.",
  },
  en: {
    title: "Critical values of the chi-square distribution (right-tail area α)",
    df: "Degrees of freedom (df)",
    alpha: "Significance level (α)",
    critical: "Critical χ²",
    note: "Column headings are the right-tail area: for df = 1 and α = 0.05 the critical value is 3.841. A computed χ² above it is significant.",
  },
};

export function ChiSquareTable({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = C_T[locale];
  const [dfText, setDfText] = useState("");
  const [aText, setAText] = useState(locale === "tr" ? "0,05" : "0.05");
  const df = useNumber(dfText);
  const alpha = useNumber(aText);
  const valid = df > 0 && alpha > 0 && alpha < 1;
  useTrackResult("chi-square-table", valid && dfText !== "" ? `${dfText}|${aText}` : null);

  const rows = useMemo(
    () =>
      Array.from({ length: 100 }, (_, i) => ({
        head: String(i + 1),
        cells: C_ALPHA.map((a) => fmt(chi2Inv(1 - a, i + 1), locale, 3)),
      })),
    [locale],
  );

  const crit = valid ? chi2Inv(1 - alpha, df) : NaN;
  const highlight =
    valid && Number.isInteger(df) && df <= 100 ? { row: df - 1, col: C_ALPHA.findIndex((a) => Math.abs(a - alpha) < 1e-9) } : null;

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setDfText("4");
        setAText(locale === "tr" ? "0,05" : "0.05");
      }}
      onClear={() => setDfText("")}
      input={
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField label={t.df} value={dfText} onChange={setDfText} />
          <NumberField label={t.alpha} value={aText} onChange={setAText} />
        </div>
      }
      output={
        <Results>
          {valid && dfText !== "" ? (
            <KeyFigures
              items={[
                { label: t.critical, value: fmt(crit, locale, 3), mark: true },
                { label: t.df, value: String(df) },
                { label: "α", value: alphaText(alpha, locale) },
              ]}
            />
          ) : null}
          <ReferenceTable
            title={t.title}
            corner={locale === "tr" ? "sd \\ α" : "df \\ α"}
            headRows={[C_ALPHA.map((a) => alphaText(a, locale))]}
            rows={rows}
            highlight={highlight}
            labels={L}
            toolId="chi-square-table"
            note={t.note}
          />
        </Results>
      }
    />
  );
}

// ── F table ────────────────────────────────────────────────────────────

const F_DF1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 24, 30, 40, 60, 120, Infinity];
const F_DF2 = [...Array.from({ length: 30 }, (_, i) => i + 1), 40, 60, 120, Infinity];

/** Upper critical F, with the limits used when a df is infinite. */
function fCritical(alpha: number, d1: number, d2: number): number {
  if (!Number.isFinite(d1) && !Number.isFinite(d2)) return 1;
  if (!Number.isFinite(d2)) return chi2Inv(1 - alpha, d1) / d1;
  if (!Number.isFinite(d1)) return d2 / chi2Inv(alpha, d2);
  return fInv(1 - alpha, d1, d2);
}

const F_T = {
  tr: {
    title: (a: string) => `F dağılımının kritik değerleri (α = ${a})`,
    alpha: "Anlamlılık düzeyi",
    df1: "Pay serbestlik derecesi (sd₁)",
    df2: "Payda serbestlik derecesi (sd₂)",
    critical: "Kritik F",
    note: "Sütunlar pay (sd₁, gruplar arası), satırlar payda (sd₂, gruplar içi) serbestlik derecesidir. Hesaplanan F kesişimdeki değerden büyükse sonuç anlamlıdır.",
  },
  en: {
    title: (a: string) => `Critical values of the F distribution (α = ${a})`,
    alpha: "Significance level",
    df1: "Numerator degrees of freedom (df₁)",
    df2: "Denominator degrees of freedom (df₂)",
    critical: "Critical F",
    note: "Columns are numerator (df₁, between groups) and rows denominator (df₂, within groups) degrees of freedom. A computed F above the value at the intersection is significant.",
  },
};

export function FTable({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = F_T[locale];
  const [level, setLevel] = useState<"0.05" | "0.01">("0.05");
  const [d1Text, setD1Text] = useState("");
  const [d2Text, setD2Text] = useState("");
  const d1 = useNumber(d1Text);
  const d2 = useNumber(d2Text);
  const alpha = Number(level);
  const valid = d1 > 0 && d2 > 0;
  useTrackResult("f-table", valid ? `${level}|${d1Text}|${d2Text}` : null);

  const rows = useMemo(
    () =>
      F_DF2.map((b) => ({
        head: Number.isFinite(b) ? String(b) : "∞",
        cells: F_DF1.map((a) => fmt(fCritical(alpha, a, b), locale, 2)),
      })),
    [alpha, locale],
  );

  const highlight = valid
    ? { row: F_DF2.findIndex((b) => b === d2), col: F_DF1.findIndex((a) => a === d1) }
    : null;

  return (
    <ToolShell
      labels={L}
      onExample={() => {
        setD1Text("2");
        setD2Text("27");
      }}
      onClear={() => {
        setD1Text("");
        setD2Text("");
      }}
      toolbar={
        <Choice
          legend={t.alpha}
          value={level}
          onChange={setLevel}
          options={(["0.05", "0.01"] as const).map((a) => ({ value: a, label: `α = ${alphaText(Number(a), locale)}` }))}
        />
      }
      input={
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField label={t.df1} value={d1Text} onChange={setD1Text} />
          <NumberField label={t.df2} value={d2Text} onChange={setD2Text} />
        </div>
      }
      output={
        <Results>
          {valid ? (
            <KeyFigures
              items={[
                { label: t.critical, value: fmt(fCritical(alpha, d1, d2), locale, 3), mark: true },
                { label: locale === "tr" ? "sd₁, sd₂" : "df₁, df₂", value: `${d1}, ${d2}` },
              ]}
            />
          ) : null}
          <ReferenceTable
            title={t.title(alphaText(alpha, locale))}
            corner={locale === "tr" ? "sd₂ \\ sd₁" : "df₂ \\ df₁"}
            headRows={[F_DF1.map((a) => (Number.isFinite(a) ? String(a) : "∞"))]}
            rows={rows}
            highlight={highlight && highlight.row >= 0 && highlight.col >= 0 ? highlight : null}
            labels={L}
            toolId="f-table"
            note={t.note}
          />
        </Results>
      }
    />
  );
}

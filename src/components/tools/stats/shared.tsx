"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";
import type { AlphaText } from "@/components/tools/kit/fields";
import { NumberField, TextField } from "@/components/tools/kit/fields";
import type { KitLabels } from "@/components/tools/kit/labels";
import { Notice, ResultTable } from "@/components/tools/kit/results";
import { apa, apaP, symbols, type ApaText } from "@/lib/apa";
import { fmt, fmtP } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { toolPath } from "@/lib/i18n/routes";
import type { Pairwise } from "@/lib/stats/anova";
import { shapiroWilk } from "@/lib/stats/normality";
import type { Summary } from "@/lib/stats/ttests";
import { getTool } from "@/lib/tools/registry";

export interface ToolProps {
  locale: Locale;
}

export const alphaOf = (text: AlphaText): number => Number(text);

/** "%95" / "95%" for a confidence level. */
export function levelText(level: number, locale: Locale): string {
  const pct = Math.round(level * 100);
  return locale === "tr" ? `%${pct}` : `${pct}%`;
}

export const f2 = (v: number, locale: Locale) => fmt(v, locale, 2);

/** A value as the user typed it: whole numbers without decimals, others with two. */
export const fv = (v: number, locale: Locale) => fmt(v, locale, Number.isInteger(v) ? 0 : 2);

/**
 * "Deney grubunun" / "the Treatment group": a group name ready to start a
 * sentence, without guessing Turkish suffixes for arbitrary names.
 */
export function groupOf(name: string, locale: Locale): string {
  const n = name.trim();
  if (locale === "tr") return /grubu$/i.test(n) ? `${n}nun` : `${n} grubunun`;
  return /group$/i.test(n) ? `the ${n}` : `the ${n} group`;
}

/** Same as groupOf in the ablative ("grubundan") for comparisons. */
export function groupFrom(name: string, locale: Locale): string {
  const n = name.trim();
  if (locale === "tr") return /grubu$/i.test(n) ? `${n}ndan` : `${n} grubundan`;
  return /group$/i.test(n) ? `the ${n}` : `the ${n} group`;
}

/** "Deney grubundaki" / "in the Treatment group". */
export function groupIn(name: string, locale: Locale): string {
  const n = name.trim();
  if (locale === "tr") return /grubu$/i.test(n) ? `${n}ndaki` : `${n} grubundaki`;
  return /group$/i.test(n) ? `in the ${n}` : `in the ${n} group`;
}

/** Capitalizes the first letter (English sentences that start with "the …"). */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Text of a confidence interval: "[1,23; 4,56]" / "[1.23, 4.56]". */
export function ciText(lo: string, hi: string, locale: Locale): string {
  return locale === "tr" ? `[${lo}; ${hi}]` : `[${lo}, ${hi}]`;
}

export function ToolLink({ id, locale, children }: { id: string; locale: Locale; children: ReactNode }) {
  return (
    <Link href={toolPath(getTool(id), locale)} className="link">
      {children}
    </Link>
  );
}

/**
 * Flags groups whose Shapiro-Wilk test rejects normality while samples are
 * small enough for that to matter, and points to the rank-based test.
 */
export function NormalityHint({
  groups,
  alternativeId,
  alternativeName,
  locale,
}: {
  groups: { name: string; values: number[] }[];
  /** A rank-based alternative to suggest, when there is one. */
  alternativeId?: string;
  alternativeName?: string;
  locale: Locale;
}) {
  const flagged = groups
    .filter((g) => g.values.length >= 3 && g.values.length < 50)
    .map((g) => ({ name: g.name, test: shapiroWilk(g.values) }))
    .filter((g) => g.test.p < 0.05);
  if (flagged.length === 0) return null;
  const list = flagged.map((g) => `${g.name} (W = ${fmt(g.test.statistic, locale, 2)}, p = ${fmtP(g.test.p, locale)})`).join(", ");
  return (
    <Notice tone="warn">
      {locale === "tr" ? (
        <p>
          Shapiro-Wilk testine göre şu verilerde normal dağılımdan anlamlı sapma var: {list}.{" "}
          {alternativeId && alternativeName ? (
            <>
              Örneklem küçükse{" "}
              <ToolLink id={alternativeId} locale={locale}>
                {alternativeName}
              </ToolLink>{" "}
              sonucunu da raporlamayı düşünün.
            </>
          ) : (
            "Örneklem küçükse sonucu dikkatle yorumlayın."
          )}
        </p>
      ) : (
        <p>
          According to the Shapiro-Wilk test, these data deviate significantly from normality: {list}.{" "}
          {alternativeId && alternativeName ? (
            <>
              With small samples, consider reporting the{" "}
              <ToolLink id={alternativeId} locale={locale}>
                {alternativeName}
              </ToolLink>{" "}
              as well.
            </>
          ) : (
            "With small samples, interpret the result with care."
          )}
        </p>
      )}
    </Notice>
  );
}

export interface SummaryDraft {
  name: string;
  mean: string;
  sd: string;
  n: string;
}

/** Reads mean, sd and n typed into fields; null until all three are valid. */
export function readSummary(draft: SummaryDraft, parse: (s: string) => number): Summary | null {
  const mean = parse(draft.mean);
  const sd = parse(draft.sd);
  const n = parse(draft.n);
  if (!Number.isFinite(mean) || !Number.isFinite(sd) || sd < 0 || !Number.isInteger(n) || n < 2) return null;
  return { mean, sd, n };
}

export function summaryErrors(draft: SummaryDraft, parse: (s: string) => number, locale: Locale) {
  const bad = (s: string) => s.trim() !== "" && !Number.isFinite(parse(s));
  const sd = parse(draft.sd);
  const n = parse(draft.n);
  return {
    mean: bad(draft.mean) ? (locale === "tr" ? "Sayı girin." : "Enter a number.") : null,
    sd: bad(draft.sd) || (Number.isFinite(sd) && sd < 0) ? (locale === "tr" ? "Sıfır ya da pozitif bir sayı girin." : "Enter zero or a positive number.") : null,
    n:
      draft.n.trim() !== "" && (!Number.isInteger(n) || n < 2)
        ? locale === "tr"
          ? "En az 2 olan bir tam sayı girin."
          : "Enter a whole number of at least 2."
        : null,
  };
}

/** Name, mean, standard deviation and n of one group. */
export function SummaryFields({
  draft,
  onChange,
  labels,
  parse,
  locale,
  showName = true,
  nameLabel,
}: {
  draft: SummaryDraft;
  onChange: (draft: SummaryDraft) => void;
  labels: KitLabels;
  parse: (s: string) => number;
  locale: Locale;
  showName?: boolean;
  nameLabel?: string;
}) {
  const errors = summaryErrors(draft, parse, locale);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {showName ? (
        <TextField
          label={nameLabel ?? labels.groupLabel}
          value={draft.name}
          onChange={(name) => onChange({ ...draft, name })}
          className="sm:col-span-2"
        />
      ) : null}
      <NumberField label={labels.mean} value={draft.mean} onChange={(mean) => onChange({ ...draft, mean })} error={errors.mean} />
      <NumberField label={labels.sd} value={draft.sd} onChange={(sd) => onChange({ ...draft, sd })} error={errors.sd} />
      <NumberField label={labels.n} value={draft.n} onChange={(n) => onChange({ ...draft, n })} error={errors.n} className="sm:col-span-2" />
    </div>
  );
}

// ── Pairwise comparisons (post hoc) ─────────────────────────────────────

/** Sentence listing the significant pairs found by a post hoc procedure. */
export function pairwiseSentence(
  pairs: Pairwise[],
  names: string[],
  alpha: number,
  method: string,
  locale: Locale,
): ApaText {
  const sig = pairs.filter((p) => p.p < alpha);
  const items = sig.map((p) => apa`${names[p.a]} ${locale === "tr" ? "ile" : "and"} ${names[p.b]} (${apaP(p.p, locale)})`);
  if (locale === "tr") {
    if (sig.length === 0) return apa`${method} sonuçlarına göre ikili karşılaştırmaların hiçbiri anlamlı değildir.`;
    return apa`${method} sonuçlarına göre ${joinWith(items, ", ", " ve ")} arasındaki ${sig.length === 1 ? "fark" : "farklar"} anlamlıdır.`;
  }
  if (sig.length === 0) return apa`${method} showed no significant pairwise differences.`;
  return apa`${method} showed ${sig.length === 1 ? "a significant difference" : "significant differences"} between ${joinWith(items, ", between ", " and between ")}.`;
}

function joinWith(items: ApaText[], separator: string, last: string): ApaText {
  const out: ApaText = [];
  items.forEach((item, i) => {
    if (i > 0) out.push(i === items.length - 1 ? last : separator);
    out.push(...item);
  });
  return out;
}

/** Table of pairwise comparisons; significant rows are highlighted. */
export function PairwiseTable({
  number,
  title,
  pairs,
  names,
  alpha,
  statistic,
  labels,
  toolId,
  locale,
  level,
  diffLabel,
  note,
}: {
  number: number;
  title: string;
  pairs: Pairwise[];
  names: string[];
  alpha: number;
  /** Symbol of the test statistic column: q, t or z. */
  statistic: string;
  labels: KitLabels;
  toolId: string;
  locale: Locale;
  level: number;
  diffLabel: string;
  note?: string;
}) {
  const S = symbols(locale);
  const withCi = pairs.some((p) => Number.isFinite(p.ciLower) && Number.isFinite(p.ciUpper));
  return (
    <ResultTable
      number={number}
      title={title}
      labels={labels}
      toolId={toolId}
      head={[
        locale === "tr" ? "Karşılaştırma" : "Comparison",
        diffLabel,
        <i key="se">{S.SE}</i>,
        <i key="st">{statistic}</i>,
        <i key="p">p</i>,
        ...(withCi ? [`${levelText(level, locale)} ${S.CI}`] : []),
      ]}
      rows={pairs.map((p) => ({
        highlight: p.p < alpha,
        cells: [
          `${names[p.a]} – ${names[p.b]}`,
          f2(p.diff, locale),
          f2(p.se, locale),
          f2(p.statistic, locale),
          fmtP(p.p, locale),
          ...(withCi ? [ciText(f2(p.ciLower, locale), f2(p.ciUpper, locale), locale)] : []),
        ],
      }))}
      note={note}
    />
  );
}

// ── Regression helpers ──────────────────────────────────────────────────

export function regressionMessage(reason: string, locale: Locale): string {
  const tr: Record<string, string> = {
    collinear: "Bağımsız değişkenler arasında tam (ya da neredeyse tam) çoklu bağlantı var; bir değişkeni çıkarın.",
    "too-few-cases": "Gözlem sayısı, değişken sayısına göre çok az.",
    constant: "Değişkenlerden biri sabit (tüm değerleri aynı) ya da bağımlı değişkenin tek bir sınıfı var.",
    "not-binary": "Bağımlı değişken yalnızca 0 ve 1 değerlerini almalı.",
    separation: "Model yakınsamadı: bir bağımsız değişken sonucu tam olarak ayırıyor (tam ayrışma). Değişkeni çıkarın ya da veriyi artırın.",
  };
  const en: Record<string, string> = {
    collinear: "The predictors are perfectly (or almost perfectly) collinear; remove one of them.",
    "too-few-cases": "There are too few cases for this many variables.",
    constant: "A variable is constant (all values equal), or the outcome has only one class.",
    "not-binary": "The outcome must take only the values 0 and 1.",
    separation: "The model did not converge: a predictor separates the outcome completely. Remove it or add data.",
  };
  return (locale === "tr" ? tr : en)[reason] ?? (locale === "tr" ? "Model hesaplanamadı." : "The model could not be fitted.");
}

/** Chooses the outcome column and the predictors from a pasted table. */
export function VariablePicker({
  names,
  outcome,
  onOutcome,
  predictors,
  onPredictors,
  locale,
}: {
  names: string[];
  outcome: number;
  onOutcome: (index: number) => void;
  predictors: number[];
  onPredictors: (indexes: number[]) => void;
  locale: Locale;
}) {
  const id = useId();
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,16rem)_1fr]">
      <div>
        <label htmlFor={id} className="field-label">
          {locale === "tr" ? "Bağımlı değişken" : "Outcome (dependent variable)"}
        </label>
        <select id={id} className="control" value={outcome} onChange={(e) => onOutcome(Number(e.target.value))}>
          {names.map((name, i) => (
            <option key={i} value={i}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="field-label">{locale === "tr" ? "Bağımsız değişkenler" : "Predictors"}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {names.map((name, i) =>
            i === outcome ? null : (
              <label key={i} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--cobalt)]"
                  checked={predictors.includes(i)}
                  onChange={(e) => onPredictors(e.target.checked ? [...predictors, i].sort((a, b) => a - b) : predictors.filter((k) => k !== i))}
                />
                {name}
              </label>
            ),
          )}
        </div>
      </fieldset>
    </div>
  );
}

/** Deterministic pseudo-random numbers for example data (same on server and client). */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Standard normal draw from two uniforms (Box-Muller). */
export function gauss(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** Outcome and predictor columns of a pasted table, falling back to sensible defaults. */
export function resolveVariables(
  table: { columns: number[][]; headers: string[] },
  outcomeChoice: number,
  predictorChoice: number[] | null,
  fallbackName: (j: number) => string,
): { names: string[]; outcome: number; predictors: number[] } {
  const k = table.columns.length;
  const names = table.columns.map((_, j) => table.headers[j]?.trim() || fallbackName(j + 1));
  const outcome = Math.min(outcomeChoice, Math.max(0, k - 1));
  const predictors = (predictorChoice ?? names.map((_, j) => j)).filter((j) => j < k && j !== outcome);
  return { names, outcome, predictors };
}

/** "a, b ve c" / "a, b and c" for sentence fragments. */
export function joinApaList(items: ApaText[], locale: Locale): ApaText {
  return joinWith(items, ", ", locale === "tr" ? " ve " : " and ");
}

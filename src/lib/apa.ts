import { fmt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Magnitude } from "@/lib/stats/effect";

// Report sentences in APA 7 style. A sentence is a list of parts so that
// statistical symbols (t, p, M, SD…) can be set in italics when the text is
// pasted into a word processor; Greek letters stay upright, as APA asks.

export type ApaPart = string | { i: string };
export type ApaText = ApaPart[];

/** An italic symbol. */
export const it = (symbol: string): ApaPart => ({ i: symbol });

type Piece = string | number | ApaPart | ApaText | null | undefined | false;

function push(out: ApaText, piece: Piece): void {
  if (piece === null || piece === undefined || piece === false || piece === "") return;
  if (Array.isArray(piece)) {
    for (const p of piece) push(out, p);
    return;
  }
  const part: ApaPart = typeof piece === "number" ? String(piece) : piece;
  const last = out[out.length - 1];
  if (typeof part === "string" && typeof last === "string") out[out.length - 1] = last + part;
  else out.push(part);
}

/**
 * Tagged template that builds an ApaText:
 * apa`${it("t")}(${df}) = ${t}, ${apaP(p, locale)}`.
 */
export function apa(strings: TemplateStringsArray, ...values: Piece[]): ApaText {
  const out: ApaText = [];
  strings.forEach((s, i) => {
    push(out, s);
    if (i < values.length) push(out, values[i]);
  });
  return out;
}

/** Concatenates sentences or fragments with a separator. */
export function joinApa(items: ApaText[], separator = " "): ApaText {
  const out: ApaText = [];
  items.forEach((item, i) => {
    if (i > 0) push(out, separator);
    push(out, item);
  });
  return out;
}

export function apaPlain(text: ApaText): string {
  return text.map((p) => (typeof p === "string" ? p : p.i)).join("");
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function apaHtml(text: ApaText): string {
  return text.map((p) => (typeof p === "string" ? escapeHtml(p) : `<i>${escapeHtml(p.i)}</i>`)).join("");
}

// ── Common fragments ───────────────────────────────────────────────────

/** Symbols that differ between the languages. */
export function symbols(locale: Locale) {
  return locale === "tr"
    ? { M: "Ort.", SD: "SS", SE: "SH", Mdn: "Mdn", CI: "GA", n: "n", N: "N" }
    : { M: "M", SD: "SD", SE: "SE", Mdn: "Mdn", CI: "CI", n: "n", N: "N" };
}

/** "p = ,021", "p < .001". */
export function apaP(p: number, locale: Locale): ApaText {
  const s = fmtP(p, locale);
  return apa`${it("p")} ${s.startsWith("<") ? s : `= ${s}`}`;
}

/** Degrees of freedom: integers as they are, Welch-type values with two decimals. */
export function fmtDf(df: number, locale: Locale): string {
  return Number.isInteger(df) ? String(df) : fmt(df, locale, 2);
}

/** "95% CI [1.23, 4.56]" / "%95 GA [1,23; 4,56]". */
export function apaCi(lower: number, upper: number, level: number, locale: Locale, digits = 2): ApaText {
  const pct = Math.round(level * 100);
  const lo = fmt(lower, locale, digits);
  const hi = fmt(upper, locale, digits);
  return locale === "tr" ? apa`%${pct} GA [${lo}; ${hi}]` : apa`${pct}% CI [${lo}, ${hi}]`;
}

/** The same interval written for a bounded statistic (no leading zeros). */
export function apaCiUnit(lower: number, upper: number, level: number, locale: Locale, digits = 2): ApaText {
  const pct = Math.round(level * 100);
  const lo = fmtUnit(lower, locale, digits);
  const hi = fmtUnit(upper, locale, digits);
  return locale === "tr" ? apa`%${pct} GA [${lo}; ${hi}]` : apa`${pct}% CI [${lo}, ${hi}]`;
}

/** "(M = 78.40, SD = 9.12)" for a group. */
export function apaMeanSd(mean: number, sd: number, locale: Locale, digits = 2): ApaText {
  const s = symbols(locale);
  return apa`(${it(s.M)} = ${fmt(mean, locale, digits)}, ${it(s.SD)} = ${fmt(sd, locale, digits)})`;
}

const magnitudeWords: Record<Locale, Record<Magnitude, string>> = {
  tr: { negligible: "önemsiz", small: "küçük", medium: "orta", large: "büyük" },
  en: { negligible: "negligible", small: "small", medium: "medium", large: "large" },
};

export function magnitudeWord(m: Magnitude, locale: Locale): string {
  return magnitudeWords[locale][m];
}

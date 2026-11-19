import type { Locale } from "@/lib/i18n/config";

// Number formatting for results. Turkish output uses a decimal comma; both
// languages follow APA 7 and drop the leading zero of values that cannot
// exceed 1 (p, r, R², η²…): "p = ,021" / "p = .021", but "d = 0,89".

const MINUS = "−";

/** Fixed-decimal number with the locale's decimal separator. */
export function fmt(value: number | null | undefined, locale: Locale, digits = 3): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (!Number.isFinite(value)) return value > 0 ? "∞" : `${MINUS}∞`;
  let s = value.toFixed(digits);
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1);
  if (locale === "tr") s = s.replace(".", ",");
  return s.replace("-", MINUS);
}

/** Like `fmt`, but switches to scientific notation for very small or large values. */
export function fmtSmart(value: number, locale: Locale, digits = 4): string {
  if (!Number.isFinite(value)) return fmt(value, locale, digits);
  const abs = Math.abs(value);
  if (abs !== 0 && (abs < 10 ** -digits || abs >= 1e9)) {
    let s = value.toExponential(3);
    if (locale === "tr") s = s.replace(".", ",");
    return s.replace("-", MINUS).replace(`e${MINUS}`, "e-");
  }
  return fmt(value, locale, digits);
}

/** Integer with thousands separators. */
export function fmtInt(value: number, locale: Locale): string {
  if (!Number.isFinite(value)) return fmt(value, locale, 0);
  return new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

/** Removes the leading zero APA omits for bounded statistics: "0,42" → ",42". */
function dropLeadingZero(s: string): string {
  return s.replace(/^(−?)0([.,])/, "$1$2");
}

/** p-value as it appears in a table cell: ".021" / ",021" / "< .001". */
export function fmtP(p: number, locale: Locale): string {
  if (p === null || p === undefined || Number.isNaN(p)) return "—";
  if (p < 0.001) return locale === "tr" ? "< ,001" : "< .001";
  const s = Math.min(p, 1).toFixed(3);
  return dropLeadingZero(locale === "tr" ? s.replace(".", ",") : s);
}

/** p-value inside a sentence: "p = .021" or "p < .001". */
export function pText(p: number, locale: Locale): string {
  const s = fmtP(p, locale);
  return s.startsWith("<") ? `p ${s}` : `p = ${s}`;
}

/** Statistic bounded by ±1 (r, R², η², α…), without the leading zero. */
export function fmtUnit(value: number, locale: Locale, digits = 3): string {
  return dropLeadingZero(fmt(value, locale, digits));
}

export function fmtPct(value: number, locale: Locale, digits = 1): string {
  if (!Number.isFinite(value)) return "—";
  const s = fmt(value * 100, locale, digits);
  return locale === "tr" ? `%${s}` : `${s}%`;
}

export function formatBytes(bytes: number, locale: Locale): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  const digits = i === 0 ? 0 : v < 10 ? 2 : 1;
  return `${fmt(v, locale, digits)} ${units[i]}`;
}

/** Joins a list as "a, b and c" / "a, b ve c". */
export function joinList(items: string[], locale: Locale): string {
  if (items.length <= 1) return items.join("");
  const and = locale === "tr" ? "ve" : "and";
  return `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}

/** "17 Kasım 2026" / "17 November 2026" from an ISO date (YYYY-MM-DD). */
export function formatDate(iso: string, locale: Locale): string {
  // Fixed time zone so the server and every visitor render the same string.
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

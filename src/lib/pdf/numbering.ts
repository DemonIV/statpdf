// Page number text, free of dependencies so the page numbers screen can
// show its format choices before pdf-lib is loaded.

export type NumberFormat = "n" | "n-of-total" | "page-n" | "page-n-of-total";

export interface NumberStyle {
  format: NumberFormat;
  /** The word before the number in the "page" formats: "Sayfa", "Page". */
  label: string;
  numerals: "arabic" | "roman";
}

const ROMAN: [number, string][] = [
  [1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"],
  [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
];

/** Lower-case Roman numerals, as used for a thesis's front matter. Falls back to digits outside 1…3999. */
export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return String(n);
  let rest = n;
  let out = "";
  for (const [value, symbol] of ROMAN) {
    while (rest >= value) {
      out += symbol;
      rest -= value;
    }
  }
  return out;
}

export function pageNumberText(n: number, total: number, options: NumberStyle): string {
  const show = (v: number) => (options.numerals === "roman" ? toRoman(v) : String(v));
  switch (options.format) {
    case "n":
      return show(n);
    case "n-of-total":
      return `${show(n)} / ${show(total)}`;
    case "page-n":
      return `${options.label} ${show(n)}`;
    case "page-n-of-total":
      return `${options.label} ${show(n)} / ${show(total)}`;
  }
}

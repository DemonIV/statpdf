export const locales = ["tr", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "tr";

/** Search engines with no matching language get the English pages. */
export const xDefaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  tr: "Türkçe",
  en: "English",
};

export const ogLocales: Record<Locale, string> = {
  tr: "tr_TR",
  en: "en_US",
};

export function otherLocale(locale: Locale): Locale {
  return locale === "tr" ? "en" : "tr";
}

/** Picks the value for the active locale from a `{ tr, en }` pair. */
export function pick<T>(pair: Record<Locale, T>, locale: Locale): T {
  return pair[locale];
}

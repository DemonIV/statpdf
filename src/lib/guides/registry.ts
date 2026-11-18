import type { Locale } from "@/lib/i18n/config";

export interface GuideDef {
  id: string;
  slug: Record<Locale, string>;
  /** ISO date of publication, shown on the page and in structured data. */
  published: string;
  /** Tool ids worth linking from the article. */
  relatedTools: string[];
}

export const guides: GuideDef[] = [
  {
    id: "choosing-a-test",
    slug: { tr: "hangi-istatistik-testi-ne-zaman-kullanilir", en: "how-to-choose-a-statistical-test" },
    published: "2026-11-17",
    relatedTools: ["test-selector", "independent-t-test", "one-way-anova", "chi-square-independence", "correlation"],
  },
  {
    id: "p-value",
    slug: { tr: "p-degeri-nedir-nasil-yorumlanir", en: "what-is-a-p-value" },
    published: "2026-11-17",
    relatedTools: ["p-value", "effect-size", "confidence-interval", "power-analysis"],
  },
  {
    id: "apa-reporting",
    slug: { tr: "apa-7-istatistik-sonuclari-raporlama", en: "reporting-statistics-in-apa-7" },
    published: "2026-11-17",
    relatedTools: ["independent-t-test", "one-way-anova", "correlation", "chi-square-independence", "linear-regression"],
  },
  {
    id: "normality",
    slug: { tr: "normallik-varsayimi-nasil-kontrol-edilir", en: "how-to-check-normality" },
    published: "2026-11-17",
    relatedTools: ["normality-test", "descriptive-statistics", "mann-whitney-u", "kruskal-wallis"],
  },
  {
    id: "sample-size",
    slug: { tr: "orneklem-buyuklugu-ve-guc-analizi", en: "sample-size-and-power-analysis" },
    published: "2026-11-17",
    relatedTools: ["sample-size", "power-analysis", "effect-size"],
  },
  {
    id: "thesis-pdf",
    slug: { tr: "tez-pdf-dosyasi-teslime-hazirlama", en: "preparing-a-thesis-pdf-for-submission" },
    published: "2026-11-17",
    relatedTools: ["merge-pdf", "page-numbers", "compress-pdf", "organize-pdf", "pdf-metadata"],
  },
];

export function findGuideBySlug(locale: Locale, slug: string): GuideDef | undefined {
  return guides.find((g) => g.slug[locale] === slug);
}

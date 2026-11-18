import type { Locale } from "@/lib/i18n/config";

// The single source of truth for which tools exist. Adding a tool means:
// one entry here, its copy in src/content/tools, and a component mapped in
// src/components/tools/ToolRenderer.tsx.

export type ToolCategory = "stats" | "pdf";

export type StatsGroup =
  | "descriptive"
  | "parametric"
  | "nonparametric"
  | "relationship"
  | "measurement"
  | "probability"
  | "helper";

export type PdfGroup = "organize" | "convert" | "edit" | "secure";

export type ToolGroup = StatsGroup | PdfGroup;

export interface ToolDef {
  /** Stable key; never shown to users and never changes. */
  id: string;
  category: ToolCategory;
  group: ToolGroup;
  slug: Record<Locale, string>;
  /** Featured on the home page. */
  popular?: boolean;
  /** Shown with an "experimental" label and an explanation of its limits. */
  experimental?: boolean;
}

const stats = (
  id: string,
  group: StatsGroup,
  tr: string,
  en: string,
  flags: Partial<Pick<ToolDef, "popular" | "experimental">> = {},
): ToolDef => ({ id, category: "stats", group, slug: { tr, en }, ...flags });

const pdf = (
  id: string,
  group: PdfGroup,
  tr: string,
  en: string,
  flags: Partial<Pick<ToolDef, "popular" | "experimental">> = {},
): ToolDef => ({ id, category: "pdf", group, slug: { tr, en }, ...flags });

export const tools: ToolDef[] = [
  // ── Statistics ────────────────────────────────────────────────────────
  stats("descriptive-statistics", "descriptive", "tanimlayici-istatistikler", "descriptive-statistics", { popular: true }),
  stats("standard-deviation", "descriptive", "standart-sapma-hesaplama", "standard-deviation-calculator"),
  stats("normality-test", "descriptive", "normallik-testi", "normality-test", { popular: true }),
  stats("z-score", "descriptive", "z-puani-hesaplama", "z-score-calculator"),

  stats("one-sample-t-test", "parametric", "tek-orneklem-t-testi", "one-sample-t-test"),
  stats("independent-t-test", "parametric", "bagimsiz-orneklem-t-testi", "independent-samples-t-test", { popular: true }),
  stats("paired-t-test", "parametric", "eslestirilmis-orneklem-t-testi", "paired-samples-t-test"),
  stats("one-way-anova", "parametric", "tek-yonlu-anova", "one-way-anova", { popular: true }),
  stats("repeated-measures-anova", "parametric", "tekrarli-olcumler-anova", "repeated-measures-anova"),
  stats("two-way-anova", "parametric", "iki-yonlu-anova", "two-way-anova"),
  stats("proportion-test", "parametric", "oran-testi", "proportion-z-test"),

  stats("mann-whitney-u", "nonparametric", "mann-whitney-u-testi", "mann-whitney-u-test"),
  stats("wilcoxon-signed-rank", "nonparametric", "wilcoxon-isaretli-siralar-testi", "wilcoxon-signed-rank-test"),
  stats("kruskal-wallis", "nonparametric", "kruskal-wallis-testi", "kruskal-wallis-test"),
  stats("friedman", "nonparametric", "friedman-testi", "friedman-test"),
  stats("chi-square-independence", "nonparametric", "ki-kare-bagimsizlik-testi", "chi-square-test-of-independence", { popular: true }),
  stats("chi-square-goodness", "nonparametric", "ki-kare-uygunluk-testi", "chi-square-goodness-of-fit"),
  stats("mcnemar", "nonparametric", "mcnemar-testi", "mcnemar-test"),

  stats("correlation", "relationship", "korelasyon-hesaplama", "correlation-calculator", { popular: true }),
  stats("linear-regression", "relationship", "basit-dogrusal-regresyon", "simple-linear-regression"),
  stats("multiple-regression", "relationship", "coklu-dogrusal-regresyon", "multiple-linear-regression"),
  stats("logistic-regression", "relationship", "lojistik-regresyon", "logistic-regression"),

  stats("cronbach-alpha", "measurement", "cronbach-alfa-hesaplama", "cronbach-alpha-calculator", { popular: true }),
  stats("cohen-kappa", "measurement", "cohen-kappa-hesaplama", "cohens-kappa-calculator"),
  stats("sample-size", "measurement", "orneklem-buyuklugu-hesaplama", "sample-size-calculator", { popular: true }),
  stats("power-analysis", "measurement", "guc-analizi", "power-analysis"),
  stats("effect-size", "measurement", "etki-buyuklugu-hesaplama", "effect-size-calculator"),
  stats("confidence-interval", "measurement", "guven-araligi-hesaplama", "confidence-interval-calculator"),

  stats("distribution-calculator", "probability", "olasilik-dagilimi-hesaplama", "probability-distribution-calculator"),
  stats("p-value", "probability", "p-degeri-hesaplama", "p-value-calculator", { popular: true }),
  stats("z-table", "probability", "z-tablosu", "z-table"),
  stats("t-table", "probability", "t-tablosu", "t-table"),
  stats("chi-square-table", "probability", "ki-kare-tablosu", "chi-square-table"),
  stats("f-table", "probability", "f-tablosu", "f-table"),

  stats("test-selector", "helper", "hangi-istatistik-testi", "which-statistical-test", { popular: true }),

  // ── PDF ───────────────────────────────────────────────────────────────
  pdf("merge-pdf", "organize", "pdf-birlestir", "merge-pdf", { popular: true }),
  pdf("split-pdf", "organize", "pdf-bol", "split-pdf", { popular: true }),
  pdf("organize-pdf", "organize", "pdf-sayfalarini-duzenle", "organize-pdf-pages"),
  pdf("rotate-pdf", "organize", "pdf-dondur", "rotate-pdf"),
  pdf("delete-pages", "organize", "pdf-sayfa-sil", "delete-pdf-pages"),
  pdf("extract-pages", "organize", "pdf-sayfa-cikar", "extract-pdf-pages"),
  pdf("crop-pdf", "organize", "pdf-kirp", "crop-pdf"),

  pdf("pdf-to-image", "convert", "pdf-jpg-donusturme", "pdf-to-jpg", { popular: true }),
  pdf("image-to-pdf", "convert", "jpg-pdf-donusturme", "jpg-to-pdf", { popular: true }),
  pdf("pdf-to-text", "convert", "pdf-metin-cikar", "pdf-to-text"),
  pdf("pdf-to-word", "convert", "pdf-word-donusturme", "pdf-to-word", { experimental: true }),
  pdf("ocr-pdf", "convert", "pdf-ocr", "ocr-pdf", { experimental: true }),

  pdf("edit-pdf", "edit", "pdf-duzenle", "edit-pdf", { popular: true }),
  pdf("sign-pdf", "edit", "pdf-imzala", "sign-pdf", { popular: true }),
  pdf("watermark-pdf", "edit", "pdf-filigran-ekle", "add-watermark-to-pdf"),
  pdf("page-numbers", "edit", "pdf-sayfa-numarasi-ekle", "add-page-numbers-to-pdf"),
  pdf("pdf-metadata", "edit", "pdf-meta-veri-duzenle", "edit-pdf-metadata"),

  pdf("compress-pdf", "secure", "pdf-sikistir", "compress-pdf", { popular: true }),
  pdf("protect-pdf", "secure", "pdf-sifrele", "protect-pdf"),
  pdf("unlock-pdf", "secure", "pdf-sifre-kaldir", "unlock-pdf"),
];

export const statsGroups: StatsGroup[] = [
  "descriptive",
  "parametric",
  "nonparametric",
  "relationship",
  "measurement",
  "probability",
  "helper",
];

export const pdfGroups: PdfGroup[] = ["organize", "convert", "edit", "secure"];

const byId = new Map(tools.map((t) => [t.id, t]));

export function getTool(id: string): ToolDef {
  const tool = byId.get(id);
  if (!tool) throw new Error(`Unknown tool id: ${id}`);
  return tool;
}

export function findToolBySlug(
  category: ToolCategory,
  locale: Locale,
  slug: string,
): ToolDef | undefined {
  return tools.find((t) => t.category === category && t.slug[locale] === slug);
}

export function toolsIn(category: ToolCategory, group?: ToolGroup): ToolDef[] {
  return tools.filter((t) => t.category === category && (!group || t.group === group));
}

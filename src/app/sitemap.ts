import type { MetadataRoute } from "next";
import { legalPageIds } from "@/content/legal";
import { guides } from "@/lib/guides/registry";
import { locales, xDefaultLocale, type Locale } from "@/lib/i18n/config";
import { guidePath, staticRoutes, toolPath } from "@/lib/i18n/routes";
import { absoluteUrl, CONTENT_UPDATED, LEGAL_UPDATED } from "@/lib/site";
import { tools } from "@/lib/tools/registry";

type Entry = MetadataRoute.Sitemap[number];

/** One entry per language, each listing every language version (hreflang). */
function entries(paths: Record<Locale, string>, lastModified: string): Entry[] {
  const languages = {
    tr: absoluteUrl(paths.tr),
    en: absoluteUrl(paths.en),
    "x-default": absoluteUrl(paths[xDefaultLocale]),
  };
  return locales.map((locale) => ({
    url: absoluteUrl(paths[locale]),
    lastModified,
    alternates: { languages },
  }));
}

const latest = (...dates: string[]) => dates.reduce((a, b) => (a > b ? a : b));

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...entries(staticRoutes.home, CONTENT_UPDATED),
    ...entries(staticRoutes.stats, CONTENT_UPDATED),
    ...entries(staticRoutes.pdf, CONTENT_UPDATED),
    ...entries(staticRoutes.guides, CONTENT_UPDATED),
    ...tools.flatMap((tool) =>
      entries({ tr: toolPath(tool, "tr"), en: toolPath(tool, "en") }, CONTENT_UPDATED),
    ),
    ...guides.flatMap((guide) =>
      entries(
        { tr: guidePath(guide, "tr"), en: guidePath(guide, "en") },
        latest(guide.published, CONTENT_UPDATED),
      ),
    ),
    ...legalPageIds.flatMap((id) =>
      entries(staticRoutes[id], id === "about" || id === "contact" ? CONTENT_UPDATED : LEGAL_UPDATED),
    ),
  ];
}

// Opts this route into static generation for the app's static export
// (output: "export"), where Cache Components and its segment config are off.
export function generateStaticParams() {
  return [{}];
}

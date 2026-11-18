import { guides, type GuideDef } from "@/lib/guides/registry";
import { tools, type ToolDef } from "@/lib/tools/registry";
import type { Locale } from "./config";

// Turkish lives at the root, English under /en. Slugs are localized, so the
// two trees are mapped to each other here rather than by string replacement.

export const staticRoutes = {
  home: { tr: "/", en: "/en" },
  stats: { tr: "/istatistik", en: "/en/statistics" },
  pdf: { tr: "/pdf", en: "/en/pdf" },
  guides: { tr: "/rehber", en: "/en/guides" },
  about: { tr: "/hakkimizda", en: "/en/about" },
  contact: { tr: "/iletisim", en: "/en/contact" },
  privacy: { tr: "/gizlilik-politikasi", en: "/en/privacy-policy" },
  cookies: { tr: "/cerez-politikasi", en: "/en/cookie-policy" },
  terms: { tr: "/kullanim-kosullari", en: "/en/terms" },
} as const satisfies Record<string, Record<Locale, string>>;

export type StaticRouteKey = keyof typeof staticRoutes;

export function routePath(key: StaticRouteKey, locale: Locale): string {
  return staticRoutes[key][locale];
}

export function toolPath(tool: ToolDef, locale: Locale): string {
  return `${staticRoutes[tool.category][locale]}/${tool.slug[locale]}`;
}

export function guidePath(guide: GuideDef, locale: Locale): string {
  return `${staticRoutes.guides[locale]}/${guide.slug[locale]}`;
}

export function localeOfPath(pathname: string): Locale {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "tr";
}

/**
 * The same page in the other language, or that language's home page when
 * the current path has no counterpart (for example a 404).
 */
export function alternatePath(pathname: string, target: Locale): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const source = localeOfPath(path);
  if (source === target) return path;

  for (const key of Object.keys(staticRoutes) as StaticRouteKey[]) {
    if (staticRoutes[key][source] === path) return staticRoutes[key][target];
  }
  for (const tool of tools) {
    if (toolPath(tool, source) === path) return toolPath(tool, target);
  }
  for (const guide of guides) {
    if (guidePath(guide, source) === path) return guidePath(guide, target);
  }
  return staticRoutes.home[target];
}

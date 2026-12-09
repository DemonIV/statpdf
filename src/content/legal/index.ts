import { IS_APP } from "@/lib/app/target";
import { publicEnv } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";
import { routePath } from "@/lib/i18n/routes";
import { absoluteUrl, OPERATOR, SITE_NAME } from "@/lib/site";
import { toolsIn } from "@/lib/tools/registry";
import { buildEnLegal } from "./en";
import { buildTrLegal } from "./tr";
import type { LegalContent, LegalContentMap, LegalContext, LegalPageId } from "./types";

const builders: Record<Locale, (ctx: LegalContext) => LegalContentMap> = {
  tr: buildTrLegal,
  en: buildEnLegal,
};

/** The host of an absolute URL; empty for a path on the site itself. */
function hostOf(url: string): string {
  try {
    return /^https?:\/\//.test(url) ? new URL(url).host : "";
  } catch {
    return "";
  }
}

/** Facts the legal texts depend on, resolved from configuration. */
export function legalContext(locale: Locale): LegalContext {
  return {
    site: SITE_NAME,
    url: absoluteUrl("/").replace(/^https?:\/\//, ""),
    operator: OPERATOR.name,
    address: OPERATOR.address,
    email: publicEnv.contactEmail,
    statsCount: toolsIn("stats").length,
    pdfCount: toolsIn("pdf").length,
    services: {
      analytics: Boolean(publicEnv.gaId),
      ads: Boolean(publicEnv.adsId),
      adsense: Boolean(publicEnv.adsenseClient),
    },
    consentMode: publicEnv.consentMode,
    app: { inApp: IS_APP, listed: IS_APP || process.env.NEXT_PUBLIC_IOS_APP === "1" },
    ocrHost: hostOf(publicEnv.tessdataUrl),
    paths: {
      contact: routePath("contact", locale),
      privacy: routePath("privacy", locale),
      cookies: routePath("cookies", locale),
      terms: routePath("terms", locale),
    },
  };
}

const cache = new Map<Locale, LegalContentMap>();

export function getLegalContent(id: LegalPageId, locale: Locale): LegalContent {
  let map = cache.get(locale);
  if (!map) {
    map = builders[locale](legalContext(locale));
    cache.set(locale, map);
  }
  return map[id];
}

export const legalPageIds: LegalPageId[] = ["about", "contact", "privacy", "cookies", "terms"];

export type { LegalContent, LegalContext, LegalPageId } from "./types";

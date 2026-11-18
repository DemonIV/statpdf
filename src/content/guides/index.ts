import type { Locale } from "@/lib/i18n/config";
import { enGuides } from "./en";
import { trGuides } from "./tr";
import type { GuideContent, GuideContentMap } from "./types";

const content: Record<Locale, GuideContentMap> = { tr: trGuides, en: enGuides };

export function getGuideContent(id: string, locale: Locale): GuideContent {
  const entry = content[locale][id];
  if (!entry) throw new Error(`Missing ${locale} content for guide "${id}"`);
  return entry;
}

export type { GuideBlock, GuideContent } from "./types";

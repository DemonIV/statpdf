import { forDeviceDeep } from "@/lib/app/device-copy";
import { IS_APP } from "@/lib/app/target";
import type { Locale } from "@/lib/i18n/config";
import { enGuides } from "./en";
import { trGuides } from "./tr";
import type { GuideContent, GuideContentMap } from "./types";

const content: Record<Locale, GuideContentMap> = { tr: trGuides, en: enGuides };

// The app's copy says "on your device" where the site's says "in your browser".
const appCopy = new Map<string, GuideContent>();

export function getGuideContent(id: string, locale: Locale): GuideContent {
  const entry = content[locale][id];
  if (!entry) throw new Error(`Missing ${locale} content for guide "${id}"`);
  if (!IS_APP) return entry;
  const key = `${locale}:${id}`;
  let copy = appCopy.get(key);
  if (!copy) appCopy.set(key, (copy = forDeviceDeep(entry, locale)));
  return copy;
}

export type { GuideBlock, GuideContent } from "./types";

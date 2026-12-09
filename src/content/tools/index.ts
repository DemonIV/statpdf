import { forDeviceDeep } from "@/lib/app/device-copy";
import { IS_APP } from "@/lib/app/target";
import type { Locale } from "@/lib/i18n/config";
import { tools } from "@/lib/tools/registry";
import { enPdf } from "./en/pdf";
import { enStatsA } from "./en/stats-a";
import { enStatsB } from "./en/stats-b";
import { enStatsC } from "./en/stats-c";
import { trPdf } from "./tr/pdf";
import { trStatsA } from "./tr/stats-a";
import { trStatsB } from "./tr/stats-b";
import { trStatsC } from "./tr/stats-c";
import type { ToolContent, ToolContentMap } from "./types";

const content: Record<Locale, ToolContentMap> = {
  tr: { ...trStatsA, ...trStatsB, ...trStatsC, ...trPdf },
  en: { ...enStatsA, ...enStatsB, ...enStatsC, ...enPdf },
};

// The app's copy says "on your device" where the site's says "in your browser".
const appCopy = new Map<string, ToolContent>();

export function getToolContent(id: string, locale: Locale): ToolContent {
  const entry = content[locale][id];
  if (!entry) throw new Error(`Missing ${locale} content for tool "${id}"`);
  if (!IS_APP) return entry;
  const key = `${locale}:${id}`;
  let copy = appCopy.get(key);
  if (!copy) appCopy.set(key, (copy = forDeviceDeep(entry, locale)));
  return copy;
}

/** Tool ids that lack copy in some language; empty when everything is in place. */
export function findMissingContent(): string[] {
  const missing: string[] = [];
  for (const tool of tools) {
    for (const locale of ["tr", "en"] as const) {
      if (!content[locale][tool.id]) missing.push(`${locale}:${tool.id}`);
    }
  }
  return missing;
}

export type { ToolContent, ToolFaq, ToolSection } from "./types";

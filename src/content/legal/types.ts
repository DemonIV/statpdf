import type { GuideBlock } from "@/content/guides/types";

export type LegalPageId = "about" | "contact" | "privacy" | "cookies" | "terms";

export interface LegalContent {
  title: string;
  description: string;
  blocks: GuideBlock[];
  /** Show the "last updated" date under the title. */
  dated?: boolean;
}

export type LegalContentMap = Record<LegalPageId, LegalContent>;

/** Facts the legal texts depend on, resolved from configuration at build time. */
export interface LegalContext {
  site: string;
  url: string;
  operator: string;
  address: string;
  email: string;
  /** Formatted date of the last change to the legal texts. */
  updated: string;
  statsCount: number;
  pdfCount: number;
  services: { analytics: boolean; ads: boolean; adsense: boolean };
  consentMode: "advanced" | "basic";
  paths: { contact: string; privacy: string; cookies: string };
}

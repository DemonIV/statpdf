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
  statsCount: number;
  pdfCount: number;
  services: { analytics: boolean; ads: boolean; adsense: boolean };
  consentMode: "advanced" | "basic";
  /**
   * The iOS app. `inApp`: the texts are shown inside the app (they describe
   * the app, not the website). `listed`: the texts must also cover the app,
   * always in the app and on the website once NEXT_PUBLIC_IOS_APP=1 (the
   * App Store links to the website's privacy policy).
   */
  app: { inApp: boolean; listed: boolean };
  /** Host the OCR language data is downloaded from; empty when it comes with the site. */
  ocrHost: string;
  paths: { contact: string; privacy: string; cookies: string; terms: string };
}

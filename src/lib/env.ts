// Public runtime configuration. Every value is inlined at build time from
// NEXT_PUBLIC_* variables, so this module is safe to import on the client.
// An empty value means the feature is switched off.
//
// The iOS app never loads Google tags or ads: Apple's review and the app's
// privacy label ("Data Not Collected") rely on it, so the Google variables
// are ignored in the app build even when .env sets them.

import { IS_APP } from "@/lib/app/target";

const clean = (v: string | undefined) => (v ?? "").trim();
const web = (v: string | undefined) => (IS_APP ? "" : clean(v));

export const publicEnv = {
  gaId: web(process.env.NEXT_PUBLIC_GA_ID),
  adsId: web(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID),
  adsConversionLabel: web(process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL),
  adsenseClient: web(process.env.NEXT_PUBLIC_ADSENSE_CLIENT),
  adsenseSlots: {
    tool: web(process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL),
    content: web(process.env.NEXT_PUBLIC_ADSENSE_SLOT_CONTENT),
    hub: web(process.env.NEXT_PUBLIC_ADSENSE_SLOT_HUB),
  },
  showAdPlaceholders: web(process.env.NEXT_PUBLIC_SHOW_AD_PLACEHOLDERS) === "1",
  consentMode: clean(process.env.NEXT_PUBLIC_CONSENT_MODE) === "basic" ? "basic" : "advanced",
  verification: {
    google: web(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
    bing: web(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION),
    yandex: web(process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION),
  },
  contactEmail: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  // The app always reads the OCR language data bundled with it.
  tessdataUrl: web(process.env.NEXT_PUBLIC_TESSDATA_URL),
} as const;

export type AdSlotName = keyof typeof publicEnv.adsenseSlots;

/** True when any Google tag that sets cookies is configured. */
export const hasGoogleTags = Boolean(
  publicEnv.gaId || publicEnv.adsId || publicEnv.adsenseClient,
);

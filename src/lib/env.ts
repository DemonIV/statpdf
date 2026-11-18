// Public runtime configuration. Every value is inlined at build time from
// NEXT_PUBLIC_* variables, so this module is safe to import on the client.
// An empty value means the feature is switched off.

const clean = (v: string | undefined) => (v ?? "").trim();

export const publicEnv = {
  gaId: clean(process.env.NEXT_PUBLIC_GA_ID),
  adsId: clean(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID),
  adsConversionLabel: clean(process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL),
  adsenseClient: clean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT),
  adsenseSlots: {
    tool: clean(process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL),
    content: clean(process.env.NEXT_PUBLIC_ADSENSE_SLOT_CONTENT),
    hub: clean(process.env.NEXT_PUBLIC_ADSENSE_SLOT_HUB),
  },
  showAdPlaceholders: clean(process.env.NEXT_PUBLIC_SHOW_AD_PLACEHOLDERS) === "1",
  consentMode: clean(process.env.NEXT_PUBLIC_CONSENT_MODE) === "basic" ? "basic" : "advanced",
  verification: {
    google: clean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
    bing: clean(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION),
    yandex: clean(process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION),
  },
  contactEmail: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  tessdataUrl: clean(process.env.NEXT_PUBLIC_TESSDATA_URL),
} as const;

export type AdSlotName = keyof typeof publicEnv.adsenseSlots;

/** True when any Google tag that sets cookies is configured. */
export const hasGoogleTags = Boolean(
  publicEnv.gaId || publicEnv.adsId || publicEnv.adsenseClient,
);

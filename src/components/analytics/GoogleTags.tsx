"use client";

import Script from "next/script";
import { CONSENT_EVENT, CONSENT_KEY } from "@/lib/analytics";
import { publicEnv } from "@/lib/env";
import { useLocalStorageValue } from "@/lib/useStore";

/**
 * Loads gtag.js (Analytics + Ads share one library) and the AdSense loader.
 *
 * advanced mode: the libraries load right away and obey the consent state
 *   declared in <head>; without consent they run cookieless.
 * basic mode: nothing is requested from Google until the visitor agrees.
 */
export function GoogleTags() {
  const stored = useLocalStorageValue(CONSENT_KEY, CONSENT_EVENT);
  const { gaId, adsId, adsenseClient, consentMode } = publicEnv;
  const tagId = gaId || adsId;

  let analyticsOk = true;
  let adsOk = true;
  if (consentMode === "basic") {
    analyticsOk = false;
    adsOk = false;
    if (stored) {
      try {
        const c = JSON.parse(stored) as { analytics?: boolean; ads?: boolean };
        analyticsOk = Boolean(c.analytics);
        adsOk = Boolean(c.ads);
      } catch {
        // Unreadable choice counts as no consent.
      }
    }
  }

  const loadGtag = Boolean(tagId) && ((Boolean(gaId) && analyticsOk) || (Boolean(adsId) && adsOk));
  const loadAdsense = Boolean(adsenseClient) && adsOk;

  return (
    <>
      {loadGtag ? (
        <Script
          id="gtag-lib"
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`}
          strategy="afterInteractive"
        />
      ) : null}
      {loadAdsense ? (
        <Script
          id="adsense-lib"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`}
          strategy="afterInteractive"
          crossOrigin="anonymous"
        />
      ) : null}
    </>
  );
}

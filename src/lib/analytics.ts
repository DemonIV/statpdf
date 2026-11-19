import { publicEnv } from "@/lib/env";

// Thin wrapper around gtag. Every call is a no-op when no Google tag is
// configured, so tools can report events unconditionally.

type Params = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    adsbygoogle?: unknown[];
  }
}

export function track(event: string, params: Params = {}): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", event, params);
}

const converted = new Set<string>();

/**
 * Reports that a tool produced a result. Sends the GA4 event every time and
 * the Google Ads conversion once per tool per page load.
 */
export function trackToolComplete(toolId: string, category: "stats" | "pdf"): void {
  track(category === "stats" ? "tool_calculate" : "file_process", {
    tool_id: toolId,
    tool_category: category,
  });
  const { adsId, adsConversionLabel } = publicEnv;
  if (adsId && adsConversionLabel && !converted.has(toolId)) {
    converted.add(toolId);
    track("conversion", { send_to: `${adsId}/${adsConversionLabel}` });
  }
}

export function trackDownload(toolId: string, kind: string): void {
  track("file_download", { tool_id: toolId, file_kind: kind });
}

/** A report sentence or a results table was copied. */
export function trackCopy(toolId: string, kind: "apa" | "table"): void {
  track("copy_result", { tool_id: toolId, copy_kind: kind });
}

export function trackChartDownload(toolId: string, format: "svg" | "png"): void {
  track("chart_download", { tool_id: toolId, file_kind: format });
}

// ── Consent ───────────────────────────────────────────────────────────────

export const CONSENT_KEY = "statpdf-consent";
export const CONSENT_EVENT = "statpdf:consent";
export const OPEN_CONSENT_EVENT = "statpdf:open-consent";

export interface Consent {
  analytics: boolean;
  ads: boolean;
}

export function readConsent(): Consent | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Consent>;
    return { analytics: Boolean(parsed.analytics), ads: Boolean(parsed.ads) };
  } catch {
    return null;
  }
}

export function saveConsent(consent: Consent): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...consent, t: Date.now() }));
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for this page only.
  }
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      analytics_storage: consent.analytics ? "granted" : "denied",
      ad_storage: consent.ads ? "granted" : "denied",
      ad_user_data: consent.ads ? "granted" : "denied",
      ad_personalization: consent.ads ? "granted" : "denied",
    });
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/**
 * Inline bootstrap placed in <head>. Declares the consent defaults before any
 * Google tag runs; returning visitors start from their saved choice.
 */
export function gtagBootstrapScript(): string {
  const ids = [publicEnv.gaId, publicEnv.adsId].filter(Boolean);
  const configs = ids.map((id) => `gtag('config',${JSON.stringify(id)});`).join("");
  return (
    `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}` +
    `(function(){var c=null;try{c=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_KEY)}));}catch(e){}` +
    `var a=c&&c.analytics?'granted':'denied',d=c&&c.ads?'granted':'denied';` +
    `gtag('consent','default',{analytics_storage:a,ad_storage:d,ad_user_data:d,ad_personalization:d,` +
    `functionality_storage:'granted',security_storage:'granted',wait_for_update:c?0:500});` +
    `gtag('js',new Date());${configs}})();`
  );
}

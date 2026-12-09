// Single place for the brand and the public address of the site.
// Rename the product here; every page, metadata tag and legal text follows.

export const SITE_NAME = "StatPDF";

/** Short brand line used in titles and the web manifest. */
export const SITE_TAGLINE = {
  tr: "İstatistik hesaplayıcıları ve PDF araçları",
  en: "Statistics calculators and PDF tools",
} as const;

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  // Set automatically on Vercel; only visible on the server, which is where
  // absolute URLs (canonical, sitemap, Open Graph) are produced.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/** Absolute origin without a trailing slash. Server-side use only. */
export const SITE_URL = resolveSiteUrl();

export function absoluteUrl(path: string): string {
  if (path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Date the content was last reviewed; drives sitemap lastModified. */
export const CONTENT_UPDATED = "2026-11-17";

/** Date the privacy policy, cookie policy and terms were last changed. */
export const LEGAL_UPDATED = "2026-12-09";

/**
 * Who runs the site, as named in the privacy policy (the "data controller"
 * under KVKK and the GDPR). Set both before going live.
 */
export const OPERATOR = {
  name: (process.env.NEXT_PUBLIC_OPERATOR_NAME ?? "").trim() || SITE_NAME,
  address: (process.env.NEXT_PUBLIC_OPERATOR_ADDRESS ?? "").trim(),
} as const;

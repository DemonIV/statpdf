import type { Metadata, Viewport } from "next";
import { IS_APP } from "@/lib/app/target";
import { publicEnv } from "@/lib/env";
import { ogLocales, otherLocale, xDefaultLocale, type Locale } from "@/lib/i18n/config";
import { getUi } from "@/lib/i18n/ui";
import { absoluteUrl, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

/**
 * Defaults for every page under a root layout: the title template, the base
 * for relative URLs and the search engine verification tags. Pages override
 * title, description, canonical and Open Graph through pageMetadata().
 */
export function rootMetadata(locale: Locale): Metadata {
  const { google, bing, yandex } = publicEnv.verification;
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${SITE_NAME}: ${SITE_TAGLINE[locale]}`,
      template: `%s | ${SITE_NAME}`,
    },
    description: getUi(locale).home.description,
    applicationName: SITE_NAME,
    // Stops mobile Safari from turning statistics output into phone links.
    formatDetection: { telephone: false, email: false, address: false },
    verification: {
      ...(google ? { google } : {}),
      ...(yandex ? { yandex } : {}),
      ...(bing ? { other: { "msvalidate.01": bing } } : {}),
    },
    openGraph: {
      siteName: SITE_NAME,
      locale: ogLocales[locale],
      type: "website",
    },
  };
}

/** Browser chrome follows the paper colour of the light and dark themes. */
export const rootViewport: Viewport = {
  // The iOS app draws edge to edge and keeps clear of the notch with
  // env(safe-area-inset-*) (see html[data-app] in globals.css).
  ...(IS_APP ? { viewportFit: "cover" as const } : {}),
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1828" },
  ],
};

export interface PageSeo {
  locale: Locale;
  /** Page title without the site name; the root layout appends it. */
  title: string;
  description: string;
  /** Path of this page in each language. */
  paths: Record<Locale, string>;
  /** Use the title as-is, without the "| StatPDF" suffix. */
  absoluteTitle?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
}

/** Size of the generated Open Graph cards (src/app/og). */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Where the Open Graph card of a page is served: "/" → "/og/tr.png". */
export function ogImagePath(pagePath: string): string {
  return `/og${pagePath === "/" ? "/tr" : pagePath}.png`;
}

/** Canonical, hreflang, Open Graph and Twitter tags for one page. */
export function pageMetadata(seo: PageSeo): Metadata {
  const { locale, title, description, paths } = seo;
  const url = absoluteUrl(paths[locale]);
  const fullTitle = seo.absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  // Listed explicitly: a page's own openGraph replaces its parents', so an
  // image inherited from a layout segment would be dropped.
  const image = {
    url: ogImagePath(paths[locale]),
    width: OG_SIZE.width,
    height: OG_SIZE.height,
    alt: title,
    type: "image/png",
  };

  return {
    title: seo.absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: {
        tr: absoluteUrl(paths.tr),
        en: absoluteUrl(paths.en),
        "x-default": absoluteUrl(paths[xDefaultLocale]),
      },
    },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: ogLocales[locale],
      alternateLocale: [ogLocales[otherLocale(locale)]],
      type: seo.type ?? "website",
      images: [image],
      ...(seo.type === "article" && seo.publishedTime
        ? { publishedTime: seo.publishedTime }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

// ── Structured data builders ────────────────────────────────────────────

type Json = Record<string, unknown>;

export function organizationLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon.svg"),
  };
}

export function websiteLd(locale: Locale, homePath: string, description: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl(homePath),
    inLanguage: locale,
    description,
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function webApplicationLd(input: {
  name: string;
  description: string;
  path: string;
  locale: Locale;
  category: "stats" | "pdf";
}): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    inLanguage: input.locale,
    applicationCategory: input.category === "stats" ? "EducationalApplication" : "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: input.locale === "tr" ? "TRY" : "USD" },
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
  };
}

export function faqLd(faq: { q: string; a: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function howToLd(name: string, steps: string[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    step: steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text })),
  };
}

export function articleLd(input: {
  title: string;
  description: string;
  path: string;
  locale: Locale;
  published: string;
  modified: string;
}): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    inLanguage: input.locale,
    datePublished: input.published,
    dateModified: input.modified,
    mainEntityOfPage: absoluteUrl(input.path),
    author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") },
    },
  };
}

export function itemListLd(name: string, items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  };
}

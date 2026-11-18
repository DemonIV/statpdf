import { getGuideContent } from "@/content/guides";
import { getLegalContent, legalPageIds } from "@/content/legal";
import { getToolContent } from "@/content/tools";
import { guides } from "@/lib/guides/registry";
import { locales, type Locale } from "@/lib/i18n/config";
import { guidePath, routePath, toolPath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { ogImagePath } from "@/lib/seo";
import { SITE_TAGLINE } from "@/lib/site";
import { tools } from "@/lib/tools/registry";

// What the Open Graph card of every page says. Keyed by the image path that
// pageMetadata() puts in og:image, so each page and its card stay paired.

export type OgAccent = "stats" | "pdf" | "neutral";

export interface OgCard {
  locale: Locale;
  /** Small line above the title. */
  kicker: string;
  title: string;
  /** Line at the bottom of the card. */
  footer: string;
  accent: OgAccent;
}

function buildCards(): Map<string, OgCard> {
  const cards = new Map<string, OgCard>();
  const add = (pagePath: string, card: OgCard) => cards.set(ogImagePath(pagePath), card);

  for (const locale of locales) {
    const ui = getUi(locale);
    const tagline = SITE_TAGLINE[locale];
    const note = ui.footer.note;

    add(routePath("home", locale), { locale, kicker: tagline, title: ui.home.heading, footer: note, accent: "neutral" });
    add(routePath("stats", locale), { locale, kicker: tagline, title: ui.hubs.stats.title, footer: ui.tool.privacyStats, accent: "stats" });
    add(routePath("pdf", locale), { locale, kicker: tagline, title: ui.hubs.pdf.title, footer: ui.tool.privacyPdf, accent: "pdf" });
    add(routePath("guides", locale), { locale, kicker: tagline, title: ui.guides.metaTitle, footer: note, accent: "neutral" });

    for (const id of legalPageIds) {
      add(routePath(id, locale), {
        locale,
        kicker: tagline,
        title: getLegalContent(id, locale).title,
        footer: note,
        accent: "neutral",
      });
    }

    for (const tool of tools) {
      add(toolPath(tool, locale), {
        locale,
        kicker: ui.groups[tool.group].name,
        title: getToolContent(tool.id, locale).name,
        footer: `${tool.category === "stats" ? ui.tool.privacyStats : ui.tool.privacyPdf} ${ui.tool.free}.`,
        accent: tool.category,
      });
    }

    for (const guide of guides) {
      add(guidePath(guide, locale), {
        locale,
        kicker: ui.guides.title,
        title: getGuideContent(guide.id, locale).title,
        footer: getGuideContent(guide.id, locale).summary,
        accent: "neutral",
      });
    }
  }
  return cards;
}

let cache: Map<string, OgCard> | null = null;

function allCards(): Map<string, OgCard> {
  cache ??= buildCards();
  return cache;
}

/** Path segments under /og for generateStaticParams, e.g. ["en", "terms.png"]. */
export function ogImageParams(): { path: string[] }[] {
  return [...allCards().keys()].map((key) => ({ path: key.replace(/^\/og\//, "").split("/") }));
}

export function findOgCard(path: string[]): OgCard | undefined {
  return allCards().get(`/og/${path.join("/")}`);
}

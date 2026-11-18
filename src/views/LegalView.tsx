import type { Metadata } from "next";
import { ContentBlocks } from "@/components/content/ContentBlocks";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getLegalContent, type LegalPageId } from "@/content/legal";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { routePath, staticRoutes } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { pageMetadata } from "@/lib/seo";
import { LEGAL_UPDATED } from "@/lib/site";

export function legalMetadata(locale: Locale, id: LegalPageId): Metadata {
  const content = getLegalContent(id, locale);
  return pageMetadata({
    locale,
    title: content.title,
    description: content.description,
    paths: staticRoutes[id],
  });
}

/** About, contact, privacy, cookie and terms pages: one prose column. */
export function LegalView({ locale, id }: { locale: Locale; id: LegalPageId }) {
  const ui = getUi(locale);
  const content = getLegalContent(id, locale);
  const path = routePath(id, locale);

  return (
    <article className="shell py-8">
      <Breadcrumbs
        label={ui.breadcrumbs}
        items={[
          { name: ui.nav.home, path: routePath("home", locale) },
          { name: content.title, path },
        ]}
      />
      <header className="mt-8 max-w-3xl">
        <h1 className="text-[clamp(1.9rem,4vw,2.75rem)]">{content.title}</h1>
        {content.dated ? (
          <p className="mt-4 text-sm text-ink-3">
            {ui.legal.updated}:{" "}
            <time dateTime={LEGAL_UPDATED}>{formatDate(LEGAL_UPDATED, locale)}</time>
          </p>
        ) : null}
      </header>
      <div className="prose mt-6">
        <ContentBlocks blocks={content.blocks} locale={locale} />
      </div>
    </article>
  );
}


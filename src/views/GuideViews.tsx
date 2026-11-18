import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/analytics/AdSlot";
import { ContentBlocks } from "@/components/content/ContentBlocks";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolIndex } from "@/components/tools/ToolIndex";
import { getGuideContent } from "@/content/guides";
import { formatDate } from "@/lib/format";
import { findGuideBySlug, guides } from "@/lib/guides/registry";
import type { Locale } from "@/lib/i18n/config";
import { guidePath, routePath, staticRoutes } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { articleLd, itemListLd, pageMetadata } from "@/lib/seo";
import { CONTENT_UPDATED } from "@/lib/site";
import { getTool } from "@/lib/tools/registry";
import { notFoundMetadata } from "./NotFoundView";

/** Titles and one-line summaries of every guide. */
export function GuideTeasers({ locale }: { locale: Locale }) {
  return (
    <ul className="divide-y divide-line/70">
      {guides.map((guide) => {
        const content = getGuideContent(guide.id, locale);
        return (
          <li key={guide.id}>
            <Link href={guidePath(guide, locale)} prefetch={false} className="toc-row">
              <span className="toc-name">{content.title}</span>
              <span className="toc-leader" aria-hidden="true" />
              <span className="toc-note">{content.summary}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function guidesIndexMetadata(locale: Locale): Metadata {
  const ui = getUi(locale);
  return pageMetadata({
    locale,
    title: ui.guides.metaTitle,
    description: ui.guides.description,
    paths: staticRoutes.guides,
  });
}

export function GuidesIndexView({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  return (
    <div className="shell py-8">
      <Breadcrumbs
        label={ui.breadcrumbs}
        items={[
          { name: ui.nav.home, path: routePath("home", locale) },
          { name: ui.guides.title, path: routePath("guides", locale) },
        ]}
      />
      <header className="mt-8 max-w-3xl">
        <h1 className="text-[clamp(2.1rem,4.5vw,3.1rem)]">{ui.guides.title}</h1>
        <p className="mt-4 text-lg text-ink-2">{ui.guides.lead}</p>
      </header>
      <div className="mt-8 max-w-4xl border-t border-line pt-2">
        <GuideTeasers locale={locale} />
      </div>
      <JsonLd
        data={itemListLd(
          ui.guides.title,
          guides.map((guide) => ({
            name: getGuideContent(guide.id, locale).title,
            path: guidePath(guide, locale),
          })),
        )}
      />
    </div>
  );
}

export function guideStaticParams(locale: Locale): { slug: string }[] {
  return guides.map((guide) => ({ slug: guide.slug[locale] }));
}

export function guideMetadata(locale: Locale, slug: string): Metadata {
  const guide = findGuideBySlug(locale, slug);
  if (!guide) return notFoundMetadata(locale);
  const content = getGuideContent(guide.id, locale);
  return pageMetadata({
    locale,
    title: content.title,
    description: content.description,
    paths: { tr: guidePath(guide, "tr"), en: guidePath(guide, "en") },
    type: "article",
    publishedTime: guide.published,
  });
}

export function GuideView({ locale, slug }: { locale: Locale; slug: string }) {
  const guide = findGuideBySlug(locale, slug);
  if (!guide) notFound();
  const ui = getUi(locale);
  const content = getGuideContent(guide.id, locale);
  const path = guidePath(guide, locale);

  return (
    <article className="shell py-8">
      <Breadcrumbs
        label={ui.breadcrumbs}
        items={[
          { name: ui.nav.home, path: routePath("home", locale) },
          { name: ui.guides.title, path: routePath("guides", locale) },
          { name: content.title, path },
        ]}
      />
      <header className="mt-8 max-w-3xl">
        <h1 className="text-[clamp(1.9rem,4vw,2.75rem)]">{content.title}</h1>
        <p className="mt-4 text-sm text-ink-3">
          <time dateTime={guide.published}>
            {ui.guides.published}: {formatDate(guide.published, locale)}
          </time>
          <span className="mx-2" aria-hidden="true">
            |
          </span>
          {content.minutes} {ui.guides.minutes}
        </p>
      </header>

      <div className="prose mt-6">
        <ContentBlocks blocks={content.blocks} locale={locale} />
      </div>

      <AdSlot slot="content" label={ui.tool.adLabel} />

      <section className="mt-12 max-w-3xl" aria-labelledby="guide-tools-heading">
        <h2 id="guide-tools-heading" className="mb-3 text-2xl">
          {ui.guides.toolsUsed}
        </h2>
        <ToolIndex tools={guide.relatedTools.map(getTool)} locale={locale} />
      </section>

      <JsonLd
        data={articleLd({
          title: content.title,
          description: content.description,
          path,
          locale,
          published: guide.published,
          modified: CONTENT_UPDATED,
        })}
      />
    </article>
  );
}

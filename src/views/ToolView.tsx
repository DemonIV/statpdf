import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/analytics/AdSlot";
import { AccessBadge } from "@/components/paywall/AppStatus";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolIndex } from "@/components/tools/ToolIndex";
import { ToolRenderer } from "@/components/tools/ToolRenderer";
import { Icon } from "@/components/ui/Icon";
import { getToolContent } from "@/content/tools";
import { IS_APP } from "@/lib/app/target";
import type { Locale } from "@/lib/i18n/config";
import { routePath, toolPath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { faqLd, howToLd, pageMetadata, webApplicationLd } from "@/lib/seo";
import { findToolBySlug, tools, toolsIn, type ToolCategory, type ToolDef } from "@/lib/tools/registry";
import { notFoundMetadata } from "./NotFoundView";

export function toolStaticParams(locale: Locale, category: ToolCategory): { slug: string }[] {
  return toolsIn(category).map((tool) => ({ slug: tool.slug[locale] }));
}

export function toolMetadata(locale: Locale, category: ToolCategory, slug: string): Metadata {
  const tool = findToolBySlug(category, locale, slug);
  if (!tool) return notFoundMetadata(locale);
  const content = getToolContent(tool.id, locale);
  return pageMetadata({
    locale,
    title: content.title,
    description: content.description,
    paths: { tr: toolPath(tool, "tr"), en: toolPath(tool, "en") },
  });
}

/** Tools from the same group first, then the rest of the category, up to six. */
function relatedTools(tool: ToolDef): ToolDef[] {
  const sameGroup = tools.filter((t) => t.category === tool.category && t.group === tool.group && t.id !== tool.id);
  const others = tools.filter((t) => t.category === tool.category && t.group !== tool.group && t.popular);
  return [...sameGroup, ...others].slice(0, 6);
}

export function ToolView({
  locale,
  category,
  slug,
}: {
  locale: Locale;
  category: ToolCategory;
  slug: string;
}) {
  const tool = findToolBySlug(category, locale, slug);
  if (!tool) notFound();

  const ui = getUi(locale);
  const content = getToolContent(tool.id, locale);
  const path = toolPath(tool, locale);

  return (
    <article className="shell py-8">
      <div className="no-print">
        <Breadcrumbs
          label={ui.breadcrumbs}
          items={[
            { name: ui.nav.home, path: routePath("home", locale) },
            { name: ui.hubs[category].title, path: routePath(category, locale) },
            { name: content.name, path },
          ]}
        />
      </div>

      <header className="mt-7 max-w-3xl">
        <h1 className="text-[clamp(1.9rem,4vw,2.75rem)]">
          {content.name}
          {tool.experimental ? (
            <span className="ml-3 inline-block rounded-sm border border-line px-2 py-0.5 align-middle font-sans text-sm font-normal tracking-normal text-ink-3">
              {ui.tool.experimental}
            </span>
          ) : null}
        </h1>
        <p className="mt-3 text-lg text-ink-2">{content.intro}</p>
        <ul className="no-print mt-4 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-ink-3">
          <li className="flex items-center gap-1.5">
            <Icon name="shield" size={16} />
            {category === "stats" ? ui.tool.privacyStats : ui.tool.privacyPdf}
          </li>
          <li className="flex items-center gap-1.5">
            {IS_APP ? (
              <AccessBadge toolId={tool.id} category={category} locale={locale} />
            ) : (
              <>
                <Icon name="check" size={16} />
                {ui.tool.free}
              </>
            )}
          </li>
        </ul>
        {tool.experimental ? (
          <p className="mt-4 flex items-start gap-2 rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink-2">
            <Icon name="info" size={16} className="mt-0.5 shrink-0" />
            {ui.tool.experimentalNote}
          </p>
        ) : null}
      </header>

      <section aria-label={content.name} className="mt-8">
        <ToolRenderer id={tool.id} locale={locale} />
      </section>

      <AdSlot slot="tool" label={ui.tool.adLabel} />

      <div className="prose no-print mt-14">
        <h2>{ui.tool.howTo}</h2>
        <ol>
          {content.howTo.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        {content.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.formula ? <p className="formula">{section.formula}</p> : null}
            {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.bullets ? (
              <ul>
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <h2>{ui.tool.faq}</h2>
        <div className="mt-2 divide-y divide-line border-y border-line">
          {content.faq.map((item) => (
            <details key={item.q} className="group py-1">
              <summary className="flex list-none items-start justify-between gap-4 py-2.5 font-medium text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <Icon
                  name="chevron-down"
                  className="mt-1 shrink-0 text-ink-3 transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="!mt-0 pb-3">{item.a}</p>
            </details>
          ))}
        </div>
      </div>

      <AdSlot slot="content" label={ui.tool.adLabel} />

      <section className="no-print mt-14 max-w-3xl" aria-labelledby="related-heading">
        <h2 id="related-heading" className="mb-3 text-2xl">
          {ui.tool.related}
        </h2>
        <ToolIndex tools={relatedTools(tool)} locale={locale} />
      </section>

      <JsonLd
        data={[
          webApplicationLd({ name: content.name, description: content.description, path, locale, category }),
          howToLd(content.name, content.howTo),
          faqLd(content.faq),
        ]}
      />
    </article>
  );
}

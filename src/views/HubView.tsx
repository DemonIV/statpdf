import type { Metadata } from "next";
import { AdSlot } from "@/components/analytics/AdSlot";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolIndex } from "@/components/tools/ToolIndex";
import { getToolContent } from "@/content/tools";
import type { Locale } from "@/lib/i18n/config";
import { routePath, staticRoutes, toolPath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { itemListLd, pageMetadata } from "@/lib/seo";
import { pdfGroups, statsGroups, toolsIn, type ToolCategory } from "@/lib/tools/registry";

export function hubMetadata(locale: Locale, category: ToolCategory): Metadata {
  const hub = getUi(locale).hubs[category];
  return pageMetadata({
    locale,
    title: hub.metaTitle,
    description: hub.description,
    paths: staticRoutes[category],
  });
}

/** The index of one category, grouped and set like a table of contents. */
export function HubView({ locale, category }: { locale: Locale; category: ToolCategory }) {
  const ui = getUi(locale);
  const hub = ui.hubs[category];
  const groups = category === "stats" ? statsGroups : pdfGroups;
  const marker = category === "stats" ? "bg-cobalt" : "bg-pdf";

  return (
    <div className="shell py-8">
      <Breadcrumbs
        label={ui.breadcrumbs}
        items={[
          { name: ui.nav.home, path: routePath("home", locale) },
          { name: hub.title, path: routePath(category, locale) },
        ]}
      />

      <header className="mt-8 max-w-3xl">
        <h1 className="text-[clamp(2.1rem,4.5vw,3.1rem)]">{hub.title}</h1>
        <p className="mt-4 text-lg text-ink-2">{hub.lead}</p>
      </header>

      <nav aria-label={hub.title} className="mt-8">
        <ul className="flex flex-wrap gap-2">
          {groups.map((group) => (
            <li key={group}>
              <a
                href={`#${group}`}
                className="inline-block rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink-2 no-underline hover:border-ink-3 hover:text-ink"
              >
                {ui.groups[group].name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6">
        {groups.map((group) => (
          <section
            key={group}
            id={group}
            aria-labelledby={`${group}-heading`}
            className="grid gap-x-12 gap-y-3 border-t border-line py-10 md:grid-cols-[17rem_1fr]"
          >
            <div>
              <h2 id={`${group}-heading`} className="flex items-center gap-2.5 text-2xl">
                <span className={`size-2.5 shrink-0 rounded-[2px] ${marker}`} aria-hidden="true" />
                {ui.groups[group].name}
              </h2>
              <p className="mt-2 text-ink-2">{ui.groups[group].blurb}</p>
            </div>
            <ToolIndex tools={toolsIn(category, group)} locale={locale} />
          </section>
        ))}
      </div>

      <AdSlot slot="hub" label={ui.tool.adLabel} />

      <JsonLd
        data={itemListLd(
          hub.title,
          toolsIn(category).map((tool) => ({
            name: getToolContent(tool.id, locale).name,
            path: toolPath(tool, locale),
          })),
        )}
      />
    </div>
  );
}

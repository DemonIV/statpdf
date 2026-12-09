import Link from "next/link";
import { CookiePrefsButton } from "@/components/analytics/ConsentBanner";
import { AppAccount } from "@/components/paywall/AppStatus";
import { getToolContent } from "@/content/tools";
import { IS_APP } from "@/lib/app/target";
import { hasGoogleTags } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";
import { routePath, toolPath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { CONTENT_UPDATED, SITE_NAME } from "@/lib/site";
import { pdfGroups, statsGroups, toolsIn, type ToolCategory, type ToolGroup } from "@/lib/tools/registry";
import { LogoMark } from "./Logo";

function ToolGroupList({
  locale,
  category,
  group,
}: {
  locale: Locale;
  category: ToolCategory;
  group: ToolGroup;
}) {
  const ui = getUi(locale);
  return (
    <div className="mb-6 break-inside-avoid">
      <h3 className="mb-2 font-sans text-sm font-semibold tracking-normal text-ink">
        {ui.groups[group].name}
      </h3>
      <ul className="space-y-1.5 text-sm">
        {toolsIn(category, group).map((tool) => {
          const content = getToolContent(tool.id, locale);
          return (
            <li key={tool.id}>
              {/* data-tool / data-keys feed the header search (see ToolSearch). */}
              <Link
                href={toolPath(tool, locale)}
                prefetch={false}
                data-tool={category}
                data-keys={content.keywords?.join(" ")}
                className="text-ink-2 no-underline hover:text-cobalt hover:underline"
              >
                {content.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Footer({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const links = [
    { href: routePath("guides", locale), label: ui.nav.guides },
    { href: routePath("about", locale), label: ui.footer.about },
    { href: routePath("contact", locale), label: ui.footer.contact },
    { href: routePath("privacy", locale), label: ui.footer.privacy },
    // The app stores no cookies; its privacy policy covers what it keeps.
    ...(IS_APP ? [] : [{ href: routePath("cookies", locale), label: ui.footer.cookies }]),
    { href: routePath("terms", locale), label: ui.footer.terms },
  ];

  return (
    <footer className="no-print mt-24 border-t border-line bg-surface">
      <div className="shell py-12">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[3fr_2fr]">
          <section aria-labelledby="footer-stats">
            <h2 id="footer-stats" className="mb-5 text-xl">
              <Link href={routePath("stats", locale)} className="no-underline hover:underline">
                {ui.footer.statsHeading}
              </Link>
            </h2>
            <div className="columns-2 gap-x-8 md:columns-3">
              {statsGroups.map((group) => (
                <ToolGroupList key={group} locale={locale} category="stats" group={group} />
              ))}
            </div>
          </section>

          <section aria-labelledby="footer-pdf">
            <h2 id="footer-pdf" className="mb-5 text-xl">
              <Link href={routePath("pdf", locale)} className="no-underline hover:underline">
                {ui.footer.pdfHeading}
              </Link>
            </h2>
            <div className="columns-2 gap-x-8">
              {pdfGroups.map((group) => (
                <ToolGroupList key={group} locale={locale} category="pdf" group={group} />
              ))}
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-col gap-5 border-t border-line pt-6 text-sm md:flex-row md:items-start md:justify-between">
          <div className="flex max-w-md items-start gap-3 text-ink-2">
            <span className="shrink-0">
              <LogoMark size={24} />
            </span>
            <p>{ui.footer.note}</p>
          </div>
          <nav aria-label={ui.footer.siteHeading}>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} prefetch={false} className="text-ink-2 no-underline hover:text-cobalt hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
              {hasGoogleTags ? (
                <li>
                  <CookiePrefsButton label={ui.footer.cookiePrefs} />
                </li>
              ) : null}
            </ul>
          </nav>
        </div>

        {IS_APP ? <AppAccount locale={locale} /> : null}

        <p className="mt-6 text-sm text-ink-3">
          © {CONTENT_UPDATED.slice(0, 4)} {SITE_NAME}. {ui.footer.rights}
        </p>
      </div>
    </footer>
  );
}

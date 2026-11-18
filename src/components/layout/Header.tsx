import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/ui/Icon";
import { otherLocale, type Locale } from "@/lib/i18n/config";
import { routePath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { SITE_NAME } from "@/lib/site";
import { LocaleLink, MobileNav, ThemeToggle, ToolSearch } from "./HeaderControls";
import { Logo } from "./Logo";

export function Header({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const items = [
    { href: routePath("stats", locale), label: ui.nav.stats },
    { href: routePath("pdf", locale), label: ui.nav.pdf },
    { href: routePath("guides", locale), label: ui.nav.guides },
  ];
  const other = otherLocale(locale);

  return (
    <header className="no-print relative border-b border-line bg-paper">
      <div className="shell flex h-16 items-center gap-4">
        <Link
          href={routePath("home", locale)}
          aria-label={`${SITE_NAME}, ${ui.nav.home}`}
          className="shrink-0 no-underline"
        >
          <Logo />
        </Link>

        <nav aria-label={SITE_NAME} className="ml-4 hidden md:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-md px-3 py-2 font-medium text-ink-2 no-underline hover:bg-sunken hover:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <ToolSearch
            labels={{
              button: ui.nav.search,
              title: ui.search.title,
              placeholder: ui.search.placeholder,
              empty: ui.search.empty,
              close: ui.search.close,
              stats: ui.search.stats,
              pdf: ui.search.pdf,
            }}
          />
          <ThemeToggle toDark={ui.nav.themeToDark} toLight={ui.nav.themeToLight} />
          {/* The current path is only known in the browser for routes that
              are rendered on demand, hence the boundary and a safe fallback. */}
          <Suspense
            fallback={
              <a
                href={routePath("home", other)}
                hrefLang={other}
                lang={other}
                aria-label={ui.nav.switchLanguageLabel}
                className="btn btn-ghost"
              >
                <Icon name="globe" />
                <span className="hidden sm:inline">{ui.nav.switchLanguage}</span>
              </a>
            }
          >
            <LocaleLink
              locale={locale}
              label={ui.nav.switchLanguage}
              ariaLabel={ui.nav.switchLanguageLabel}
            />
          </Suspense>
          <MobileNav items={items} openLabel={ui.nav.openMenu} closeLabel={ui.nav.closeMenu} />
        </div>
      </div>
    </header>
  );
}

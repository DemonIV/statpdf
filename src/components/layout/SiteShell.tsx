import type { ReactNode } from "react";
import { plex, stix } from "@/app/fonts";
import { ConsentBanner } from "@/components/analytics/ConsentBanner";
import { GoogleTags } from "@/components/analytics/GoogleTags";
import { gtagBootstrapScript } from "@/lib/analytics";
import { IS_APP } from "@/lib/app/target";
import { hasGoogleTags, publicEnv } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";
import { routePath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { themeBootstrapScript } from "@/lib/theme";
import { Footer } from "./Footer";
import { Header } from "./Header";

/**
 * The document frame shared by the Turkish and English root layouts:
 * <html lang>, fonts, the pre-paint theme script, Google consent defaults,
 * header, footer and the consent banner.
 */
export function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const ui = getUi(locale);
  const hasGtag = Boolean(publicEnv.gaId || publicEnv.adsId);

  return (
    <html lang={locale} className={`${plex.variable} ${stix.variable}`} data-app={IS_APP ? "" : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
        {hasGtag ? <script dangerouslySetInnerHTML={{ __html: gtagBootstrapScript() }} /> : null}
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
        >
          {ui.skipToContent}
        </a>
        <Header locale={locale} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer locale={locale} />
        {hasGoogleTags ? (
          <>
            <ConsentBanner labels={ui.consent} policyHref={routePath("cookies", locale)} />
            <GoogleTags />
          </>
        ) : null}
      </body>
    </html>
  );
}

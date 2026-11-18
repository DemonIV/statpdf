import type { Metadata } from "next";
import "./globals.css";
import { routePath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { SITE_NAME } from "@/lib/site";
import { themeBootstrapScript } from "@/lib/theme";
import { plex, stix } from "./fonts";

// Served for URLs that match no route at all. It bypasses both root layouts,
// so it brings its own styles, fonts and theme script, and since the
// language of an unknown URL cannot be known it speaks both.

const tr = getUi("tr");
const en = getUi("en");

export const metadata: Metadata = {
  title: `${tr.notFound.title} · ${en.notFound.title} | ${SITE_NAME}`,
  description: `${tr.notFound.body} ${en.notFound.body}`,
};

const links = [
  { locale: "tr", ui: tr },
  { locale: "en", ui: en },
] as const;

export default function GlobalNotFound() {
  return (
    <html lang="tr" className={`${plex.variable} ${stix.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <main className="shell flex flex-1 flex-col justify-center py-16">
          <p className="font-serif text-6xl text-ink-3" aria-hidden="true">
            404
          </p>
          <h1 className="mt-4 text-[clamp(1.9rem,4vw,2.75rem)]">
            {tr.notFound.title}
            <span className="text-ink-3" aria-hidden="true">
              {" / "}
            </span>
            <span lang="en">{en.notFound.title}</span>
          </h1>
          <div className="mt-8 grid max-w-4xl gap-10 md:grid-cols-2">
            {links.map(({ locale, ui }) => (
              <section key={locale} lang={locale}>
                <p className="text-lg text-ink-2">{ui.notFound.body}</p>
                <ul className="mt-6 flex flex-wrap gap-3">
                  <li>
                    <a href={routePath("home", locale)} className="btn btn-primary">
                      {ui.notFound.home}
                    </a>
                  </li>
                  <li>
                    <a href={routePath("stats", locale)} className="btn btn-quiet">
                      {ui.notFound.stats}
                    </a>
                  </li>
                  <li>
                    <a href={routePath("pdf", locale)} className="btn btn-quiet">
                      {ui.notFound.pdf}
                    </a>
                  </li>
                </ul>
              </section>
            ))}
          </div>
        </main>
      </body>
    </html>
  );
}

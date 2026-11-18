import type { Metadata } from "next";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import { routePath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";

export function notFoundMetadata(locale: Locale): Metadata {
  const ui = getUi(locale);
  return { title: ui.notFound.title, description: ui.notFound.body };
}

/**
 * 404 inside a locale's root layout, shown when a page calls notFound().
 * It ships with every route of the locale, so it stays a Server Component.
 */
export function NotFoundView({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  return (
    <div className="shell py-16">
      <p className="font-serif text-6xl text-ink-3" aria-hidden="true">
        404
      </p>
      <h1 className="mt-4 text-[clamp(1.9rem,4vw,2.75rem)]">{ui.notFound.title}</h1>
      <p className="mt-4 max-w-xl text-lg text-ink-2">{ui.notFound.body}</p>
      <ul className="mt-8 flex flex-wrap gap-3">
        <li>
          <Link href={routePath("home", locale)} className="btn btn-primary">
            {ui.notFound.home}
          </Link>
        </li>
        <li>
          <Link href={routePath("stats", locale)} className="btn btn-quiet">
            {ui.notFound.stats}
          </Link>
        </li>
        <li>
          <Link href={routePath("pdf", locale)} className="btn btn-quiet">
            {ui.notFound.pdf}
          </Link>
        </li>
      </ul>
    </div>
  );
}

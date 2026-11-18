import type { Metadata } from "next";
import Link from "next/link";
import { HeroCurve } from "@/components/home/HeroCurve";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolIndex } from "@/components/tools/ToolIndex";
import type { Locale } from "@/lib/i18n/config";
import { routePath, staticRoutes } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import { organizationLd, pageMetadata, websiteLd } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { tools } from "@/lib/tools/registry";
import { GuideTeasers } from "./GuideViews";

export function homeMetadata(locale: Locale): Metadata {
  const ui = getUi(locale);
  return pageMetadata({
    locale,
    title: `${SITE_NAME}: ${ui.home.title}`,
    description: ui.home.description,
    paths: staticRoutes.home,
    absoluteTitle: true,
  });
}

export function HomeView({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const popularStats = tools.filter((t) => t.category === "stats" && t.popular);
  const popularPdf = tools.filter((t) => t.category === "pdf" && t.popular);

  return (
    <>
      <section className="shell grid items-center gap-x-12 gap-y-10 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div>
          <h1 className="text-[clamp(2.4rem,5.2vw,3.9rem)] leading-[1.05]">{ui.home.heading}</h1>
          <p className="mt-6 max-w-[34rem] text-lg text-ink-2">{ui.home.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={routePath("stats", locale)} className="btn btn-primary px-5 py-3 text-base">
              {ui.home.ctaStats}
            </Link>
            <Link href={routePath("pdf", locale)} className="btn btn-quiet px-5 py-3 text-base">
              {ui.home.ctaPdf}
            </Link>
          </div>
        </div>
        <HeroCurve
          locale={locale}
          labels={{
            caption: ui.home.demoCaption,
            z: ui.home.demoZ,
            twoTailed: ui.home.demoTwoTailed,
            oneTailed: ui.home.demoOneTailed,
            aria: ui.home.demoAria,
          }}
        />
      </section>

      <section className="shell py-10" aria-labelledby="popular-heading">
        <h2 id="popular-heading" className="text-3xl">
          {ui.home.popularHeading}
        </h2>
        <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-2.5 text-xl">
              <span className="size-2.5 rounded-[2px] bg-cobalt" aria-hidden="true" />
              {ui.home.statsHeading}
            </h3>
            <p className="mb-3 mt-2 text-ink-2">{ui.home.statsLead}</p>
            <ToolIndex tools={popularStats} locale={locale} />
            <p className="mt-4">
              <Link href={routePath("stats", locale)} className="link font-medium">
                {ui.home.seeAllStats}
              </Link>
            </p>
          </div>
          <div>
            <h3 className="flex items-center gap-2.5 text-xl">
              <span className="size-2.5 rounded-[2px] bg-pdf" aria-hidden="true" />
              {ui.home.pdfHeading}
            </h3>
            <p className="mb-3 mt-2 text-ink-2">{ui.home.pdfLead}</p>
            <ToolIndex tools={popularPdf} locale={locale} />
            <p className="mt-4">
              <Link href={routePath("pdf", locale)} className="link font-medium">
                {ui.home.seeAllPdf}
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="shell py-14" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-3xl">
          {ui.home.whyHeading}
        </h2>
        <dl className="mt-8 grid gap-x-16 gap-y-8 sm:grid-cols-2">
          {ui.home.why.map((item) => (
            <div key={item.title} className="border-t border-line pt-4">
              <dt className="text-lg font-semibold">{item.title}</dt>
              <dd className="mt-1.5 max-w-prose text-ink-2">{item.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="shell py-10" aria-labelledby="guides-heading">
        <h2 id="guides-heading" className="text-3xl">
          {ui.home.guidesHeading}
        </h2>
        <p className="mt-2 max-w-2xl text-ink-2">{ui.home.guidesLead}</p>
        <div className="mt-6">
          <GuideTeasers locale={locale} />
        </div>
        <p className="mt-5">
          <Link href={routePath("guides", locale)} className="link font-medium">
            {ui.home.seeAllGuides}
          </Link>
        </p>
      </section>

      <JsonLd
        data={[organizationLd(), websiteLd(locale, routePath("home", locale), ui.home.description)]}
      />
    </>
  );
}

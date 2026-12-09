import type { MetadataRoute } from "next";
import { getUi } from "@/lib/i18n/ui";
import { SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: getUi("tr").home.description,
    lang: "tr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f8fb",
    theme_color: "#f6f8fb",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}

// Opts this route into static generation for the app's static export
// (output: "export"), where Cache Components and its segment config are off.
export function generateStaticParams() {
  return [{}];
}

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/app/globals.css";
import { SiteShell } from "@/components/layout/SiteShell";
import { rootMetadata, rootViewport } from "@/lib/seo";

// Every page is produced at build time. A slug that generateStaticParams did
// not return is rendered on first request, hits notFound() and gets a 404.
export const ensureStatic = "navigation";

export const metadata: Metadata = rootMetadata("tr");
export const viewport: Viewport = rootViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return <SiteShell locale="tr">{children}</SiteShell>;
}

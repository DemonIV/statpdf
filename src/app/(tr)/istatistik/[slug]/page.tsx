import type { Metadata } from "next";
import { toolMetadata, toolStaticParams, ToolView } from "@/views/ToolView";

// The whole page depends on the slug, so a navigation waits for its
// prerendered payload instead of showing a placeholder shell first.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return toolStaticParams("tr", "stats");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return toolMetadata("tr", "stats", slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <ToolView locale="tr" category="stats" slug={slug} />;
}

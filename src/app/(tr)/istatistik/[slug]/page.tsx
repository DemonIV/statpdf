import type { Metadata } from "next";
import { toolMetadata, toolStaticParams, ToolView } from "@/views/ToolView";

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

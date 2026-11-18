import type { Metadata } from "next";
import { toolMetadata, toolStaticParams, ToolView } from "@/views/ToolView";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return toolStaticParams("en", "stats");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return toolMetadata("en", "stats", slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <ToolView locale="en" category="stats" slug={slug} />;
}

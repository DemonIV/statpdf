import type { Metadata } from "next";
import { toolMetadata, toolStaticParams, ToolView } from "@/views/ToolView";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return toolStaticParams("en", "pdf");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return toolMetadata("en", "pdf", slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <ToolView locale="en" category="pdf" slug={slug} />;
}

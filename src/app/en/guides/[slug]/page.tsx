import type { Metadata } from "next";
import { guideMetadata, guideStaticParams, GuideView } from "@/views/GuideViews";

// The whole page depends on the slug, so a navigation waits for its
// prerendered payload instead of showing a placeholder shell first.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return guideStaticParams("en");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return guideMetadata("en", slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <GuideView locale="en" slug={slug} />;
}

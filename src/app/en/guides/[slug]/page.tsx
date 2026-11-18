import type { Metadata } from "next";
import { guideMetadata, guideStaticParams, GuideView } from "@/views/GuideViews";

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

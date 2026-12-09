import { findOgCard, ogImageParams } from "@/lib/og/cards";
import { renderOgCard } from "@/lib/og/render";

// Open Graph cards for every page, prerendered at build time. Page metadata
// links them explicitly (see pageMetadata), so a page never depends on
// inheriting an image from a parent segment.

type Context = { params: Promise<{ path: string[] }> };

export function generateStaticParams() {
  return ogImageParams();
}

export async function GET(_request: Request, { params }: Context) {
  const { path } = await params;
  const card = findOgCard(path);
  if (!card) return new Response("Not found", { status: 404 });
  return renderOgCard(card);
}

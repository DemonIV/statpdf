import { publicEnv } from "@/lib/env";

// Authorized Digital Sellers file for AdSense, built from
// NEXT_PUBLIC_ADSENSE_CLIENT ("ca-pub-…"). Without a valid ID there is no
// ads.txt and the URL answers 404.

const GOOGLE_CERTIFICATION_ID = "f08c47fec0942fa0";

export function GET() {
  const publisher = publicEnv.adsenseClient.replace(/^ca-/, "");
  if (!/^pub-\d{8,20}$/.test(publisher)) {
    return new Response("Not found\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(`google.com, ${publisher}, DIRECT, ${GOOGLE_CERTIFICATION_ID}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

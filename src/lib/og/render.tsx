import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { densityCurveUri, logoMarkUri, palette } from "./assets";
import type { OgCard } from "./cards";

type Font = { name: string; data: Buffer; weight: 400 | 500 | 600; style: "normal" };

let fonts: Font[] | null = null;

// Read synchronously on purpose: pending async file I/O would stop the
// route from being prerendered (see Route Handlers with Cache Components).
function loadFonts(): Font[] {
  if (!fonts) {
    const dir = join(process.cwd(), "src", "assets", "fonts");
    const read = (file: string) => readFileSync(join(dir, file));
    fonts = [
      { name: "Plex", data: read("IBMPlexSans-Regular.ttf"), weight: 400, style: "normal" },
      { name: "Plex", data: read("IBMPlexSans-Medium.ttf"), weight: 500, style: "normal" },
      { name: "STIX", data: read("STIXTwoText-SemiBold.ttf"), weight: 600, style: "normal" },
    ];
  }
  return fonts;
}

const accentColor = { stats: palette.cobalt, pdf: palette.pdf, neutral: palette.cobalt } as const;

function titleSize(title: string): number {
  if (title.length <= 26) return 84;
  if (title.length <= 46) return 70;
  if (title.length <= 70) return 58;
  return 50;
}

/** A 1200 × 630 share card: brand, curve, kicker, title and a footer line. */
export function renderOgCard(card: OgCard): ImageResponse {
  const accent = accentColor[card.accent];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: palette.paper,
          color: palette.ink,
          fontFamily: "Plex",
        }}
      >
        <div style={{ display: "flex", height: 14, background: accent }} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "48px 72px 56px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
              <img src={logoMarkUri} width={64} height={64} alt="" />
              <div style={{ display: "flex", fontFamily: "STIX", fontWeight: 600, fontSize: 46 }}>{SITE_NAME}</div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
            <img src={densityCurveUri(400, 160, accent)} width={400} height={160} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", maxWidth: 1030 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, fontWeight: 500, color: palette.ink2 }}>
              <div style={{ display: "flex", width: 18, height: 18, borderRadius: 3, background: accent }} />
              {card.kicker}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 16,
                fontFamily: "STIX",
                fontWeight: 600,
                fontSize: titleSize(card.title),
                lineHeight: 1.08,
                letterSpacing: -1,
              }}
            >
              {card.title}
            </div>
            <div style={{ display: "flex", marginTop: 26, fontSize: 27, color: palette.ink3 }}>{card.footer}</div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: loadFonts() },
  );
}

import { ImageResponse } from "next/og";
import { logoMarkUri, palette } from "@/lib/og/assets";

// iOS fills transparent pixels with black, so the mark sits on paper.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: palette.paper,
        }}
      >
        <img src={logoMarkUri} width={132} height={132} alt="" />
      </div>
    ),
    size,
  );
}

// Opts this route into static generation for the app's static export
// (output: "export"), where Cache Components and its segment config are off.
export function generateStaticParams() {
  return [{}];
}

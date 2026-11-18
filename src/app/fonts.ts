import { IBM_Plex_Sans, STIX_Two_Text } from "next/font/google";

// STIX Two is the typeface of scientific publishing; it sets headings and
// formulas. IBM Plex Sans carries the interface and the figures in tables.
// "latin-ext" is required for Turkish (ğ, ş, ı, İ).

export const plex = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-plex",
  display: "swap",
});

export const stix = STIX_Two_Text({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-stix",
  display: "swap",
});

// Constants shared by the editor screen and the code that writes its items,
// free of dependencies so the screen can use them before pdf-lib loads.

/** Line height used by the editor's text boxes, as a multiple of the font size. */
export const LINE_HEIGHT = 1.2;
/**
 * Highlights multiply with the page, as a highlighter pen does: white turns
 * the pen's colour and text stays dark, with no transparency needed. The
 * editor previews them with `mix-blend-mode: multiply`, which matches.
 */
export const HIGHLIGHT_COLOURS = ["#ffe45c", "#a7f3a0", "#ffb3d9", "#9fd8ff"] as const;

/**
 * Ascent and descent (em) that browsers use for the editor's fonts (Arimo,
 * Tinos), from their hhea tables. The editor sets a line box of exactly
 * this height so it knows where the baseline is; a test checks the files.
 */
export const CSS_FONT_METRICS = {
  sans: { ascent: 1854 / 2048, descent: 434 / 2048 },
  serif: { ascent: 1825 / 2048, descent: 443 / 2048 },
} as const;

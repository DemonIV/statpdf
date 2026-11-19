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

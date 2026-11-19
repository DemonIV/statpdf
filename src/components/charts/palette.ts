// Chart colours are CSS variables, so charts follow the light and dark
// themes. Downloads always use the light values below (mirroring :root in
// globals.css): a figure for a thesis goes on white paper.

/** Categorical series in fixed order; validated for colour-vision deficiency. */
export const SERIES = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-6)",
] as const;

export const LIGHT: Record<string, string> = {
  paper: "#f6f8fb",
  surface: "#ffffff",
  sunken: "#edf1f6",
  ink: "#16233b",
  "ink-2": "#3f4d66",
  "ink-3": "#5f6c85",
  line: "#d6dde8",
  grid: "#e4e9f0",
  cobalt: "#2747c7",
  "cobalt-wash": "#e9eefc",
  pdf: "#cf3a32",
  mark: "#ffe55c",
  "mark-ink": "#16233b",
  ok: "#1d6f47",
  danger: "#b3261e",
  "series-1": "#2747c7",
  "series-2": "#eb6834",
  "series-3": "#1baf7a",
  "series-4": "#eda100",
  "series-5": "#e87ba4",
  "series-6": "#008300",
};

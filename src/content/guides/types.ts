// Guide articles are plain data so both languages share one renderer.
// Inside any text, [[tool-id|link text]] becomes a link to that tool.

export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  /** A model sentence or formula, set apart from the running text. */
  | { type: "example"; text: string };

export interface GuideContent {
  title: string;
  description: string;
  /** One line for index pages. */
  summary: string;
  /** Reading time in minutes. */
  minutes: number;
  blocks: GuideBlock[];
}

export type GuideContentMap = Record<string, GuideContent>;

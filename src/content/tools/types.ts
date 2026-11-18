export interface ToolSection {
  heading: string;
  /** Body paragraphs, shown before the bullets. */
  paragraphs?: string[];
  bullets?: string[];
  /** A formula line, typeset in the serif face. */
  formula?: string;
}

export interface ToolFaq {
  q: string;
  a: string;
}

/** Everything a tool page says about its tool, in one language. */
export interface ToolContent {
  /** H1, card title and link text. */
  name: string;
  /** <title>, without the site name. */
  title: string;
  /** Meta description, up to about 160 characters. */
  description: string;
  /** One short line for index rows: what you get. */
  summary: string;
  /** Lead paragraph under the H1. */
  intro: string;
  /** Steps of the "how to use it" list. */
  howTo: string[];
  /** When to use it, assumptions, formula, interpretation, limits… */
  sections: ToolSection[];
  faq: ToolFaq[];
  /** Extra words the site search should match (synonyms). */
  keywords?: string[];
}

export type ToolContentMap = Record<string, ToolContent>;

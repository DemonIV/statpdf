import type { GuideBlock } from "@/content/guides/types";

/** The blocks when the condition holds, nothing otherwise. */
export const when = (cond: boolean, ...blocks: GuideBlock[]): GuideBlock[] => (cond ? blocks : []);

/**
 * Numbers the h2 headings in order ("1. Controller", "2. In short", …), so
 * sections that appear only with some services or only in the app never
 * leave a gap in the numbering.
 */
export function numbered(blocks: GuideBlock[]): GuideBlock[] {
  let n = 0;
  return blocks.map((block) => (block.type === "h2" ? { ...block, text: `${(n += 1)}. ${block.text}` } : block));
}

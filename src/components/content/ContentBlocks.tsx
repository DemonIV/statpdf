import Link from "next/link";
import type { ReactNode } from "react";
import type { GuideBlock } from "@/content/guides/types";
import type { Locale } from "@/lib/i18n/config";
import { toolPath } from "@/lib/i18n/routes";
import { getTool } from "@/lib/tools/registry";

/**
 * Turns [[target|text]] markers into links. The target is a tool id, a site
 * path starting with "/", or an external "https:" / "mailto:" address.
 */
function inline(text: string, locale: Locale): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const [, target, label] = match;
    const key = `${match.index}-${target}`;
    if (target.startsWith("https:") || target.startsWith("mailto:")) {
      out.push(
        <a key={key} href={target} {...(target.startsWith("https:") ? { rel: "noopener", target: "_blank" } : {})}>
          {label}
        </a>,
      );
    } else {
      const href = target.startsWith("/") ? target : toolPath(getTool(target), locale);
      out.push(
        <Link key={key} href={href}>
          {label}
        </Link>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function Block({ block, locale }: { block: GuideBlock; locale: Locale }) {
  switch (block.type) {
    case "h2":
      return <h2>{block.text}</h2>;
    case "p":
      return <p>{inline(block.text, locale)}</p>;
    case "ul":
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{inline(item, locale)}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol>
          {block.items.map((item) => (
            <li key={item}>{inline(item, locale)}</li>
          ))}
        </ol>
      );
    case "example":
      return (
        <p className="!my-4 border-l-2 border-cobalt bg-surface px-4 py-3 font-serif text-[1.0625rem] text-ink">
          {block.text}
        </p>
      );
    case "table":
      return (
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")}>
                  {row.map((cell, i) => (
                    <td key={`${i}-${cell}`}>{inline(cell, locale)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/** Renders article-style content (guides, legal pages) inside a `.prose` column. */
export function ContentBlocks({ blocks, locale }: { blocks: GuideBlock[]; locale: Locale }) {
  return (
    <>
      {blocks.map((block, i) => (
        <Block key={i} block={block} locale={locale} />
      ))}
    </>
  );
}

import Link from "next/link";
import { getToolContent } from "@/content/tools";
import type { Locale } from "@/lib/i18n/config";
import { toolPath } from "@/lib/i18n/routes";
import { getUi } from "@/lib/i18n/ui";
import type { ToolDef } from "@/lib/tools/registry";

/**
 * A list of tools set like the table of contents of a thesis: the name,
 * a dotted leader, and what you get on the right.
 */
export function ToolIndex({ tools, locale }: { tools: ToolDef[]; locale: Locale }) {
  const ui = getUi(locale);
  return (
    <ul className="divide-y divide-line/70">
      {tools.map((tool) => {
        const content = getToolContent(tool.id, locale);
        return (
          <li key={tool.id}>
            <Link href={toolPath(tool, locale)} prefetch={false} className="toc-row">
              <span className="toc-name">
                {content.name}
                {tool.experimental ? (
                  <span className="ml-2 rounded-sm border border-line px-1.5 py-0.5 align-middle text-xs font-normal text-ink-3">
                    {ui.tool.experimental}
                  </span>
                ) : null}
              </span>
              <span className="toc-leader" aria-hidden="true" />
              <span className="toc-note">{content.summary}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

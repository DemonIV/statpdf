"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { copyRich, tableClipboard } from "@/components/tools/kit/clipboard";
import type { KitLabels } from "@/components/tools/kit/labels";
import { Icon } from "@/components/ui/Icon";
import { trackCopy } from "@/lib/analytics";

// A statistical reference table (z, t, χ², F): scrolls inside its frame
// with the header and the first column kept in view, and marks the cell a
// lookup points to.

export interface RefRow {
  head: string;
  cells: string[];
}

export function ReferenceTable({
  title,
  corner,
  headRows,
  rows,
  highlight,
  labels,
  toolId,
  note,
}: {
  title: string;
  corner: ReactNode;
  /** One or more header rows above the value columns. */
  headRows: ReactNode[][];
  rows: RefRow[];
  highlight?: { row: number; col: number } | null;
  labels: KitLabels;
  toolId: string;
  note?: string;
}) {
  const ref = useRef<HTMLTableElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Bring the looked-up row into view inside the frame, without moving the page.
  const row = highlight?.row ?? -1;
  useEffect(() => {
    const box = scrollRef.current;
    const target = box?.querySelector<HTMLElement>(`tbody tr:nth-child(${row + 1})`);
    if (!box || !target || row < 0) return;
    box.scrollTo({ top: Math.max(0, target.offsetTop - box.clientHeight / 2), behavior: "smooth" });
  }, [row]);
  const copy = async () => {
    if (!ref.current) return;
    const { html, text } = tableClipboard(ref.current, { number: labels.table, title, note, noteLabel: labels.note });
    const ok = await copyRich(html, text);
    if (ok) {
      trackCopy(toolId, "table");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <p className="font-serif text-[1.05rem] italic text-ink">{title}</p>
        <button type="button" className="btn btn-quiet btn-sm no-print" onClick={copy}>
          <Icon name={copied ? "check" : "copy"} size={16} />
          {copied ? labels.copied : labels.copyTable}
        </button>
      </div>
      <div ref={scrollRef} className="max-h-[38rem] overflow-auto rounded-md border border-line bg-surface">
        <table ref={ref} className="w-full border-collapse text-[0.8125rem] tabular-nums">
          <caption className="sr-only">{title}</caption>
          <thead>
            {headRows.map((cells, r) => (
              <tr key={r}>
                {r === 0 ? (
                  <th
                    scope="col"
                    rowSpan={headRows.length}
                    className="sticky left-0 top-0 z-20 border-b border-r border-line bg-sunken px-2.5 py-1.5 text-left font-medium"
                  >
                    {corner}
                  </th>
                ) : null}
                {cells.map((cell, c) => (
                  <th
                    key={c}
                    scope="col"
                    className={`sticky z-10 border-b border-line bg-sunken px-2.5 py-1.5 text-right font-medium ${highlight?.col === c && r === headRows.length - 1 ? "text-cobalt" : ""}`}
                    style={{ top: `${r * 1.95}rem` }}
                  >
                    {cell}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className={highlight?.row === r ? "bg-cobalt-wash" : r % 5 === 4 ? "border-b border-line" : ""}>
                <th scope="row" className={`sticky left-0 border-r border-line bg-surface px-2.5 py-1 text-left font-medium ${highlight?.row === r ? "!bg-cobalt-wash text-cobalt" : ""}`}>
                  {row.head}
                </th>
                {row.cells.map((cell, c) => {
                  const hit = highlight?.row === r && highlight.col === c;
                  return (
                    <td
                      key={c}
                      className={`px-2.5 py-1 text-right ${highlight?.col === c && !hit ? "bg-cobalt-wash/60" : ""}`}
                    >
                      {hit ? <span className="mark font-semibold">{cell}</span> : cell}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note ? (
        <p className="mt-2 max-w-3xl text-sm text-ink-2">
          <i>{labels.note}</i> {note}
        </p>
      ) : null}
    </div>
  );
}

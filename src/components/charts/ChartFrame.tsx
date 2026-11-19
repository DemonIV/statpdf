"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { KitLabels } from "@/components/tools/kit/labels";
import { Icon } from "@/components/ui/Icon";
import { trackChartDownload } from "@/lib/analytics";
import { useIsClient } from "@/lib/useStore";
import { downloadChart } from "./export";

// The frame shared by every chart: an APA figure heading, the SVG drawn at
// the width it is shown at (so text never shrinks on a phone), one hover
// tooltip, a legend, SVG/PNG downloads and a table view of the values.

export interface Size {
  width: number;
  height: number;
}

export interface Tip {
  /** Position in SVG pixels. */
  show: (x: number, y: number, content: ReactNode) => void;
  hide: () => void;
}

export interface LegendItem {
  name: string;
  color: string;
  kind?: "line" | "rect" | "dot";
}

export interface TableView {
  head: ReactNode[];
  rows: ReactNode[][];
}

export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
      {items.map((item) => (
        <li key={item.name} className="flex items-center gap-1.5">
          <svg width="18" height="12" aria-hidden="true" className="shrink-0">
            {item.kind === "rect" ? (
              <rect x="3" y="1" width="12" height="10" rx="2" fill={item.color} />
            ) : item.kind === "dot" ? (
              <circle cx="9" cy="6" r="4" fill={item.color} />
            ) : (
              <line x1="1" y1="6" x2="17" y2="6" stroke={item.color} strokeWidth="2.5" strokeLinecap="round" />
            )}
          </svg>
          {item.name}
        </li>
      ))}
    </ul>
  );
}

export function ChartFrame({
  number,
  title,
  description,
  labels,
  toolId,
  fileName,
  aspect = 0.58,
  minHeight = 240,
  maxHeight = 400,
  legend,
  caption,
  table,
  children,
}: {
  number: number;
  title: string;
  /** Accessible summary of what the chart shows. */
  description: string;
  labels: KitLabels;
  toolId: string;
  fileName: string;
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
  legend?: LegendItem[];
  caption?: ReactNode;
  table?: TableView;
  children: (size: Size, tip: Tip) => ReactNode;
}) {
  // Charts draw only in the browser: Math.exp/pow can differ in the last bit
  // between the server's and the browser's engine, which would make SVG
  // coordinates mismatch during hydration. The frame keeps its size meanwhile.
  const isClient = useIsClient();
  const boxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(640);
  const [tip, setTip] = useState<{ x: number; y: number; content: ReactNode } | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const height = Math.round(Math.min(maxHeight, Math.max(minHeight, width * aspect)));
  const tipApi: Tip = {
    show: (x, y, content) => setTip({ x, y, content }),
    hide: () => setTip(null),
  };

  const download = async (format: "svg" | "png") => {
    if (!svgRef.current) return;
    await downloadChart(svgRef.current, format, fileName);
    trackChartDownload(toolId, format);
  };

  return (
    <figure className="max-w-[52rem]">
      <div className="mb-2">
        <p className="text-sm font-semibold text-ink">
          {labels.figure} {number}
        </p>
        <p className="font-serif text-[1.05rem] italic text-ink">{title}</p>
      </div>
      <div className="rounded-lg border border-line bg-surface p-2 sm:p-3">
        <div ref={boxRef} className="relative" onPointerLeave={() => setTip(null)}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            role="img"
            aria-label={description}
            className="block h-auto w-full touch-pan-y select-none"
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {isClient ? children({ width, height }, tipApi) : null}
          </svg>
          {tip ? (
            <div
              className="pointer-events-none absolute z-10 w-max max-w-[16rem] -translate-x-1/2 -translate-y-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink shadow-md"
              style={{ left: Math.min(Math.max(tip.x, 90), width - 90), top: Math.max(tip.y - 10, 0) }}
            >
              {tip.content}
            </div>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
          {legend && legend.length > 1 ? <Legend items={legend} /> : <span />}
          <div className="no-print flex items-center gap-1 text-sm text-ink-3">
            <Icon name="download" size={16} />
            <span className="mr-1">{labels.downloadChart}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => download("svg")}>
              SVG
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => download("png")}>
              PNG
            </button>
          </div>
        </div>
      </div>
      {caption ? <figcaption className="mt-2 max-w-3xl text-sm text-ink-2">{caption}</figcaption> : null}
      {table ? (
        <details className="no-print mt-2 text-sm">
          <summary className="text-ink-2 hover:text-ink">{labels.tableView}</summary>
          <div className="mt-2 max-h-80 overflow-auto">
            <table className="apa-table">
              <thead>
                <tr>
                  {table.head.map((h, i) => (
                    <th key={i} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
    </figure>
  );
}

/** Tooltip body: the value leads, the name follows. */
export function TipBody({ title, rows }: { title?: ReactNode; rows: { label: ReactNode; value: ReactNode }[] }) {
  return (
    <div>
      {title ? <p className="mb-0.5 text-xs text-ink-3">{title}</p> : null}
      {rows.map((row, i) => (
        <p key={i} className="flex items-baseline justify-between gap-3">
          <span className="text-ink-2">{row.label}</span>
          <span className="font-semibold tabular-nums">{row.value}</span>
        </p>
      ))}
    </div>
  );
}

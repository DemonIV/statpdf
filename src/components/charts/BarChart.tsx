"use client";

import { fmt } from "@/lib/format";
import { columnPath, leftMargin, XBands, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { SERIES } from "./palette";
import { linearScale, niceDomain, niceTicks, tickDigits } from "./scale";
import type { ChartBase } from "./types";

export interface BarSeries {
  name: string;
  values: number[];
}

/** Grouped columns: one group per category, one column per series. */
export function BarChart({
  categories,
  series,
  yTitle,
  xTitle,
  format,
  yMax,
  ...base
}: ChartBase & {
  categories: string[];
  series: BarSeries[];
  yTitle?: string;
  xTitle?: string;
  /** Formats values in tooltips and the table view. */
  format: (v: number) => string;
  yMax?: number;
}) {
  const { locale } = base;
  const shown = series.slice(0, SERIES.length);
  const legend = shown.map((s, j) => ({ name: s.name, color: SERIES[j], kind: "rect" as const }));

  return (
    <ChartFrame
      {...base}
      legend={legend}
      table={{
        head: ["", ...shown.map((s) => s.name)],
        rows: categories.map((c, i) => [c, ...shown.map((s) => format(s.values[i]))]),
      }}
    >
      {({ width, height }, tip) => {
        const top = yMax ?? niceDomain(0, Math.max(...shown.flatMap((s) => s.values), 1e-9), 5)[1];
        const yTicks = niceTicks(0, top, 5);
        const yDigits = tickDigits(yTicks);
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), Boolean(yTitle));
        const right = width - 12;
        const bottom = height - (xTitle ? 48 : 30);
        const y = linearScale([0, top], [bottom, 14]);
        const band = (right - left) / Math.max(1, categories.length);
        const center = (i: number) => left + band * (i + 0.5);
        const barW = Math.max(4, Math.min(24, (band * 0.72) / shown.length - 2));
        const groupW = shown.length * barW + (shown.length - 1) * 2;

        return (
          <>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} title={yTitle} />
            {categories.map((cat, i) =>
              shown.map((s, j) => {
                const v = s.values[i] ?? 0;
                const bx = center(i) - groupW / 2 + j * (barW + 2);
                const show = () =>
                  tip.show(bx + barW / 2, y(v), <TipBody title={cat} rows={[{ label: s.name, value: format(v) }]} />);
                return (
                  <g key={`${i}-${j}`}>
                    <path d={columnPath(bx, barW, y(Math.max(0, v)), bottom)} fill={SERIES[j]} />
                    <rect
                      x={bx - 1}
                      y={14}
                      width={barW + 2}
                      height={bottom - 14}
                      fill="transparent"
                      tabIndex={0}
                      aria-label={`${cat}, ${s.name}: ${format(v)}`}
                      onPointerEnter={show}
                      onPointerLeave={tip.hide}
                      onFocus={show}
                      onBlur={tip.hide}
                      data-export="skip"
                    />
                  </g>
                );
              }),
            )}
            <XBands names={categories} center={center} band={band} y={bottom} x0={left} x1={right} title={xTitle} />
          </>
        );
      }}
    </ChartFrame>
  );
}

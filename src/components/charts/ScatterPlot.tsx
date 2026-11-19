"use client";

import { useMemo, useState } from "react";
import { fmt } from "@/lib/format";
import { leftMargin, XAxis, YAxis } from "./axes";
import { ChartFrame, TipBody, type LegendItem } from "./ChartFrame";
import { useSvgId } from "./ids";
import { extent, linearScale, niceDomain, niceTicks, pad, tickDigits } from "./scale";
import type { ChartBase } from "./types";

const MAX_POINTS = 1500;

export interface ScatterBand {
  x: number;
  lower: number;
  upper: number;
}

/**
 * Scatter plot with an optional fitted line and confidence band; with
 * `zeroLine` it doubles as a residual plot.
 */
export function ScatterPlot({
  x: xs,
  y: ys,
  xTitle,
  yTitle,
  line,
  band,
  zeroLine,
  legend,
  ...base
}: ChartBase & {
  x: number[];
  y: number[];
  xTitle: string;
  yTitle: string;
  /** Straight line y = intercept + slope · x across the x range. */
  line?: { intercept: number; slope: number };
  band?: ScatterBand[];
  zeroLine?: boolean;
  legend?: LegendItem[];
}) {
  const { locale } = base;
  const clipId = useSvgId("scatter");
  const [active, setActive] = useState<number | null>(null);
  const points = useMemo(() => {
    const all = xs.map((x, i) => ({ x, y: ys[i], i })).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    if (all.length <= MAX_POINTS) return all;
    const step = all.length / MAX_POINTS;
    return Array.from({ length: MAX_POINTS }, (_, k) => all[Math.floor(k * step)]);
  }, [xs, ys]);

  return (
    <ChartFrame {...base} legend={legend} aspect={0.68} maxHeight={430}>
      {({ width, height }, tip) => {
        const yValues = points.map((p) => p.y);
        if (band) band.forEach((b) => yValues.push(b.lower, b.upper));
        if (zeroLine) yValues.push(0);
        const [xMin, xMax] = extent(points.map((p) => p.x));
        const [x0, x1] = niceDomain(...pad([xMin, xMax], 0.04), 6);
        const [y0, y1] = niceDomain(...pad(extent(yValues), 0.04), 6);
        const yTicks = niceTicks(y0, y1, 6);
        const yDigits = tickDigits(yTicks);
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), true);
        const right = width - 14;
        const bottom = height - 48;
        const x = linearScale([x0, x1], [left, right]);
        const y = linearScale([y0, y1], [bottom, 12]);
        const xTicks = niceTicks(x0, x1, Math.max(3, Math.floor((right - left) / 70)));
        const xDigits = tickDigits(xTicks);

        const bandPath = band && band.length > 1
          ? `M${band.map((b) => `${x(b.x).toFixed(1)},${y(b.upper).toFixed(1)}`).join("L")}` +
            `L${[...band].reverse().map((b) => `${x(b.x).toFixed(1)},${y(b.lower).toFixed(1)}`).join("L")}Z`
          : "";

        const nearest = (px: number, py: number) => {
          let best = -1;
          let bestD = Infinity;
          points.forEach((p, k) => {
            const d = (x(p.x) - px) ** 2 + (y(p.y) - py) ** 2;
            if (d < bestD) {
              bestD = d;
              best = k;
            }
          });
          return bestD <= 40 ** 2 ? best : -1;
        };

        return (
          <>
            <defs>
              <clipPath id={clipId}>
                <rect x={left} y={12} width={right - left} height={bottom - 12} />
              </clipPath>
            </defs>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} title={yTitle} />
            <XAxis scale={x} ticks={xTicks} y={bottom} format={(t) => fmt(t, locale, xDigits)} title={xTitle} grid gridTop={12} />
            <g clipPath={`url(#${clipId})`}>
              {bandPath ? <path d={bandPath} fill="var(--series-1)" fillOpacity={0.1} /> : null}
              {zeroLine ? <line x1={left} x2={right} y1={y(0)} y2={y(0)} stroke="var(--ink-2)" strokeWidth={1.25} /> : null}
              {line ? (
                // Only across the observed x range: no extrapolation.
                <line
                  x1={x(xMin)}
                  x2={x(xMax)}
                  y1={y(line.intercept + line.slope * xMin)}
                  y2={y(line.intercept + line.slope * xMax)}
                  stroke="var(--ink)"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              ) : null}
            </g>
            {points.map((p, k) => (
              <circle
                key={k}
                cx={x(p.x)}
                cy={y(p.y)}
                r={k === active ? 5.5 : 4}
                fill="var(--series-1)"
                fillOpacity={k === active ? 1 : 0.85}
                stroke="var(--surface)"
                strokeWidth={2}
              />
            ))}
            <rect
              x={left}
              y={12}
              width={right - left}
              height={bottom - 12}
              fill="transparent"
              data-export="skip"
              onPointerMove={(e) => {
                const box = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                if (!box) return;
                const k = nearest(((e.clientX - box.left) / box.width) * width, ((e.clientY - box.top) / box.height) * height);
                setActive(k >= 0 ? k : null);
                if (k < 0) return tip.hide();
                const p = points[k];
                tip.show(x(p.x), y(p.y), (
                  <TipBody
                    title={`#${p.i + 1}`}
                    rows={[
                      { label: yTitle, value: fmt(p.y, locale, 2) },
                      { label: xTitle, value: fmt(p.x, locale, 2) },
                    ]}
                  />
                ));
              }}
              onPointerLeave={() => {
                setActive(null);
                tip.hide();
              }}
            />
          </>
        );
      }}
    </ChartFrame>
  );
}

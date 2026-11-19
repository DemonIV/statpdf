"use client";

import { useMemo } from "react";
import { fmt, fmtInt, fmtPct } from "@/lib/format";
import { normalPdf } from "@/lib/stats/distributions";
import { columnPath, leftMargin, XAxis, YAxis } from "./axes";
import { histogramBins } from "./bins";
import { ChartFrame, TipBody } from "./ChartFrame";
import { linearScale, niceDomain, niceTicks, tickDigits } from "./scale";
import type { ChartBase } from "./types";

/** Frequency histogram, optionally with the fitted normal curve. */
export function Histogram({
  values,
  xTitle,
  yTitle,
  normal,
  curveLabel,
  barsLabel,
  ...base
}: ChartBase & {
  values: number[];
  xTitle?: string;
  yTitle?: string;
  /** Overlay the normal curve with this mean and standard deviation. */
  normal?: { mean: number; sd: number };
  curveLabel?: string;
  barsLabel?: string;
}) {
  const { locale } = base;
  const bins = useMemo(() => histogramBins(values), [values]);
  const n = values.length;
  const digits = Math.min(4, tickDigits([0, bins.width]));
  const interval = (i: number) => `${fmt(bins.edges[i], locale, digits)} – ${fmt(bins.edges[i + 1], locale, digits)}`;

  return (
    <ChartFrame
      {...base}
      legend={
        normal && curveLabel && barsLabel
          ? [
              { name: barsLabel, color: "var(--series-1)", kind: "rect" },
              { name: curveLabel, color: "var(--ink-2)", kind: "line" },
            ]
          : undefined
      }
      table={{
        head: [xTitle ?? "", "n", "%"],
        rows: bins.counts.map((c, i) => [interval(i), fmtInt(c, locale), fmtPct(c / n, locale)]),
      }}
    >
      {({ width, height }, tip) => {
        const curvePeak = normal && normal.sd > 0 ? (n * bins.width * normalPdf(0)) / normal.sd : 0;
        const top = Math.max(...bins.counts, curvePeak, 1);
        const [, yMax] = niceDomain(0, top, 5);
        const yTicks = niceTicks(0, yMax, 5).filter((t) => Number.isInteger(t));
        const left = leftMargin(yTicks.map((t) => fmtInt(t, locale)), Boolean(yTitle));
        const bottom = height - (xTitle ? 48 : 30);
        const right = width - 12;
        const x = linearScale([bins.edges[0], bins.edges[bins.edges.length - 1]], [left, right]);
        const y = linearScale([0, yMax], [bottom, 12]);
        const xTicks = niceTicks(x.domain[0], x.domain[1], Math.max(3, Math.floor((right - left) / 80)));
        const xDigits = tickDigits(xTicks);

        let curve = "";
        if (normal && normal.sd > 0) {
          const steps = 120;
          for (let i = 0; i <= steps; i += 1) {
            const v = x.domain[0] + ((x.domain[1] - x.domain[0]) * i) / steps;
            const density = (n * bins.width * normalPdf((v - normal.mean) / normal.sd)) / normal.sd;
            curve += `${i === 0 ? "M" : "L"}${x(v).toFixed(1)},${y(Math.min(density, yMax)).toFixed(1)}`;
          }
        }

        return (
          <>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmtInt(t, locale)} title={yTitle} />
            {bins.counts.map((count, i) => {
              const x0 = x(bins.edges[i]);
              const x1 = x(bins.edges[i + 1]);
              const show = () =>
                tip.show((x0 + x1) / 2, y(count), (
                  <TipBody title={interval(i)} rows={[{ label: "n", value: `${fmtInt(count, locale)} (${fmtPct(count / n, locale)})` }]} />
                ));
              return (
                <g key={i}>
                  <path d={columnPath(x0 + 1, x1 - x0 - 2, y(count), bottom)} fill="var(--series-1)" />
                  <rect
                    x={x0}
                    y={12}
                    width={Math.max(1, x1 - x0)}
                    height={bottom - 12}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${interval(i)}: ${count}`}
                    onPointerEnter={show}
                    onFocus={show}
                    onBlur={tip.hide}
                    data-export="skip"
                  />
                </g>
              );
            })}
            {curve ? <path d={curve} fill="none" stroke="var(--ink-2)" strokeWidth={1.75} strokeLinejoin="round" /> : null}
            <XAxis scale={x} ticks={xTicks} y={bottom} format={(t) => fmt(t, locale, xDigits)} title={xTitle} />
          </>
        );
      }}
    </ChartFrame>
  );
}

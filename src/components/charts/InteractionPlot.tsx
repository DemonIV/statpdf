"use client";

import { fmt } from "@/lib/format";
import { fitText, leftMargin, textWidth, XBands, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { SERIES } from "./palette";
import { extent, linearScale, niceDomain, niceTicks, pad, tickDigits } from "./scale";
import type { ChartBase } from "./types";

/**
 * Two-way interaction (profile) plot: factor A on the x axis, one line per
 * level of factor B. Non-parallel lines suggest an interaction.
 */
export function InteractionPlot({
  levelsA,
  levelsB,
  means,
  yTitle,
  xTitle,
  ...base
}: ChartBase & {
  levelsA: string[];
  levelsB: string[];
  /** means[i][j]: level i of A, level j of B. */
  means: number[][];
  yTitle?: string;
  xTitle?: string;
}) {
  const { locale } = base;
  const shownB = levelsB.slice(0, SERIES.length);
  const legend = shownB.map((name, j) => ({ name, color: SERIES[j], kind: "line" as const }));

  return (
    <ChartFrame {...base} legend={legend} aspect={0.58}>
      {({ width, height }, tip) => {
        const values = means.flat().filter(Number.isFinite);
        const [lo, hi] = niceDomain(...pad(extent(values), 0.08), 6);
        const yTicks = niceTicks(lo, hi, 6);
        const yDigits = tickDigits(yTicks);
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), Boolean(yTitle));
        // Room for direct labels at the line ends when the chart is wide enough.
        const labelRoom = width >= 480 ? Math.min(120, Math.max(...shownB.map((b) => textWidth(b))) + 16) : 12;
        const right = width - labelRoom;
        const bottom = height - (xTitle ? 48 : 30);
        const y = linearScale([lo, hi], [bottom, 14]);
        const band = (right - left) / Math.max(1, levelsA.length);
        const center = (i: number) => left + band * (i + 0.5);

        return (
          <>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} title={yTitle} />
            {shownB.map((nameB, j) => {
              const pts = levelsA
                .map((_, i) => ({ i, v: means[i]?.[j] }))
                .filter((p): p is { i: number; v: number } => Number.isFinite(p.v));
              const last = pts[pts.length - 1];
              return (
                <g key={j}>
                  <path
                    d={pts.map((p, k) => `${k === 0 ? "M" : "L"}${center(p.i)},${y(p.v)}`).join("")}
                    fill="none"
                    stroke={SERIES[j]}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {pts.map((p) => {
                    const show = () =>
                      tip.show(center(p.i), y(p.v), (
                        <TipBody title={`${levelsA[p.i]} · ${nameB}`} rows={[{ label: yTitle ?? "", value: fmt(p.v, locale, 2) }]} />
                      ));
                    return (
                      <circle
                        key={p.i}
                        cx={center(p.i)}
                        cy={y(p.v)}
                        r={4.5}
                        fill={SERIES[j]}
                        stroke="var(--surface)"
                        strokeWidth={2}
                        tabIndex={0}
                        aria-label={`${levelsA[p.i]}, ${nameB}: ${fmt(p.v, locale, 2)}`}
                        onPointerEnter={show}
                        onPointerLeave={tip.hide}
                        onFocus={show}
                        onBlur={tip.hide}
                      />
                    );
                  })}
                  {labelRoom > 12 && last ? (
                    <text x={center(last.i) + 10} y={y(last.v)} dy="0.32em" fontSize={12} fill="var(--ink-2)">
                      {fitText(nameB, labelRoom + band / 2 - 14)}
                    </text>
                  ) : null}
                </g>
              );
            })}
            <XBands names={levelsA} center={center} band={band} y={bottom} x0={left} x1={right} title={xTitle} />
          </>
        );
      }}
    </ChartFrame>
  );
}

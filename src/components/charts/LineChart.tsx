"use client";

import { useState } from "react";
import { fmt } from "@/lib/format";
import { leftMargin, XAxis, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { SERIES } from "./palette";
import { extent, linearScale, niceDomain, niceTicks, tickDigits } from "./scale";
import type { ChartBase } from "./types";

export interface LineSeries {
  name: string;
  points: { x: number; y: number }[];
}

/** Line chart with a crosshair readout (used for power curves). */
export function LineChart({
  series,
  xTitle,
  yTitle,
  yDomain,
  refY,
  refX,
  xFormat,
  yFormat,
  ...base
}: ChartBase & {
  series: LineSeries[];
  xTitle: string;
  yTitle: string;
  yDomain?: [number, number];
  refY?: { value: number; label: string };
  refX?: { value: number; label: string };
  xFormat?: (v: number) => string;
  yFormat?: (v: number) => string;
}) {
  const { locale } = base;
  const [hoverX, setHoverX] = useState<number | null>(null);
  const legend = series.map((s, i) => ({ name: s.name, color: SERIES[i % SERIES.length], kind: "line" as const }));
  const allX = series.flatMap((s) => s.points.map((p) => p.x));

  return (
    <ChartFrame {...base} legend={legend} aspect={0.55}>
      {({ width, height }, tip) => {
        const [x0, x1] = extent(allX);
        const [y0, y1] = yDomain ?? niceDomain(...extent(series.flatMap((s) => s.points.map((p) => p.y))), 5);
        const yTicks = niceTicks(y0, y1, 5);
        const yDigits = tickDigits(yTicks);
        const yF = yFormat ?? ((v: number) => fmt(v, locale, yDigits));
        const left = leftMargin(yTicks.map(yF), true);
        const right = width - 14;
        const bottom = height - 48;
        const x = linearScale([x0, x1], [left, right]);
        const y = linearScale([y0, y1], [bottom, 14]);
        const xTicks = niceTicks(x0, x1, Math.max(3, Math.floor((right - left) / 70)));
        const xF = xFormat ?? ((v: number) => fmt(v, locale, tickDigits(xTicks)));

        const nearestX = (v: number) => {
          const pts = series[0]?.points ?? [];
          let best = pts[0]?.x ?? v;
          for (const p of pts) if (Math.abs(p.x - v) < Math.abs(best - v)) best = p.x;
          return best;
        };

        return (
          <>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={yF} title={yTitle} />
            {refY ? (
              <g>
                <line x1={left} x2={right} y1={y(refY.value)} y2={y(refY.value)} stroke="var(--ink-2)" strokeWidth={1.25} strokeDasharray="5 4" />
                <text x={left + 6} y={y(refY.value) - 6} fontSize={12} fill="var(--ink-2)">
                  {refY.label}
                </text>
              </g>
            ) : null}
            {refX && refX.value >= x0 && refX.value <= x1 ? (
              <g>
                <line x1={x(refX.value)} x2={x(refX.value)} y1={14} y2={bottom} stroke="var(--ink-2)" strokeWidth={1.25} strokeDasharray="5 4" />
                <text x={x(refX.value) + 6} y={26} fontSize={12} fill="var(--ink-2)">
                  {refX.label}
                </text>
              </g>
            ) : null}
            {series.map((s, i) => (
              <path
                key={s.name}
                d={s.points.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`).join("")}
                fill="none"
                stroke={SERIES[i % SERIES.length]}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {hoverX !== null ? (
              <g data-export="skip">
                <line x1={x(hoverX)} x2={x(hoverX)} y1={14} y2={bottom} stroke="var(--ink-3)" strokeWidth={1} />
                {series.map((s, i) => {
                  const p = s.points.find((q) => q.x === hoverX);
                  return p ? <circle key={i} cx={x(p.x)} cy={y(p.y)} r={4.5} fill={SERIES[i % SERIES.length]} stroke="var(--surface)" strokeWidth={2} /> : null;
                })}
              </g>
            ) : null}
            <XAxis scale={x} ticks={xTicks} y={bottom} format={xF} title={xTitle} />
            <rect
              x={left}
              y={14}
              width={right - left}
              height={bottom - 14}
              fill="transparent"
              data-export="skip"
              onPointerMove={(e) => {
                const box = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                if (!box) return;
                const v = nearestX(x.invert(((e.clientX - box.left) / box.width) * width));
                setHoverX(v);
                const first = series[0]?.points.find((p) => p.x === v);
                tip.show(x(v), first ? y(first.y) : 14, (
                  <TipBody
                    title={`${xTitle}: ${xF(v)}`}
                    rows={series.map((s) => ({ label: s.name, value: yF(s.points.find((p) => p.x === v)?.y ?? NaN) }))}
                  />
                ));
              }}
              onPointerLeave={() => {
                setHoverX(null);
                tip.hide();
              }}
            />
          </>
        );
      }}
    </ChartFrame>
  );
}

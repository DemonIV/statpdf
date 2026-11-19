"use client";

import { useMemo, useState } from "react";
import { useSvgId } from "./ids";
import { fmt } from "@/lib/format";
import { mean as meanOf, sd as sdOf } from "@/lib/stats/descriptive";
import { qqPoints } from "@/lib/stats/normality";
import { leftMargin, XAxis, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { extent, linearScale, niceDomain, niceTicks, pad, tickDigits } from "./scale";
import type { ChartBase } from "./types";

const MAX_POINTS = 800;

/** Normal Q-Q plot with the line expected under normality (mean + sd · z). */
export function QQPlot({
  values,
  xTitle,
  yTitle,
  ...base
}: ChartBase & { values: number[]; xTitle: string; yTitle: string }) {
  const { locale } = base;
  const [active, setActive] = useState<number | null>(null);
  const clipId = useSvgId("qq");
  const points = useMemo(() => {
    const all = qqPoints(values);
    if (all.length <= MAX_POINTS) return all;
    const step = all.length / MAX_POINTS;
    return Array.from({ length: MAX_POINTS }, (_, i) => all[Math.floor(i * step)]);
  }, [values]);
  const m = meanOf(values);
  const s = sdOf(values);

  return (
    <ChartFrame {...base} aspect={0.75} maxHeight={440}>
      {({ width, height }, tip) => {
        const [x0, x1] = niceDomain(...pad(extent(points.map((p) => p.theoretical)), 0.04), 6);
        const [y0, y1] = niceDomain(...pad(extent(points.map((p) => p.sample)), 0.04), 6);
        const yTicks = niceTicks(y0, y1, 6);
        const yDigits = tickDigits(yTicks);
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), true);
        const right = width - 14;
        const bottom = height - 48;
        const x = linearScale([x0, x1], [left, right]);
        const y = linearScale([y0, y1], [bottom, 12]);
        const xTicks = niceTicks(x0, x1, Math.max(3, Math.floor((right - left) / 70)));
        const xDigits = tickDigits(xTicks);

        const nearest = (px: number, py: number) => {
          let best = -1;
          let bestD = Infinity;
          points.forEach((p, i) => {
            const d = (x(p.theoretical) - px) ** 2 + (y(p.sample) - py) ** 2;
            if (d < bestD) {
              bestD = d;
              best = i;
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
            {s > 0 ? (
              <line
                x1={x(x0)}
                x2={x(x1)}
                y1={y(m + s * x0)}
                y2={y(m + s * x1)}
                stroke="var(--ink-2)"
                strokeWidth={1.5}
                clipPath={`url(#${clipId})`}
              />
            ) : null}
            {points.map((p, i) => (
              <circle
                key={i}
                cx={x(p.theoretical)}
                cy={y(p.sample)}
                r={i === active ? 5.5 : 4}
                fill="var(--series-1)"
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
                const px = ((e.clientX - box.left) / box.width) * width;
                const py = ((e.clientY - box.top) / box.height) * height;
                const i = nearest(px, py);
                setActive(i >= 0 ? i : null);
                if (i < 0) return tip.hide();
                const p = points[i];
                tip.show(x(p.theoretical), y(p.sample), (
                  <TipBody
                    rows={[
                      { label: yTitle, value: fmt(p.sample, locale, 2) },
                      { label: "z", value: fmt(p.theoretical, locale, 2) },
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

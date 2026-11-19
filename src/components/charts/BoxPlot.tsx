"use client";

import { useMemo } from "react";
import { fmt, fmtInt } from "@/lib/format";
import { mean, quantileSorted, sortedCopy } from "@/lib/stats/descriptive";
import { leftMargin, XBands, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { extent, linearScale, niceDomain, niceTicks, pad, tickDigits } from "./scale";
import type { ChartBase } from "./types";

export interface BoxGroup {
  name: string;
  values: number[];
}

interface BoxStats {
  name: string;
  n: number;
  q1: number;
  median: number;
  q3: number;
  low: number;
  high: number;
  mean: number;
  outliers: number[];
}

function boxStats(group: BoxGroup): BoxStats | null {
  const sorted = sortedCopy(group.values.filter(Number.isFinite));
  if (sorted.length === 0) return null;
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  const inside = sorted.filter((v) => v >= q1 - 1.5 * iqr && v <= q3 + 1.5 * iqr);
  return {
    name: group.name,
    n: sorted.length,
    q1,
    median: quantileSorted(sorted, 0.5),
    q3,
    low: inside[0] ?? sorted[0],
    high: inside[inside.length - 1] ?? sorted[sorted.length - 1],
    mean: mean(sorted),
    outliers: sorted.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr),
  };
}

/** Tukey box plots: median, quartiles, 1.5 × IQR whiskers, outliers, mean (◆). */
export function BoxPlot({
  groups,
  yTitle,
  names,
  ...base
}: ChartBase & {
  groups: BoxGroup[];
  yTitle?: string;
  /** Row labels of the table view: n, min, Q1, median, Q3, max, mean. */
  names: { median: string; mean: string; whiskers: string };
}) {
  const { locale } = base;
  const stats = useMemo(() => groups.map(boxStats).filter((s): s is BoxStats => s !== null), [groups]);
  const all = groups.flatMap((g) => g.values);
  const digits = Math.min(3, Math.max(...all.map((v) => (Number.isInteger(v) ? 0 : 2)), 0));
  const f = (v: number) => fmt(v, locale, digits);

  return (
    <ChartFrame
      {...base}
      table={{
        head: ["", "n", "Min", "Q1", names.median, "Q3", "Max", names.mean],
        rows: stats.map((s) => [s.name, fmtInt(s.n, locale), f(Math.min(s.low, ...s.outliers)), f(s.q1), f(s.median), f(s.q3), f(Math.max(s.high, ...s.outliers)), fmt(s.mean, locale, 2)]),
      }}
    >
      {({ width, height }, tip) => {
        const [lo, hi] = niceDomain(...pad(extent(all), 0.04), 6);
        const yTicks = niceTicks(lo, hi, 6);
        const yDigits = tickDigits(yTicks);
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), Boolean(yTitle));
        const right = width - 12;
        const bottom = height - 30;
        const y = linearScale([lo, hi], [bottom, 12]);
        const band = (right - left) / Math.max(1, stats.length);
        const boxW = Math.max(14, Math.min(56, band * 0.42));
        const center = (i: number) => left + band * (i + 0.5);

        return (
          <>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} title={yTitle} />
            {stats.map((s, i) => {
              const cx = center(i);
              const show = () =>
                tip.show(cx, y(s.q3), (
                  <TipBody
                    title={s.name}
                    rows={[
                      { label: "n", value: fmtInt(s.n, locale) },
                      { label: names.median, value: f(s.median) },
                      { label: "Q1 – Q3", value: `${f(s.q1)} – ${f(s.q3)}` },
                      { label: names.whiskers, value: `${f(s.low)} – ${f(s.high)}` },
                      { label: names.mean, value: fmt(s.mean, locale, 2) },
                    ]}
                  />
                ));
              return (
                <g key={i}>
                  <line x1={cx} x2={cx} y1={y(s.low)} y2={y(s.q1)} stroke="var(--ink-3)" strokeWidth={1.25} />
                  <line x1={cx} x2={cx} y1={y(s.q3)} y2={y(s.high)} stroke="var(--ink-3)" strokeWidth={1.25} />
                  <line x1={cx - boxW / 4} x2={cx + boxW / 4} y1={y(s.low)} y2={y(s.low)} stroke="var(--ink-3)" strokeWidth={1.25} />
                  <line x1={cx - boxW / 4} x2={cx + boxW / 4} y1={y(s.high)} y2={y(s.high)} stroke="var(--ink-3)" strokeWidth={1.25} />
                  <rect
                    x={cx - boxW / 2}
                    y={y(s.q3)}
                    width={boxW}
                    height={Math.max(1, y(s.q1) - y(s.q3))}
                    rx={3}
                    fill="var(--series-1)"
                    fillOpacity={0.12}
                    stroke="var(--series-1)"
                    strokeWidth={1.5}
                  />
                  <line x1={cx - boxW / 2} x2={cx + boxW / 2} y1={y(s.median)} y2={y(s.median)} stroke="var(--ink)" strokeWidth={2} />
                  <path
                    d={`M${cx},${y(s.mean) - 5}l5,5l-5,5l-5,-5z`}
                    fill="var(--ink)"
                    stroke="var(--surface)"
                    strokeWidth={1.5}
                  />
                  {s.outliers.map((v, k) => (
                    <circle key={k} cx={cx} cy={y(v)} r={3.5} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={1.25} />
                  ))}
                  <rect
                    x={cx - band / 2}
                    y={12}
                    width={band}
                    height={bottom - 12}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${s.name}: ${names.median} ${f(s.median)}`}
                    onPointerEnter={show}
                    onFocus={show}
                    onBlur={tip.hide}
                    data-export="skip"
                  />
                </g>
              );
            })}
            <XBands names={stats.map((s) => s.name)} center={center} band={band} y={bottom} x0={left} x1={right} />
          </>
        );
      }}
    </ChartFrame>
  );
}

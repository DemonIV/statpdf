"use client";

import { fmt, fmtInt } from "@/lib/format";
import { leftMargin, XBands, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { extent, linearScale, niceDomain, niceTicks, pad, tickDigits } from "./scale";
import type { ChartBase } from "./types";

export interface MeanItem {
  name: string;
  mean: number;
  lower: number;
  upper: number;
  n?: number;
}

/**
 * Means with confidence-interval error bars. `connect` joins the means
 * (conditions measured on the same people); `reference` draws a test value.
 */
export function MeansPlot({
  items,
  yTitle,
  ciLabel,
  meanLabel,
  connect,
  reference,
  digits = 2,
  ...base
}: ChartBase & {
  items: MeanItem[];
  yTitle?: string;
  ciLabel: string;
  meanLabel: string;
  connect?: boolean;
  reference?: { value: number; label: string };
  digits?: number;
}) {
  const { locale } = base;
  const f = (v: number) => fmt(v, locale, digits);

  return (
    <ChartFrame
      {...base}
      aspect={0.5}
      maxHeight={360}
      table={{
        head: ["", meanLabel, ciLabel, "n"],
        rows: items.map((it) => [it.name, f(it.mean), `${f(it.lower)} – ${f(it.upper)}`, it.n !== undefined ? fmtInt(it.n, locale) : "—"]),
      }}
    >
      {({ width, height }, tip) => {
        const values = items.flatMap((it) => [it.lower, it.upper, it.mean]);
        if (reference) values.push(reference.value);
        const [lo, hi] = niceDomain(...pad(extent(values), 0.08), 6);
        const yTicks = niceTicks(lo, hi, 6);
        const yDigits = tickDigits(yTicks);
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), Boolean(yTitle));
        const right = width - 12;
        const bottom = height - 30;
        const y = linearScale([lo, hi], [bottom, 14]);
        const band = (right - left) / Math.max(1, items.length);
        const center = (i: number) => left + band * (i + 0.5);
        const cap = Math.min(10, band * 0.12);

        return (
          <>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} title={yTitle} />
            {reference ? (
              <g>
                <line x1={left} x2={right} y1={y(reference.value)} y2={y(reference.value)} stroke="var(--ink-2)" strokeWidth={1.25} strokeDasharray="5 4" />
                <text x={right} y={y(reference.value) - 6} textAnchor="end" fontSize={12} fill="var(--ink-2)">
                  {reference.label}
                </text>
              </g>
            ) : null}
            {connect && items.length > 1 ? (
              <path
                d={items.map((it, i) => `${i === 0 ? "M" : "L"}${center(i)},${y(it.mean)}`).join("")}
                fill="none"
                stroke="var(--series-1)"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            ) : null}
            {items.map((it, i) => {
              const cx = center(i);
              const show = () =>
                tip.show(cx, y(it.upper), (
                  <TipBody
                    title={it.name}
                    rows={[
                      { label: meanLabel, value: f(it.mean) },
                      { label: ciLabel, value: `${f(it.lower)} – ${f(it.upper)}` },
                      ...(it.n !== undefined ? [{ label: "n", value: fmtInt(it.n, locale) }] : []),
                    ]}
                  />
                ));
              return (
                <g key={i}>
                  <line x1={cx} x2={cx} y1={y(it.lower)} y2={y(it.upper)} stroke="var(--ink-2)" strokeWidth={1.5} />
                  <line x1={cx - cap} x2={cx + cap} y1={y(it.lower)} y2={y(it.lower)} stroke="var(--ink-2)" strokeWidth={1.5} />
                  <line x1={cx - cap} x2={cx + cap} y1={y(it.upper)} y2={y(it.upper)} stroke="var(--ink-2)" strokeWidth={1.5} />
                  <circle cx={cx} cy={y(it.mean)} r={5.5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
                  <rect
                    x={cx - band / 2}
                    y={14}
                    width={band}
                    height={bottom - 14}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${it.name}: ${meanLabel} ${f(it.mean)}`}
                    onPointerEnter={show}
                    onFocus={show}
                    onBlur={tip.hide}
                    data-export="skip"
                  />
                </g>
              );
            })}
            <XBands names={items.map((it) => it.name)} center={center} band={band} y={bottom} x0={left} x1={right} />
          </>
        );
      }}
    </ChartFrame>
  );
}

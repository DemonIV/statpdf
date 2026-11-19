"use client";

import { fmt } from "@/lib/format";
import { mean } from "@/lib/stats/descriptive";
import { leftMargin, XBands, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { extent, linearScale, niceDomain, niceTicks, pad, tickDigits } from "./scale";
import type { ChartBase } from "./types";

const MAX_LINES = 200;

/** Before-after slope chart: one thin line per person, the mean change on top. */
export function PairedPlot({
  first,
  second,
  names,
  yTitle,
  meanLabel,
  ...base
}: ChartBase & {
  first: number[];
  second: number[];
  names: [string, string];
  yTitle?: string;
  meanLabel: string;
}) {
  const { locale } = base;
  const n = Math.min(first.length, second.length);
  const step = Math.max(1, n / MAX_LINES);
  const shown = Array.from({ length: Math.min(n, MAX_LINES) }, (_, i) => Math.floor(i * step));
  const m1 = mean(first.slice(0, n));
  const m2 = mean(second.slice(0, n));

  return (
    <ChartFrame {...base} aspect={0.62} maxHeight={420}>
      {({ width, height }, tip) => {
        const [lo, hi] = niceDomain(...pad(extent([...first.slice(0, n), ...second.slice(0, n)]), 0.05), 6);
        const yTicks = niceTicks(lo, hi, 6);
        const yDigits = tickDigits(yTicks);
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), Boolean(yTitle));
        const right = width - 12;
        const bottom = height - 30;
        const y = linearScale([lo, hi], [bottom, 14]);
        const band = (right - left) / 2;
        const center = (i: number) => left + band * (i + 0.5);
        const xa = center(0);
        const xb = center(1);
        const showMean = () =>
          tip.show((xa + xb) / 2, Math.min(y(m1), y(m2)), (
            <TipBody
              title={meanLabel}
              rows={[
                { label: names[0], value: fmt(m1, locale, 2) },
                { label: names[1], value: fmt(m2, locale, 2) },
              ]}
            />
          ));

        return (
          <>
            <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} title={yTitle} />
            {shown.map((i) => (
              <line
                key={i}
                x1={xa}
                x2={xb}
                y1={y(first[i])}
                y2={y(second[i])}
                stroke="var(--ink-3)"
                strokeOpacity={0.45}
                strokeWidth={1}
              />
            ))}
            <line x1={xa} x2={xb} y1={y(m1)} y2={y(m2)} stroke="var(--series-1)" strokeWidth={3} strokeLinecap="round" />
            {[
              [xa, m1],
              [xb, m2],
            ].map(([cx, v], k) => (
              <circle key={k} cx={cx} cy={y(v)} r={6} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
            ))}
            <rect
              x={xa - 12}
              y={14}
              width={xb - xa + 24}
              height={bottom - 14}
              fill="transparent"
              tabIndex={0}
              aria-label={`${meanLabel}: ${names[0]} ${fmt(m1, locale, 2)}, ${names[1]} ${fmt(m2, locale, 2)}`}
              onPointerEnter={showMean}
              onFocus={showMean}
              onBlur={tip.hide}
              data-export="skip"
            />
            <XBands names={names} center={center} band={band} y={bottom} x0={left} x1={right} />
          </>
        );
      }}
    </ChartFrame>
  );
}

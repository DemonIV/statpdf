"use client";

import { useState } from "react";
import { fmt, fmtSmart } from "@/lib/format";
import { leftMargin, XAxis, YAxis } from "./axes";
import { ChartFrame, TipBody } from "./ChartFrame";
import { useSvgId } from "./ids";
import { linearScale, niceTicks, tickDigits } from "./scale";
import type { ChartBase } from "./types";

export interface Marker {
  x: number;
  label: string;
}

interface Shared {
  xTitle?: string;
  markers?: Marker[];
  /** Tooltip labels for the density and the cumulative probability. */
  names: { density: string; cumulative: string };
  cdf?: (x: number) => number;
}

export type DensityProps = ChartBase &
  Shared &
  (
    | {
        kind: "continuous";
        pdf: (x: number) => number;
        domain: [number, number];
        /** Shaded intervals (the probability or rejection region). */
        shade: [number, number][];
      }
    | {
        kind: "discrete";
        pmf: (k: number) => number;
        kMin: number;
        kMax: number;
        shade: (k: number) => boolean;
      }
  );

const STEPS = 240;

/** A probability density (or mass) function with its shaded area. */
export function DensityPlot(props: DensityProps) {
  const { xTitle, markers, names, cdf, ...base } = props;
  const { locale } = base;
  const clipId = useSvgId("density");
  const [hover, setHover] = useState<number | null>(null);

  return (
    <ChartFrame {...base} aspect={0.48} minHeight={220} maxHeight={340}>
      {({ width, height }, tip) => {
        const bottom = height - (xTitle ? 48 : 30);
        const top = markers && markers.length > 0 ? 30 : 14;
        const right = width - 14;

        if (props.kind === "discrete") {
          const ks: number[] = [];
          for (let k = props.kMin; k <= props.kMax; k += 1) ks.push(k);
          const probs = ks.map((k) => props.pmf(k));
          const yMax = Math.max(...probs, 1e-12) * 1.08;
          const yTicks = niceTicks(0, yMax, 4);
          const yDigits = Math.max(2, tickDigits(yTicks));
          const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), false);
          const x = linearScale([props.kMin - 0.5, props.kMax + 0.5], [left, right]);
          const y = linearScale([0, yTicks[yTicks.length - 1] ?? yMax], [bottom, top]);
          const band = (right - left) / ks.length;
          const barW = Math.max(1, Math.min(24, band - 2));
          const xTicks = niceTicks(props.kMin, props.kMax, Math.max(3, Math.floor((right - left) / 60))).filter(Number.isInteger);
          return (
            <>
              <YAxis scale={y} ticks={yTicks} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} />
              {ks.map((k, i) => {
                const show = () =>
                  tip.show(x(k), y(probs[i]), (
                    <TipBody
                      title={`x = ${k}`}
                      rows={[
                        { label: names.density, value: fmtSmart(probs[i], locale, 4) },
                        ...(cdf ? [{ label: names.cumulative, value: fmtSmart(cdf(k), locale, 4) }] : []),
                      ]}
                    />
                  ));
                return (
                  <g key={k}>
                    <rect
                      x={x(k) - barW / 2}
                      y={y(probs[i])}
                      width={barW}
                      height={Math.max(0, bottom - y(probs[i]))}
                      rx={Math.min(3, barW / 2)}
                      fill={props.shade(k) ? "var(--series-1)" : "var(--line)"}
                    />
                    <rect
                      x={x(k) - band / 2}
                      y={top}
                      width={band}
                      height={bottom - top}
                      fill="transparent"
                      onPointerEnter={show}
                      onPointerLeave={tip.hide}
                      data-export="skip"
                    />
                  </g>
                );
              })}
              <XAxis scale={x} ticks={xTicks} y={bottom} format={(t) => String(t)} title={xTitle} />
            </>
          );
        }

        const [d0, d1] = props.domain;
        const xs = Array.from({ length: STEPS + 1 }, (_, i) => d0 + ((d1 - d0) * i) / STEPS);
        const ys = xs.map((v) => props.pdf(v));
        const finite = ys.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
        // Densities that shoot to infinity (χ² with 1 df at 0) are clipped.
        const cap = (finite[Math.floor(finite.length * 0.97)] ?? 1) * 1.6;
        const yMax = Math.min(Math.max(...finite, 1e-12), cap) * 1.1;
        const yTicks = niceTicks(0, yMax, 4);
        const yDigits = Math.max(1, tickDigits(yTicks));
        const left = leftMargin(yTicks.map((t) => fmt(t, locale, yDigits)), false);
        const x = linearScale([d0, d1], [left, right]);
        const y = linearScale([0, Math.max(yTicks[yTicks.length - 1] ?? yMax, yMax)], [bottom, top]);
        const xTicks = niceTicks(d0, d1, Math.max(3, Math.floor((right - left) / 70)));
        const xDigits = tickDigits(xTicks);
        const yOf = (v: number) => y(Number.isFinite(v) ? Math.min(v, y.domain[1] * 1.5) : y.domain[1] * 1.5);
        const curve = xs.map((v, i) => `${i === 0 ? "M" : "L"}${x(v).toFixed(1)},${yOf(ys[i]).toFixed(1)}`).join("");

        const area = ([a, b]: [number, number]) => {
          const lo = Math.max(a, d0);
          const hi = Math.min(b, d1);
          if (!(hi > lo)) return "";
          const n = Math.max(2, Math.ceil(((hi - lo) / (d1 - d0)) * STEPS));
          let path = `M${x(lo).toFixed(1)},${bottom}`;
          for (let i = 0; i <= n; i += 1) {
            const v = lo + ((hi - lo) * i) / n;
            path += `L${x(v).toFixed(1)},${yOf(props.pdf(v)).toFixed(1)}`;
          }
          return `${path}L${x(hi).toFixed(1)},${bottom}Z`;
        };

        return (
          <>
            <defs>
              <clipPath id={clipId}>
                <rect x={left} y={top} width={right - left} height={bottom - top} />
              </clipPath>
            </defs>
            <YAxis scale={y} ticks={yTicks.filter((t) => t <= y.domain[1])} left={left} right={right} format={(t) => fmt(t, locale, yDigits)} />
            <g clipPath={`url(#${clipId})`}>
              {props.shade.map((s, i) => (
                <path key={i} d={area(s)} fill="var(--mark)" />
              ))}
              <path d={curve} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" />
            </g>
            {markers?.map((m, i) =>
              m.x >= d0 && m.x <= d1 ? (
                <g key={i}>
                  <line x1={x(m.x)} x2={x(m.x)} y1={bottom} y2={top - 2} stroke="var(--ink)" strokeWidth={1.25} strokeDasharray="4 3" />
                  <text x={x(m.x)} y={top - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--ink)">
                    {m.label}
                  </text>
                </g>
              ) : null,
            )}
            {hover !== null ? (
              <line x1={x(hover)} x2={x(hover)} y1={top} y2={bottom} stroke="var(--ink-3)" strokeWidth={1} data-export="skip" />
            ) : null}
            <XAxis scale={x} ticks={xTicks} y={bottom} format={(t) => fmt(t, locale, xDigits)} title={xTitle} />
            <rect
              x={left}
              y={top}
              width={right - left}
              height={bottom - top}
              fill="transparent"
              data-export="skip"
              onPointerMove={(e) => {
                const box = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                if (!box) return;
                const v = x.invert(((e.clientX - box.left) / box.width) * width);
                setHover(v);
                tip.show(x(v), yOf(props.pdf(v)), (
                  <TipBody
                    title={`x = ${fmt(v, locale, Math.max(2, xDigits))}`}
                    rows={[
                      { label: names.density, value: fmtSmart(props.pdf(v), locale, 4) },
                      ...(cdf ? [{ label: names.cumulative, value: fmtSmart(cdf(v), locale, 4) }] : []),
                    ]}
                  />
                ));
              }}
              onPointerLeave={() => {
                setHover(null);
                tip.hide();
              }}
            />
          </>
        );
      }}
    </ChartFrame>
  );
}

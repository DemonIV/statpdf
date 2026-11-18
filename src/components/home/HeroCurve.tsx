"use client";

import { useRef, useState } from "react";
import { fmt, fmtP } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { normalPdf, normalSf } from "@/lib/stats/distributions";

// The hero: a sheet of paper with a density curve on it. Dragging the
// critical value shades the tails and updates the p-value, which is the one
// idea the whole site is built around ("PDF" twice over).

const W = 520;
const H = 400;
const LEFT = 44;
const RIGHT = 476;
const BASE = 262;
const TOP = 78;
const Z_MIN = 0.2;
const Z_MAX = 3.6;

const xOf = (z: number) => LEFT + ((z + 4) / 8) * (RIGHT - LEFT);
const yOf = (density: number) => BASE - (density / 0.4) * (BASE - TOP);

function curvePath(from: number, to: number): string {
  const steps = 60;
  let d = "";
  for (let i = 0; i <= steps; i += 1) {
    const z = from + ((to - from) * i) / steps;
    d += `${i === 0 ? "M" : "L"}${xOf(z).toFixed(2)},${yOf(normalPdf(z)).toFixed(2)}`;
  }
  return d;
}

function tailPath(from: number, to: number): string {
  return `${curvePath(from, to)}L${xOf(to).toFixed(2)},${BASE}L${xOf(from).toFixed(2)},${BASE}Z`;
}

export interface HeroCurveLabels {
  caption: string;
  z: string;
  twoTailed: string;
  oneTailed: string;
  aria: string;
}

export function HeroCurve({ locale, labels }: { locale: Locale; labels: HeroCurveLabels }) {
  const [z, setZ] = useState(1.96);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const pOne = normalSf(z);
  const pTwo = 2 * pOne;
  const significant = pTwo < 0.05;

  const moveTo = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * W;
    const value = Math.abs(((x - LEFT) / (RIGHT - LEFT)) * 8 - 4);
    setZ(Math.min(Z_MAX, Math.max(Z_MIN, Math.round(value * 100) / 100)));
  };

  return (
    <figure className="mx-auto w-full max-w-[34rem]">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full touch-none select-none"
        role="img"
        aria-label={labels.aria}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging.current) moveTo(e.clientX);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        {/* the sheet, with a folded corner */}
        <path
          d={`M14 8H${W - 64}L${W - 14} 58V${H - 8}H14Z`}
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d={`M${W - 64} 8V58H${W - 14}`}
          fill="var(--sunken)"
          stroke="var(--ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* rejection regions */}
        <path d={tailPath(-4, -z)} fill="var(--mark)" />
        <path d={tailPath(z, 4)} fill="var(--mark)" />

        {/* axis and ticks */}
        <line x1={LEFT} y1={BASE} x2={RIGHT} y2={BASE} stroke="var(--ink)" strokeWidth="1.2" />
        {[-3, -2, -1, 0, 1, 2, 3].map((tick) => (
          <g key={tick}>
            <line x1={xOf(tick)} y1={BASE} x2={xOf(tick)} y2={BASE + 5} stroke="var(--ink)" strokeWidth="1" />
            <text
              x={xOf(tick)}
              y={BASE + 20}
              textAnchor="middle"
              fontSize="12"
              fill="var(--ink-3)"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {tick === 0 ? "0" : tick > 0 ? `${tick}` : `−${-tick}`}
            </text>
          </g>
        ))}

        {/* the density curve */}
        <path d={curvePath(-4, 4)} fill="none" stroke="var(--cobalt)" strokeWidth="2.5" strokeLinecap="round" />

        {/* critical values */}
        {[-z, z].map((value) => (
          <line
            key={value}
            x1={xOf(value)}
            y1={BASE}
            x2={xOf(value)}
            y2={yOf(normalPdf(value)) - 26}
            stroke="var(--ink)"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
        ))}
        <circle cx={xOf(z)} cy={BASE} r="9" fill="var(--cobalt)" stroke="var(--surface)" strokeWidth="2.5" style={{ cursor: "ew-resize" }} />
        <text
          x={xOf(z)}
          y={yOf(normalPdf(z)) - 34}
          textAnchor="middle"
          fontSize="14"
          fontWeight="600"
          fill="var(--ink)"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          z = {fmt(z, locale, 2)}
        </text>

        {/* read-out, set like the note under a table */}
        <g fontSize="13" fill="var(--ink-2)">
          <text x={LEFT} y={BASE + 62}>
            {labels.twoTailed}
          </text>
          <text x={LEFT + 190} y={BASE + 62}>
            {labels.oneTailed}
          </text>
        </g>
        <g fontSize="26" fontFamily="var(--font-serif)" fill="var(--ink)" style={{ fontVariantNumeric: "tabular-nums" }}>
          {significant ? (
            <rect x={LEFT - 5} y={BASE + 72} width="98" height="32" rx="2" fill="var(--mark)" />
          ) : null}
          <text x={LEFT} y={BASE + 97} fill={significant ? "var(--mark-ink)" : "var(--ink)"}>
            {fmtP(pTwo, locale)}
          </text>
          <text x={LEFT + 190} y={BASE + 97}>
            {fmtP(pOne, locale)}
          </text>
        </g>
      </svg>

      <figcaption className="mt-3 text-sm text-ink-3">
        <label className="flex items-center gap-3">
          <span className="shrink-0">{labels.z}</span>
          <input
            type="range"
            min={Z_MIN}
            max={Z_MAX}
            step={0.01}
            value={z}
            onChange={(e) => setZ(Number(e.target.value))}
            aria-valuetext={`z = ${fmt(z, locale, 2)}, p = ${fmtP(pTwo, locale)}`}
            className="w-full accent-[var(--cobalt)]"
          />
        </label>
        <span className="mt-1 block">{labels.caption}</span>
      </figcaption>
    </figure>
  );
}

import type { Scale } from "./scale";

// Axes in the quiet style: hairline gridlines one step off the surface,
// muted tick labels, a slightly stronger baseline that marks anchor to.

const TICK_FONT = 12;

/** Rough rendered width of a label, for margins and truncation. */
export function textWidth(text: string, fontSize = TICK_FONT): number {
  return text.length * fontSize * 0.58;
}

export function fitText(text: string, maxWidth: number, fontSize = TICK_FONT): string {
  if (textWidth(text, fontSize) <= maxWidth) return text;
  const chars = Math.max(1, Math.floor(maxWidth / (fontSize * 0.58)) - 1);
  return `${text.slice(0, chars)}…`;
}

/** Left margin that fits the widest y tick label and the axis title. */
export function leftMargin(tickLabels: string[], hasTitle: boolean): number {
  const widest = Math.max(...tickLabels.map((t) => textWidth(t)), 12);
  return Math.ceil(widest + 12 + (hasTitle ? 22 : 4));
}

export function YAxis({
  scale,
  ticks,
  left,
  right,
  format,
  title,
}: {
  scale: Scale;
  ticks: number[];
  left: number;
  right: number;
  format: (v: number) => string;
  title?: string;
}) {
  const [y0, y1] = scale.range;
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={right} y1={scale(t)} y2={scale(t)} stroke="var(--grid)" strokeWidth={1} />
          <text x={left - 8} y={scale(t)} dy="0.32em" textAnchor="end" fontSize={TICK_FONT} fill="var(--ink-3)">
            {format(t)}
          </text>
        </g>
      ))}
      {title ? (
        <text
          transform={`translate(13 ${(y0 + y1) / 2}) rotate(-90)`}
          textAnchor="middle"
          fontSize={12.5}
          fill="var(--ink-2)"
        >
          {title}
        </text>
      ) : null}
    </g>
  );
}

export function XAxis({
  scale,
  ticks,
  y,
  format,
  title,
  baseline = true,
  grid = false,
  gridTop,
}: {
  scale: Scale;
  ticks: number[];
  /** Vertical position of the axis line. */
  y: number;
  format: (v: number) => string;
  title?: string;
  baseline?: boolean;
  /** Vertical gridlines up to `gridTop` (scatter plots). */
  grid?: boolean;
  gridTop?: number;
}) {
  const [x0, x1] = scale.range;
  return (
    <g>
      {grid && gridTop !== undefined
        ? ticks.map((t) => (
            <line key={`g${t}`} x1={scale(t)} x2={scale(t)} y1={gridTop} y2={y} stroke="var(--grid)" strokeWidth={1} />
          ))
        : null}
      {baseline ? <line x1={x0} x2={x1} y1={y} y2={y} stroke="var(--ink-3)" strokeWidth={1} /> : null}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={scale(t)} x2={scale(t)} y1={y} y2={y + 4} stroke="var(--ink-3)" strokeWidth={1} />
          <text x={scale(t)} y={y + 17} textAnchor="middle" fontSize={TICK_FONT} fill="var(--ink-3)">
            {format(t)}
          </text>
        </g>
      ))}
      {title ? (
        <text x={(x0 + x1) / 2} y={y + 38} textAnchor="middle" fontSize={12.5} fill="var(--ink-2)">
          {title}
        </text>
      ) : null}
    </g>
  );
}

/** Category labels under evenly spaced bands. */
export function XBands({
  names,
  center,
  band,
  y,
  x0,
  x1,
  title,
}: {
  names: string[];
  center: (i: number) => number;
  band: number;
  y: number;
  x0: number;
  x1: number;
  title?: string;
}) {
  return (
    <g>
      <line x1={x0} x2={x1} y1={y} y2={y} stroke="var(--ink-3)" strokeWidth={1} />
      {names.map((name, i) => (
        <text key={i} x={center(i)} y={y + 17} textAnchor="middle" fontSize={TICK_FONT} fill="var(--ink-2)">
          {fitText(name, band - 6)}
        </text>
      ))}
      {title ? (
        <text x={(x0 + x1) / 2} y={y + 38} textAnchor="middle" fontSize={12.5} fill="var(--ink-2)">
          {title}
        </text>
      ) : null}
    </g>
  );
}

/** Path of a column with rounded data-end corners and a square base. */
export function columnPath(x: number, width: number, top: number, base: number, radius = 4): string {
  const h = base - top;
  if (h <= 0 || width <= 0) return "";
  const r = Math.min(radius, width / 2, h);
  return (
    `M${x},${base}V${top + r}` +
    `Q${x},${top} ${x + r},${top}` +
    `H${x + width - r}` +
    `Q${x + width},${top} ${x + width},${top + r}` +
    `V${base}Z`
  );
}

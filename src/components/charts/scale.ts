// Linear scales and "nice" axis ticks (1, 2 or 5 × 10ⁿ steps).

export interface Scale {
  (value: number): number;
  invert: (px: number) => number;
  domain: [number, number];
  range: [number, number];
}

export function linearScale(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  const scale = ((v: number) => r0 + ((v - d0) / span) * (r1 - r0)) as Scale;
  scale.invert = (px: number) => d0 + ((px - r0) / (r1 - r0 || 1)) * span;
  scale.domain = domain;
  scale.range = range;
  return scale;
}

export function niceStep(span: number, maxTicks: number): number {
  if (!(span > 0) || !Number.isFinite(span)) return 1;
  const raw = span / Math.max(1, maxTicks);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / magnitude;
  const factor = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return factor * magnitude;
}

const clean = (v: number) => Number(v.toPrecision(12));

/** Domain widened to whole steps, so the axis starts and ends on a tick. */
export function niceDomain(min: number, max: number, maxTicks = 6): [number, number] {
  if (min === max) {
    const pad = Math.abs(min) * 0.1 || 1;
    return niceDomain(min - pad, max + pad, maxTicks);
  }
  const step = niceStep(max - min, maxTicks);
  return [clean(Math.floor(min / step) * step), clean(Math.ceil(max / step) * step)];
}

export function niceTicks(min: number, max: number, maxTicks = 6): number[] {
  const step = niceStep(max - min, maxTicks);
  const ticks: number[] = [];
  const first = Math.ceil(min / step - 1e-9) * step;
  for (let v = first; v <= max + step * 1e-9; v += step) ticks.push(clean(v));
  return ticks;
}

/** Decimal places the tick step needs (0.25 → 2, 5 → 0, 2e-7 → 6 at most). */
export function tickDigits(ticks: number[]): number {
  if (ticks.length < 2) return 0;
  const step = Math.abs(ticks[1] - ticks[0]);
  if (!(step > 0) || !Number.isFinite(step)) return 0;
  const text = String(Number(step.toPrecision(10)));
  const [mantissa, exponent] = text.split("e");
  const decimals = mantissa.includes(".") ? mantissa.length - mantissa.indexOf(".") - 1 : 0;
  return Math.max(0, Math.min(6, decimals - Number(exponent ?? 0)));
}

export function extent(values: readonly number[]): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return lo <= hi ? [lo, hi] : [0, 1];
}

export function pad([lo, hi]: [number, number], fraction = 0.05): [number, number] {
  const span = hi - lo || Math.abs(hi) || 1;
  return [lo - span * fraction, hi + span * fraction];
}

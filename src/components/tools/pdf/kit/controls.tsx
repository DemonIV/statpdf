"use client";

import { useId, type ReactNode } from "react";

// Small inputs shared by the editing tools: colour swatches and a slider.

export function ColorChoice({
  legend,
  value,
  onChange,
  colors,
  names,
  customLabel,
}: {
  legend: ReactNode;
  value: string;
  onChange: (value: string) => void;
  colors: readonly string[];
  /** Accessible names of the swatches, in the same order. */
  names: readonly string[];
  customLabel: string;
}) {
  const id = useId();
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      <div className="flex flex-wrap items-center gap-1.5">
        {colors.map((color, i) => (
          <label key={color} className="relative cursor-pointer" title={names[i]}>
            <input type="radio" name={id} className="peer sr-only" checked={value.toLowerCase() === color.toLowerCase()} onChange={() => onChange(color)} aria-label={names[i]} />
            <span
              className="block size-7 rounded-full border border-line shadow-sm ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-cobalt peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-cobalt"
              style={{ background: color }}
            />
          </label>
        ))}
        <label className="ml-1 flex items-center gap-1.5 text-sm text-ink-2">
          <input type="color" className="size-7 cursor-pointer rounded border border-line bg-surface p-0.5" value={value} onChange={(e) => onChange(e.target.value)} />
          {customLabel}
        </label>
      </div>
    </fieldset>
  );
}

export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format,
}: {
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  format: (value: number) => string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="field-label">
          {label}
        </label>
        <output htmlFor={id} className="text-sm tabular-nums text-ink-2">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="w-full accent-[var(--cobalt)]"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

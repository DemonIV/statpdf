"use client";

import { useId, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Alternative } from "@/lib/stats/ttests";
import type { ParsedNumbers, ParsedTable } from "@/lib/parse";
import type { KitLabels } from "./labels";

// Form controls for the statistics tools. Every value is kept as the text
// the user typed; parsing happens in hooks.ts so commas and points both work.

function ParseStatus({ id, text, parsed, labels, hint }: {
  id: string;
  text: string;
  parsed: ParsedNumbers;
  labels: KitLabels;
  hint?: ReactNode;
}) {
  if (text.trim() === "") {
    return (
      <p id={id} className="field-hint">
        {hint ?? labels.pasteHint}
      </p>
    );
  }
  const bad = parsed.invalid;
  return (
    <p id={id} className="field-hint">
      <span className="tabular-nums">{labels.values(parsed.values.length)}</span>
      {bad.length > 0 ? (
        <span className="text-danger">
          {" · "}
          {labels.unreadable(bad.slice(0, 4).join(", ") + (bad.length > 4 ? "…" : ""))}
        </span>
      ) : null}
    </p>
  );
}

/** A box for a list of numbers, with a running count of what was read. */
export function DataField({
  label,
  value,
  onChange,
  parsed,
  labels,
  rows = 7,
  placeholder,
  hint,
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  parsed: ParsedNumbers;
  labels: KitLabels;
  rows?: number;
  placeholder?: string;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <textarea
        id={id}
        className="control"
        rows={rows}
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        aria-describedby={`${id}-status`}
        aria-invalid={parsed.invalid.length > 0 || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <ParseStatus id={`${id}-status`} text={value} parsed={parsed} labels={labels} hint={hint} />
    </div>
  );
}

/** A data box whose label is an editable group name. */
export function GroupField({
  index,
  name,
  onName,
  value,
  onChange,
  parsed,
  labels,
  rows = 7,
  onRemove,
}: {
  index: number;
  name: string;
  onName: (name: string) => void;
  value: string;
  onChange: (value: string) => void;
  parsed: ParsedNumbers;
  labels: KitLabels;
  rows?: number;
  onRemove?: () => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="mb-1 flex items-center gap-1">
        <input
          type="text"
          value={name}
          onChange={(e) => onName(e.target.value)}
          aria-label={labels.groupName(index)}
          className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium hover:border-line focus-visible:border-cobalt"
        />
        {onRemove ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove} aria-label={labels.removeGroup(name)}>
            <Icon name="close" size={16} />
          </button>
        ) : null}
      </div>
      <textarea
        id={id}
        className="control"
        rows={rows}
        value={value}
        spellCheck={false}
        autoComplete="off"
        aria-label={name}
        aria-describedby={`${id}-status`}
        aria-invalid={parsed.invalid.length > 0 || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <ParseStatus id={`${id}-status`} text={value} parsed={parsed} labels={labels} />
    </div>
  );
}

/** A box for a pasted table (columns are variables or groups). */
export function TableField({
  label,
  value,
  onChange,
  table,
  labels,
  rows = 9,
  hint,
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  table: ParsedTable;
  labels: KitLabels;
  rows?: number;
  hint?: ReactNode;
}) {
  const id = useId();
  const empty = value.trim() === "";
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <textarea
        id={id}
        className="control whitespace-pre"
        rows={rows}
        value={value}
        spellCheck={false}
        autoComplete="off"
        aria-describedby={`${id}-status`}
        onChange={(e) => onChange(e.target.value)}
      />
      <p id={`${id}-status`} className="field-hint">
        {empty ? (
          (hint ?? labels.pasteHint)
        ) : (
          <>
            <span className="tabular-nums">{labels.tableRead(table.columns.length, table.rowCount)}</span>
            {table.skippedRows > 0 ? (
              <span className="text-danger">
                {" · "}
                {labels.skippedRows(table.skippedRows)}
              </span>
            ) : null}
          </>
        )}
      </p>
    </div>
  );
}

/** A single number. `error` marks the field invalid and explains why. */
export function NumberField({
  label,
  value,
  onChange,
  error,
  hint,
  suffix,
  placeholder,
  className,
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  hint?: ReactNode;
  suffix?: ReactNode;
  placeholder?: string;
  className?: string;
}) {
  const id = useId();
  const describedBy = error || hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={`control${suffix ? " pr-10" : ""}`}
          value={value}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-3">
            {suffix}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-hint`} className="field-hint text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  className,
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input id={id} type="text" className="control" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export interface ChoiceOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Accessible name when the visible label is a symbol. */
  title?: string;
}

/** A segmented radio group. */
export function Choice<T extends string>({
  legend,
  value,
  onChange,
  options,
  className,
}: {
  legend: ReactNode;
  value: T;
  onChange: (value: T) => void;
  options: ChoiceOption<T>[];
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className="field-label">{legend}</legend>
      <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md border border-line bg-surface p-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            title={option.title}
            className="relative cursor-pointer rounded px-3 py-1.5 text-sm text-ink-2 hover:bg-sunken hover:text-ink has-checked:bg-cobalt has-checked:text-on-cobalt has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-cobalt"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option.value}
              checked={value === option.value}
              aria-label={option.title}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: ReactNode;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <select id={id} className="control" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export type AlphaText = "0.01" | "0.05" | "0.10";

export function AlphaChoice({
  value,
  onChange,
  labels,
  locale,
}: {
  value: AlphaText;
  onChange: (value: AlphaText) => void;
  labels: KitLabels;
  locale: "tr" | "en";
}) {
  const show = (v: string) => (locale === "tr" ? v.replace(".", ",") : v);
  return (
    <Choice
      legend={labels.alpha}
      value={value}
      onChange={onChange}
      options={(["0.01", "0.05", "0.10"] as const).map((v) => ({ value: v, label: show(v) }))}
    />
  );
}

/**
 * Direction of the alternative hypothesis. `symbols` writes each option as a
 * formula, e.g. ["μ₁ ≠ μ₂", "μ₁ < μ₂", "μ₁ > μ₂"].
 */
export function AlternativeChoice({
  value,
  onChange,
  labels,
  symbols,
}: {
  value: Alternative;
  onChange: (value: Alternative) => void;
  labels: KitLabels;
  symbols: [string, string, string];
}) {
  return (
    <Choice
      legend={labels.hypothesis}
      value={value}
      onChange={onChange}
      options={[
        { value: "two-sided", label: symbols[0], title: `${labels.twoSided}: ${symbols[0]}` },
        { value: "less", label: symbols[1], title: `${labels.less}: ${symbols[1]}` },
        { value: "greater", label: symbols[2], title: `${labels.greater}: ${symbols[2]}` },
      ]}
    />
  );
}

/** A responsive row of option controls under the data boxes. */
export function OptionsRow({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4">{children}</div>;
}

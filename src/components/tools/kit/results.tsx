"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { isDataEdit, useGateActions } from "@/components/paywall/context";
import { ResultGate } from "@/components/paywall/ResultGate";
import { Icon } from "@/components/ui/Icon";
import { trackCopy } from "@/lib/analytics";
import { IS_APP } from "@/lib/app/target";
import { apaHtml, apaPlain, type ApaText } from "@/lib/apa";
import { copyRich, tableClipboard } from "./clipboard";
import type { KitLabels } from "./labels";

/** The frame of every statistics tool: an input card, then the results. */
export function ToolShell({
  labels,
  onExample,
  onClear,
  toolbar,
  input,
  output,
}: {
  labels: KitLabels;
  onExample: () => void;
  onClear: () => void;
  /** Controls shown left of the sample-data and clear buttons. */
  toolbar?: ReactNode;
  input: ReactNode;
  /** Null shows the empty state. */
  output: ReactNode | null;
}) {
  const headingId = useId();
  // The app's paywall needs to know when sample data is loaded and when the
  // user types data of their own; on the website there is no gate.
  const gate = useGateActions();
  return (
    <div>
      <div
        className="no-print rounded-lg border border-line bg-surface p-4 sm:p-5"
        onChangeCapture={gate ? (event) => (isDataEdit(event.target) ? gate.edit() : undefined) : undefined}
      >
        <div className="mb-4 flex flex-wrap items-end gap-3">
          {toolbar ? <div className="min-w-0 flex-1">{toolbar}</div> : <div className="flex-1" />}
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-quiet btn-sm"
              onClick={() => {
                gate?.example();
                onExample();
              }}
            >
              <Icon name="sparkle" size={16} />
              {labels.example}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                gate?.edit();
                onClear();
              }}
            >
              <Icon name="trash" size={16} />
              {labels.clear}
            </button>
          </div>
        </div>
        {input}
      </div>

      <section className="mt-10" aria-labelledby={headingId} data-tool-results="">
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-line pb-2">
          <h2 id={headingId} className="text-[1.75rem]">
            {labels.results}
          </h2>
          {/* The iOS web view has no print dialog. */}
          {output && !IS_APP ? (
            <button type="button" className="btn btn-ghost btn-sm no-print" onClick={() => window.print()}>
              <Icon name="print" size={16} />
              {labels.print}
            </button>
          ) : null}
        </div>
        {output ? IS_APP ? <ResultGate kind="stats">{output}</ResultGate> : output : <EmptyState labels={labels} />}
      </section>
    </div>
  );
}

export function EmptyState({ labels }: { labels: KitLabels }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-dashed border-line px-5 py-8 text-ink-2">
      <Icon name="chart" size={22} className="mt-0.5 shrink-0 text-ink-3" />
      <div>
        <p className="font-medium text-ink">{labels.emptyTitle}</p>
        <p className="mt-1 text-sm">{labels.emptyBody}</p>
      </div>
    </div>
  );
}

/** Vertical rhythm for the blocks of a result. */
export function Results({ children }: { children: ReactNode }) {
  return <div className="space-y-9">{children}</div>;
}

export interface Figure {
  label: ReactNode;
  value: ReactNode;
  /** Highlighter stroke for the figure the reader came for (a significant p). */
  mark?: boolean;
  hint?: ReactNode;
}

/** The handful of numbers a result is about, set large. */
export function KeyFigures({ items }: { items: Figure[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
      {items.map((item, i) => (
        <div key={i} className="min-w-0">
          <dt className="text-sm text-ink-3">{item.label}</dt>
          <dd className="mt-0.5 text-[1.65rem] font-semibold leading-tight text-ink">
            {item.mark ? <span className="mark">{item.value}</span> : item.value}
          </dd>
          {item.hint ? <dd className="mt-0.5 text-sm text-ink-3">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

/** One line saying whether the result is significant, never by colour alone. */
export function Verdict({
  significant,
  labels,
  children,
}: {
  significant: boolean;
  labels: KitLabels;
  children?: ReactNode;
}) {
  return (
    <p className="flex items-start gap-2 text-ink">
      <Icon name={significant ? "check" : "minus"} size={18} className="mt-[3px] shrink-0 text-ink-2" />
      <span>
        <strong className="font-semibold">{significant ? labels.significant : labels.notSignificant}</strong>
        {children ? <span className="text-ink-2"> · {children}</span> : null}
      </span>
    </p>
  );
}

export function ApaRender({ text }: { text: ApaText }) {
  return (
    <>
      {text.map((part, i) => (typeof part === "string" ? <span key={i}>{part}</span> : <i key={i}>{part.i}</i>))}
    </>
  );
}

type CopyState = "idle" | "copied" | "failed";

function useCopyState(): [CopyState, (ok: boolean) => void] {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);
  const report = (ok: boolean) => {
    setState(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2200);
  };
  return [state, report];
}

function CopyButton({ state, labels, idleLabel, onClick }: {
  state: CopyState;
  labels: KitLabels;
  idleLabel: string;
  onClick: () => void;
}) {
  return (
    <>
      <button type="button" className="btn btn-quiet btn-sm no-print" onClick={onClick}>
        <Icon name={state === "copied" ? "check" : "copy"} size={16} />
        {state === "copied" ? labels.copied : state === "failed" ? labels.copyFailed : idleLabel}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? labels.copied : state === "failed" ? labels.copyFailed : ""}
      </span>
    </>
  );
}

/** The report sentence, with a copy button that keeps the italics. */
export function ApaBox({ text, labels, toolId }: { text: ApaText; labels: KitLabels; toolId: string }) {
  const [state, report] = useCopyState();
  const copy = async () => {
    const ok = await copyRich(`<p>${apaHtml(text)}</p>`, apaPlain(text));
    report(ok);
    if (ok) trackCopy(toolId, "apa");
  };
  return (
    <section className="rounded-lg border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-2">{labels.apaHeading}</h3>
        <CopyButton state={state} labels={labels} idleLabel={labels.copy} onClick={copy} />
      </div>
      <p className="px-4 py-3.5 font-serif text-[1.075rem] leading-relaxed text-ink">
        <ApaRender text={text} />
      </p>
    </section>
  );
}

export interface TableRow {
  cells: ReactNode[];
  /** Marks the row the reader should report (e.g. Welch when variances differ). */
  highlight?: boolean;
  /** Draws a hairline above the row. */
  rule?: boolean;
}

/**
 * A results table in APA layout: number, italic title, horizontal rules and
 * a note. "Copy table" pastes it into Word with the same rules.
 */
export function ResultTable({
  number,
  title,
  head,
  groupHead,
  rows,
  note,
  labels,
  toolId,
}: {
  number: number;
  title: string;
  head: ReactNode[];
  /** Optional spanning header above `head`, e.g. Levene over F and p. */
  groupHead?: { label: ReactNode; span: number }[];
  rows: TableRow[];
  note?: string;
  labels: KitLabels;
  toolId: string;
}) {
  const tableRef = useRef<HTMLTableElement>(null);
  const [state, report] = useCopyState();
  const heading = `${labels.table} ${number}`;
  const copy = async () => {
    if (!tableRef.current) return;
    const { html, text } = tableClipboard(tableRef.current, { number: heading, title, note, noteLabel: labels.note });
    const ok = await copyRich(html, text);
    report(ok);
    if (ok) trackCopy(toolId, "table");
  };

  return (
    <div className="max-w-[52rem]">
      <div className="mb-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{heading}</p>
          <p className="font-serif text-[1.05rem] italic text-ink">{title}</p>
        </div>
        <CopyButton state={state} labels={labels} idleLabel={labels.copyTable} onClick={copy} />
      </div>
      <div className="overflow-x-auto">
        <table ref={tableRef} className="apa-table">
          <caption className="sr-only">{`${heading}. ${title}`}</caption>
          <thead>
            {groupHead ? (
              <tr>
                {groupHead.map((g, i) => (
                  <th
                    key={i}
                    scope="colgroup"
                    colSpan={g.span}
                    className={g.label ? "!border-b !border-line !text-center" : "!border-b-0"}
                  >
                    {g.label}
                  </th>
                ))}
              </tr>
            ) : null}
            <tr>
              {head.map((cell, i) => (
                <th key={i} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr
                key={r}
                className={`${row.rule ? "rule-above " : ""}${row.highlight ? "bg-cobalt-wash" : ""}`}
              >
                {row.cells.map((cell, c) =>
                  c === 0 ? (
                    <th key={c} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={c}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note ? (
        <p className="mt-2 max-w-3xl text-sm text-ink-2">
          <i>{labels.note}</i> {note}
        </p>
      ) : null}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error"; children: ReactNode }) {
  const styles = {
    info: "border-line bg-surface text-ink-2",
    warn: "border-l-4 border-mark bg-surface text-ink",
    error: "border-l-4 border-danger bg-surface text-ink",
  }[tone];
  return (
    <div className={`flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm ${styles}`} role={tone === "error" ? "alert" : undefined}>
      <Icon name={tone === "info" ? "info" : "warning"} size={18} className="mt-px shrink-0" />
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  );
}

/** A short heading inside the results. */
export function ResultHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-[1.3rem]">{children}</h3>;
}

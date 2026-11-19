"use client";

import { useMemo, type ClipboardEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { fmtInt } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { parseNumber } from "@/lib/parse";
import type { KitLabels } from "./labels";

// An editable frequency table (rows × columns) for chi-square, kappa and
// McNemar. Cells hold the typed text; an empty cell counts as zero.

export interface GridState {
  rows: string[];
  cols: string[];
  cells: string[][];
}

export function makeGrid(rows: string[], cols: string[], cells?: (number | string)[][]): GridState {
  return {
    rows,
    cols,
    cells: rows.map((_, i) => cols.map((_, j) => (cells?.[i]?.[j] !== undefined ? String(cells[i][j]) : ""))),
  };
}

export interface GridCounts {
  /** Null while any cell is unreadable or negative. */
  table: number[][] | null;
  invalidCells: number;
  nonInteger: boolean;
  rowTotals: number[];
  colTotals: number[];
  total: number;
  /** True when no cell has been filled in. */
  empty: boolean;
}

export function useGridCounts(state: GridState): GridCounts {
  return useMemo(() => {
    let invalidCells = 0;
    let nonInteger = false;
    let empty = true;
    const table: number[][] = [];
    for (const row of state.cells) {
      const values: number[] = [];
      for (const text of row) {
        if (text.trim() === "") {
          values.push(0);
          continue;
        }
        empty = false;
        const v = parseNumber(text);
        if (!Number.isFinite(v) || v < 0) {
          invalidCells += 1;
          values.push(NaN);
          continue;
        }
        if (!Number.isInteger(v)) nonInteger = true;
        values.push(v);
      }
      table.push(values);
    }
    const rowTotals = table.map((row) => row.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0));
    const colTotals = state.cols.map((_, j) => table.reduce((a, row) => a + (Number.isFinite(row[j]) ? row[j] : 0), 0));
    return {
      table: invalidCells > 0 ? null : table,
      invalidCells,
      nonInteger,
      rowTotals,
      colTotals,
      total: rowTotals.reduce((a, b) => a + b, 0),
      empty,
    };
  }, [state]);
}

/** Reads a block copied from a spreadsheet: optional header row and label column. */
function parsePasted(text: string): { rows: string[] | null; cols: string[] | null; cells: string[][] } | null {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) return null;
  const delimiter = lines.some((l) => l.includes("\t")) ? /\t/ : lines.some((l) => l.includes(";")) ? /;/ : /\s+/;
  const matrix = lines.map((l) => l.trim().split(delimiter).map((c) => c.trim()));
  const isNum = (c: string) => c === "" || Number.isFinite(parseNumber(c));
  // A header row has text beyond its first cell ("", "Yes", "No" or "A", "B").
  const header = matrix.length > 1 && matrix[0].slice(1).some((c) => !isNum(c));
  const body = header ? matrix.slice(1) : matrix;
  const labelColumn = body.some((r) => !isNum(r[0] ?? ""));
  const width = Math.max(...body.map((r) => r.length - (labelColumn ? 1 : 0)), 1);
  const cols = header ? matrix[0].slice(labelColumn ? 1 : 0, (labelColumn ? 1 : 0) + width) : null;
  return {
    rows: labelColumn ? body.map((r) => r[0]) : null,
    cols: cols && cols.length === width ? cols : null,
    cells: body.map((r) => {
      const values = r.slice(labelColumn ? 1 : 0);
      return Array.from({ length: width }, (_, j) => values[j] ?? "");
    }),
  };
}

export function CountGrid({
  state,
  onChange,
  counts,
  labels,
  locale,
  square = false,
  resizable = true,
  rowTitle,
  colTitle,
  max = 10,
}: {
  state: GridState;
  onChange: (state: GridState) => void;
  counts: GridCounts;
  labels: KitLabels;
  locale: Locale;
  /** Rows and columns share one set of categories (agreement tables). */
  square?: boolean;
  resizable?: boolean;
  rowTitle?: string;
  colTitle?: string;
  max?: number;
}) {
  const nRows = state.rows.length;
  const nCols = state.cols.length;

  const setCell = (i: number, j: number, value: string) =>
    onChange({ ...state, cells: state.cells.map((row, r) => (r === i ? row.map((c, k) => (k === j ? value : c)) : row)) });

  const setRowLabel = (i: number, value: string) => {
    const rows = state.rows.map((r, k) => (k === i ? value : r));
    onChange(square ? { ...state, rows, cols: rows } : { ...state, rows });
  };
  const setColLabel = (j: number, value: string) => {
    const cols = state.cols.map((c, k) => (k === j ? value : c));
    onChange(square ? { ...state, rows: cols, cols } : { ...state, cols });
  };

  const resize = (rows: number, cols: number) => {
    const nextRows = Array.from({ length: rows }, (_, i) => state.rows[i] ?? `${labels.rows} ${i + 1}`);
    const nextCols = square
      ? nextRows
      : Array.from({ length: cols }, (_, j) => state.cols[j] ?? `${labels.columns} ${j + 1}`);
    onChange({
      rows: nextRows,
      cols: nextCols,
      cells: nextRows.map((_, i) => nextCols.map((_, j) => state.cells[i]?.[j] ?? "")),
    });
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!/[\t\n]/.test(text.trim())) return;
    const parsed = parsePasted(text);
    if (!parsed) return;
    e.preventDefault();
    let cells = parsed.cells.slice(0, max).map((r) => r.slice(0, max));
    let rows = parsed.rows?.slice(0, max) ?? cells.map((_, i) => state.rows[i] ?? `${labels.rows} ${i + 1}`);
    let cols = parsed.cols?.slice(0, max) ?? cells[0].map((_, j) => state.cols[j] ?? `${labels.columns} ${j + 1}`);
    if (square) {
      const k = Math.min(cells.length, cells[0]?.length ?? 0);
      cells = cells.slice(0, k).map((r) => r.slice(0, k));
      rows = (parsed.rows ?? parsed.cols ?? rows).slice(0, k);
      cols = rows;
    }
    if (!resizable) {
      cells = state.rows.map((_, i) => state.cols.map((_, j) => cells[i]?.[j] ?? ""));
      rows = state.rows;
      cols = state.cols;
    }
    onChange({ rows, cols, cells });
  };

  const labelInput =
    "w-full min-w-[5.5rem] rounded border border-transparent bg-transparent px-1.5 py-1 text-sm font-medium hover:border-line focus-visible:border-cobalt";

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th scope="col" className="px-1.5 py-1 text-left text-xs font-normal text-ink-3">
                {rowTitle && colTitle ? `${rowTitle} \\ ${colTitle}` : null}
              </th>
              {state.cols.map((col, j) => (
                <th key={j} scope="col">
                  <input
                    type="text"
                    value={col}
                    onChange={(e) => setColLabel(j, e.target.value)}
                    aria-label={`${colTitle ?? labels.columns} ${j + 1}`}
                    className={labelInput}
                    readOnly={!resizable && !square}
                  />
                </th>
              ))}
              <th scope="col" className="px-2 text-right font-medium text-ink-3">
                {labels.total}
              </th>
            </tr>
          </thead>
          <tbody>
            {state.rows.map((row, i) => (
              <tr key={i}>
                <th scope="row">
                  <input
                    type="text"
                    value={row}
                    onChange={(e) => setRowLabel(i, e.target.value)}
                    aria-label={`${rowTitle ?? labels.rows} ${i + 1}`}
                    className={labelInput}
                    readOnly={!resizable && !square}
                  />
                </th>
                {state.cols.map((col, j) => {
                  const text = state.cells[i]?.[j] ?? "";
                  const v = text.trim() === "" ? 0 : parseNumber(text);
                  const bad = !Number.isFinite(v) || v < 0;
                  return (
                    <td key={j}>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={text}
                        placeholder="0"
                        onChange={(e) => setCell(i, j, e.target.value)}
                        onPaste={onPaste}
                        aria-label={`${row} × ${col}`}
                        aria-invalid={bad || undefined}
                        className={`control w-full min-w-[5rem] text-right tabular-nums${square && i === j ? " bg-cobalt-wash" : ""}`}
                      />
                    </td>
                  );
                })}
                <td className="px-2 text-right tabular-nums text-ink-2">{fmtInt(counts.rowTotals[i] ?? 0, locale)}</td>
              </tr>
            ))}
            <tr>
              <th scope="row" className="px-1.5 text-left font-medium text-ink-3">
                {labels.total}
              </th>
              {state.cols.map((_, j) => (
                <td key={j} className="px-2 text-right tabular-nums text-ink-2">
                  {fmtInt(counts.colTotals[j] ?? 0, locale)}
                </td>
              ))}
              <td className="px-2 text-right font-medium tabular-nums">{fmtInt(counts.total, locale)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {resizable ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => resize(nRows + 1, nCols + (square ? 1 : 0))} disabled={nRows >= max}>
            <Icon name="plus" size={16} />
            {square ? labels.addCategory : labels.addRow}
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => resize(nRows - 1, nCols - (square ? 1 : 0))} disabled={nRows <= 2}>
            <Icon name="minus" size={16} />
            {square ? labels.removeCategory : labels.removeRow}
          </button>
          {!square ? (
            <>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => resize(nRows, nCols + 1)} disabled={nCols >= max}>
                <Icon name="plus" size={16} />
                {labels.addColumn}
              </button>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => resize(nRows, nCols - 1)} disabled={nCols <= 2}>
                <Icon name="minus" size={16} />
                {labels.removeColumn}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
      <p className="field-hint">{labels.gridHint}</p>
    </div>
  );
}

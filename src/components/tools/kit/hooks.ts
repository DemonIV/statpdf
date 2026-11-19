"use client";

import { useDeferredValue, useEffect, useMemo } from "react";
import { trackToolComplete } from "@/lib/analytics";
import { parseNumber, parseNumbers, parseTable, type ParsedNumbers, type ParsedTable } from "@/lib/parse";

/** Numbers in a pasted list; parsing waits for typing to settle. */
export function useNumbers(text: string): ParsedNumbers {
  const deferred = useDeferredValue(text);
  return useMemo(() => parseNumbers(deferred), [deferred]);
}

export function useTable(text: string, listwise: boolean): ParsedTable {
  const deferred = useDeferredValue(text);
  return useMemo(() => parseTable(deferred, { listwise }), [deferred, listwise]);
}

/** One number typed into a field; NaN while empty or unreadable. */
export function useNumber(text: string): number {
  return useMemo(() => parseNumber(text), [text]);
}

/**
 * Reports a finished calculation to analytics once the inputs have settled.
 * `signature` identifies the inputs of a valid result (null when there is
 * none), so the same result is not counted twice.
 */
export function useTrackResult(toolId: string, signature: string | null): void {
  useEffect(() => {
    if (!signature) return;
    const timer = window.setTimeout(() => trackToolComplete(toolId, "stats"), 1500);
    return () => window.clearTimeout(timer);
  }, [toolId, signature]);
}

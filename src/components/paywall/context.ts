"use client";

import { createContext, useContext, useLayoutEffect } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Visit } from "@/lib/paywall/policy";

// The paywall's view of one tool visit, provided by GateProvider in the app
// build only. Without a provider (the website) every hook here is a no-op, so
// shared tool code can call them unconditionally. This module stays free of
// StoreKit and Capacitor imports for that reason.

export interface GateActions {
  /** The tool's current result signature (see useTrackResult). */
  report(signature: string | null): void;
  /** The sample data button was pressed. */
  example(): void;
  /** The user typed into an input or cleared the tool. */
  edit(): void;
  /** Spends the free use on this visit; later calls do nothing. */
  claim(): void;
}

export interface GateState {
  toolId: string;
  locale: Locale;
  visit: Visit;
}

// Two contexts: the actions never change, so tools that only report do not
// re-render when the visit does.
export const GateActionsContext = createContext<GateActions | null>(null);
export const GateStateContext = createContext<GateState | null>(null);

export const useGateActions = (): GateActions | null => useContext(GateActionsContext);
export const useGateState = (): GateState | null => useContext(GateStateContext);

/**
 * Tells the gate which result the tool is showing. Runs as a layout effect,
 * so a result that must be locked is replaced before the browser paints it.
 */
export function useGateSignal(signature: string | null): void {
  const report = useContext(GateActionsContext)?.report;
  useLayoutEffect(() => {
    report?.(signature);
  }, [report, signature]);
}

/** True for edits that bring the user's own data: typing or pasting, not choosing an option. */
export function isDataEdit(target: EventTarget): boolean {
  if (typeof HTMLTextAreaElement !== "undefined" && target instanceof HTMLTextAreaElement) return true;
  if (typeof HTMLInputElement !== "undefined" && target instanceof HTMLInputElement) {
    return !["radio", "checkbox", "button", "submit", "reset", "range", "color"].includes(target.type);
  }
  return false;
}

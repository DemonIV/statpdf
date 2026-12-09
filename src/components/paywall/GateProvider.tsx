"use client";

import { useMemo, useReducer, useRef, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { claimFreeUse } from "@/lib/paywall/entitlement";
import { newVisit, visitReducer } from "@/lib/paywall/policy";
import { GateActionsContext, GateStateContext, type GateActions } from "./context";

/**
 * One visit to one tool. ToolRenderer mounts it with the tool id as key, so
 * leaving the page (or opening another tool) ends the visit, and with it the
 * free use it may have spent.
 */
export function GateProvider({ toolId, locale, children }: { toolId: string; locale: Locale; children: ReactNode }) {
  const [visit, dispatch] = useReducer(visitReducer, undefined, newVisit);
  const claimed = useRef(false);

  const actions = useMemo<GateActions>(
    () => ({
      report: (signature) => dispatch({ type: "result", signature }),
      example: () => dispatch({ type: "example" }),
      edit: () => dispatch({ type: "edit" }),
      claim: () => {
        // Several gates on one page (a file panel and its text) share one use.
        if (claimed.current) return;
        claimed.current = true;
        dispatch({ type: "granted" });
        void claimFreeUse();
      },
    }),
    [],
  );
  const state = useMemo(() => ({ toolId, locale, visit }), [toolId, locale, visit]);

  return (
    <GateActionsContext.Provider value={actions}>
      <GateStateContext.Provider value={state}>{children}</GateStateContext.Provider>
    </GateActionsContext.Provider>
  );
}

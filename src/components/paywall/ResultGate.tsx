"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { useEntitlement } from "@/lib/paywall/entitlement";
import { verdict } from "@/lib/paywall/policy";
import { useGateActions, useGateState } from "./context";
import { paywallLabels } from "./labels";
import { NoticeLine, Paywall } from "./Paywall";

/**
 * Shows a tool's result, or the paywall in its place.
 *
 * - `kind="stats"`: the result of a statistics tool. Whether it is the
 *   user's own comes from the signature the tool reports (useTrackResult);
 *   defaults and sample data are always shown.
 * - `kind="file"`: a finished file of a PDF tool, always the user's own.
 *
 * `quiet` gates a second view of the same result (the text next to an OCR
 * file panel) without showing a second paywall. Without a GateProvider (the
 * website) the result is shown as it is.
 */
export function ResultGate({
  kind,
  quiet = false,
  onBack,
  backLabel,
  children,
}: {
  kind: "stats" | "file";
  quiet?: boolean;
  /** A way out of a locked file result, such as "start over". */
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
}) {
  const gate = useGateState();
  const actions = useGateActions();
  const access = useEntitlement();

  const visit = gate && kind === "file" ? { ...gate.visit, signature: "file", demo: null } : gate?.visit;
  const v = gate && visit ? verdict(access, visit, gate.toolId) : "open";

  useEffect(() => {
    if (v === "claim") actions?.claim();
  }, [v, actions]);

  if (!gate) return <>{children}</>;
  const labels = paywallLabels(gate.locale);

  switch (v) {
    case "open":
      return <>{children}</>;
    case "owned":
      return (
        <>
          {!quiet && (access.notice === "purchased" || access.notice === "restored") ? (
            <div className="mb-6">
              <NoticeLine notice={access.notice} labels={labels} />
            </div>
          ) : null}
          {children}
        </>
      );
    case "claim":
    case "trial":
      return (
        <>
          {quiet ? null : (
            <p className="mb-6 flex items-start gap-2 rounded-md border border-line bg-cobalt-wash px-3.5 py-2.5 text-sm text-ink" data-paywall="trial">
              <Icon name="info" size={16} className="mt-0.5 shrink-0 text-cobalt" />
              {labels.trialNote}
            </p>
          )}
          {children}
        </>
      );
    case "pending":
      return quiet ? null : (
        <p role="status" className="flex items-center gap-2 text-sm text-ink-2">
          <span className="size-3 animate-spin rounded-full border-2 border-cobalt border-t-transparent" aria-hidden="true" />
          {labels.pending}
        </p>
      );
    case "locked":
      return quiet ? null : <Paywall locale={gate.locale} onBack={onBack} backLabel={backLabel} />;
  }
}

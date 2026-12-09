// The rules of the app's paywall, free of React and of any platform API so
// they can be tested on their own.
//
// The app is free to download. Every user gets one free use; after that a
// result is shown only with the full version, a one-time in-app purchase
// (non-consumable, no subscription).
//
// A "use" is one visit to a tool: the visit that produces the first result
// from the user's own data spends the free use, and everything else done on
// that page until the user leaves it stays open (changing the data, trying
// options, processing another file). Results that cost nothing are never
// gated: empty or default inputs, the tool's sample data, and the tools in
// FREE_TOOLS.

/** Free uses per device (kept in the Keychain, so reinstalling does not reset it). */
export const FREE_USES = 1;

/**
 * App Store product identifier of the full version. It must match the
 * non-consumable in-app purchase created in App Store Connect.
 */
export const PRODUCT_ID = "statpdf.full";

/** Tools that never ask for the full version: guidance, not results. */
export const FREE_TOOLS: ReadonlySet<string> = new Set(["test-selector"]);

/** What one tool visit knows about the result it is showing. */
export interface Visit {
  /** The free use was spent on this visit; the rest of the visit is open. */
  granted: boolean;
  /**
   * Sample data was loaded and the user has not touched the inputs since:
   * every result reported meanwhile is the sample's.
   */
  armed: boolean;
  /** Signature of the sample data's result. A result with it is a demo. */
  demo: string | null;
  /**
   * Identifies the inputs of the result on screen; null while there is no
   * result from the user's own inputs (empty, invalid or default inputs).
   */
  signature: string | null;
}

export const newVisit = (): Visit => ({ granted: false, armed: false, demo: null, signature: null });

export type VisitEvent =
  /** The sample data button was pressed. */
  | { type: "example" }
  /** The user changed an input by hand. */
  | { type: "edit" }
  /** The tool reported the signature of its current result. */
  | { type: "result"; signature: string | null }
  /** The free use was spent on this visit. */
  | { type: "granted" };

export function visitReducer(visit: Visit, event: VisitEvent): Visit {
  switch (event.type) {
    case "example":
      return visit.armed ? visit : { ...visit, armed: true };
    case "edit":
      return visit.armed ? { ...visit, armed: false } : visit;
    case "result": {
      // While armed, the result being reported is the sample's.
      const demo = visit.armed && event.signature !== null ? event.signature : visit.demo;
      if (event.signature === visit.signature && demo === visit.demo) return visit;
      return { ...visit, signature: event.signature, demo };
    }
    case "granted":
      return visit.granted ? visit : { ...visit, granted: true };
  }
}

/** The device's purchase state, as far as the app knows it. */
export interface Access {
  /** The Keychain has been read; until then nothing can be decided. */
  ready: boolean;
  owned: boolean;
  /** Free uses spent on this device. */
  used: number;
}

export type Verdict =
  /** Nothing to gate: no result of the user's own, sample data, or a free tool. */
  | "open"
  /** The full version is owned. */
  | "owned"
  /** This visit already spent the free use. */
  | "trial"
  /** Show the result and spend the free use on this visit. */
  | "claim"
  /** The Keychain is still being read. */
  | "pending"
  /** Show the paywall instead of the result. */
  | "locked";

export function verdict(access: Access, visit: Visit, toolId: string): Verdict {
  if (FREE_TOOLS.has(toolId)) return "open";
  if (visit.signature === null) return "open";
  // Only the sample's own signature is free: being armed alone is not, so a
  // result of the user's data never shows while the sample is loading.
  if (visit.signature === visit.demo) return "open";
  if (!access.ready) return "pending";
  if (access.owned) return "owned";
  if (visit.granted) return "trial";
  if (access.used < FREE_USES) return "claim";
  return "locked";
}

/** True when the verdict lets the result itself be shown. */
export const shows = (v: Verdict): boolean => v !== "pending" && v !== "locked";

/** Free uses left on this device. */
export const freeUsesLeft = (access: Pick<Access, "used">): number => Math.max(0, FREE_USES - access.used);

/** Parses a stored use count; anything unreadable counts as nothing used. */
export function parseUsed(raw: string | null | undefined): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1_000_000) : 0;
}

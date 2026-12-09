import { describe, expect, it } from "vitest";
import { FREE_USES, freeUsesLeft, newVisit, parseUsed, shows, verdict, visitReducer, type Access, type Visit, type VisitEvent } from "./policy";

const TOOL = "independent-t-test";
const ready = (used: number, owned = false): Access => ({ ready: true, owned, used });
const run = (...events: VisitEvent[]): Visit => events.reduce(visitReducer, newVisit());
const result = (signature: string | null): VisitEvent => ({ type: "result", signature });

describe("verdict", () => {
  it("leaves the page open while there is no result of the user's own", () => {
    expect(verdict(ready(FREE_USES), run(), TOOL)).toBe("open");
    expect(verdict(ready(FREE_USES), run(result("a"), result(null)), TOOL)).toBe("open");
  });

  it("spends the free use on the first own result, then keeps the visit open", () => {
    const visit = run(result("a"));
    expect(verdict(ready(0), visit, TOOL)).toBe("claim");
    const granted = visitReducer(visit, { type: "granted" });
    // The use is now spent on the device, but this visit stays open.
    expect(verdict(ready(1), granted, TOOL)).toBe("trial");
    expect(verdict(ready(1), visitReducer(granted, result("b")), TOOL)).toBe("trial");
  });

  it("locks a new visit once the free use is spent", () => {
    expect(verdict(ready(FREE_USES), run(result("a")), TOOL)).toBe("locked");
    expect(shows("locked")).toBe(false);
  });

  it("opens everything for the full version", () => {
    expect(verdict(ready(5, true), run(result("a")), TOOL)).toBe("owned");
  });

  it("waits for the Keychain before deciding", () => {
    const visit = run(result("a"));
    expect(verdict({ ready: false, owned: false, used: 0 }, visit, TOOL)).toBe("pending");
    expect(shows("pending")).toBe(false);
  });

  it("never gates the free tools", () => {
    expect(verdict(ready(FREE_USES), run(result("a")), "test-selector")).toBe("open");
  });
});

describe("sample data", () => {
  it("shows the sample's result without spending the free use", () => {
    const visit = run({ type: "example" }, result(null), result("sample"));
    expect(verdict(ready(FREE_USES), visit, TOOL)).toBe("open");
    expect(verdict(ready(0), visit, TOOL)).toBe("open");
  });

  it("gates the result once the user edits the sample", () => {
    const visit = run({ type: "example" }, result("sample"), { type: "edit" }, result("edited"));
    expect(verdict(ready(FREE_USES), visit, TOOL)).toBe("locked");
    expect(verdict(ready(0), visit, TOOL)).toBe("claim");
  });

  it("does not open the user's own result while the sample is loading", () => {
    // The user's data is on screen and locked; the sample button is pressed,
    // but the tool has not reported the sample's result yet.
    const visit = run(result("own"), { type: "example" });
    expect(verdict(ready(FREE_USES), visit, TOOL)).toBe("locked");
    expect(verdict(ready(FREE_USES), visitReducer(visit, result("sample")), TOOL)).toBe("open");
  });

  it("opens the sample again after it is reloaded", () => {
    const visit = run({ type: "example" }, result("sample"), { type: "edit" }, result("own"), { type: "example" }, result("sample"));
    expect(verdict(ready(FREE_USES), visit, TOOL)).toBe("open");
  });

  it("keeps the same visit object when nothing changes", () => {
    const visit = run(result("a"));
    expect(visitReducer(visit, result("a"))).toBe(visit);
    expect(visitReducer(visit, { type: "edit" })).toBe(visit);
  });
});

describe("stored counts", () => {
  it("reads what the Keychain holds", () => {
    expect(parseUsed("1")).toBe(1);
    expect(parseUsed(null)).toBe(0);
    expect(parseUsed("garbage")).toBe(0);
    expect(parseUsed("-3")).toBe(0);
  });

  it("counts the free uses left", () => {
    expect(freeUsesLeft({ used: 0 })).toBe(FREE_USES);
    expect(freeUsesLeft({ used: 7 })).toBe(0);
  });
});

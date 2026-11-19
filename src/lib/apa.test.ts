import { describe, expect, it as test } from "vitest";
import { apa, apaCi, apaHtml, apaP, apaPlain, it, joinApa } from "./apa";
import { fmtP, fmtUnit } from "./format";

describe("APA number style", () => {
  test("drops the leading zero of p and bounded statistics in both languages", () => {
    expect(fmtP(0.0213, "en")).toBe(".021");
    expect(fmtP(0.0213, "tr")).toBe(",021");
    expect(fmtP(0.0004, "tr")).toBe("< ,001");
    expect(fmtP(1, "en")).toBe("1.000");
    expect(fmtUnit(-0.4234, "tr", 2)).toBe("−,42");
    expect(fmtUnit(0.31, "en", 2)).toBe(".31");
    expect(fmtUnit(1.5, "en", 2)).toBe("1.50");
  });
});

describe("ApaText", () => {
  test("italicizes symbols and merges plain runs", () => {
    const text = apa`${it("t")}(58) = 2.82, ${apaP(0.007, "en")}.`;
    expect(apaPlain(text)).toBe("t(58) = 2.82, p = .007.");
    expect(apaHtml(text)).toBe("<i>t</i>(58) = 2.82, <i>p</i> = .007.");
    expect(text.filter((p) => typeof p !== "string")).toHaveLength(2);
  });

  test("writes p below .001 without an equals sign", () => {
    expect(apaPlain(apaP(0.00001, "tr"))).toBe("p < ,001");
  });

  test("uses a semicolon inside Turkish intervals", () => {
    expect(apaPlain(apaCi(1.234, 4.5, 0.95, "tr"))).toBe("%95 GA [1,23; 4,50]");
    expect(apaPlain(apaCi(-1.234, 4.5, 0.9, "en"))).toBe("90% CI [−1.23, 4.50]");
  });

  test("escapes HTML and joins sentences", () => {
    const text = joinApa([apa`a < b`, apa`${it("F")} & co`]);
    expect(apaHtml(text)).toBe("a &lt; b <i>F</i> &amp; co");
  });
});

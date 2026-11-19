import { describe, expect, it } from "vitest";
import { formatPageRanges, parsePageGroups, parsePageRanges } from "./parse";

describe("page selections", () => {
  it("keeps each comma-separated part as its own group", () => {
    expect(parsePageGroups("1-3, 6-7", 10)).toEqual([[0, 1, 2], [5, 6]]);
    expect(parsePageGroups("4", 10)).toEqual([[3]]);
  });

  it("accepts spaces around the dash and open ranges", () => {
    expect(parsePageGroups("1 - 3", 10)).toEqual([[0, 1, 2]]);
    expect(parsePageGroups("8-", 10)).toEqual([[7, 8, 9]]);
    expect(parsePageGroups("-2", 10)).toEqual([[0, 1]]);
    expect(parsePageGroups("2 – 3; 5", 10)).toEqual([[1, 2], [4]]);
  });

  it("rejects pages out of range, reversed ranges and junk", () => {
    expect(parsePageGroups("", 10)).toBeNull();
    expect(parsePageGroups("0", 10)).toBeNull();
    expect(parsePageGroups("11", 10)).toBeNull();
    expect(parsePageGroups("5-2", 10)).toBeNull();
    expect(parsePageGroups("-", 10)).toBeNull();
    expect(parsePageGroups("1 3", 10)).toBeNull();
    expect(parsePageGroups("a-b", 10)).toBeNull();
  });

  it("flattens in the order written, keeping duplicates", () => {
    expect(parsePageRanges("10, 1-3", 10)).toEqual([9, 0, 1, 2]);
    expect(parsePageRanges("3, 1, 1", 10)).toEqual([2, 0, 0]);
  });

  it("writes indexes back compactly", () => {
    expect(formatPageRanges([0, 1, 2, 4, 6, 7])).toBe("1-3, 5, 7-8");
    expect(formatPageRanges([4, 0, 0])).toBe("1, 5");
    expect(formatPageRanges([])).toBe("");
  });
});

import { describe, expect, it } from "vitest";
import { histogramBins } from "./bins";
import { niceDomain, niceStep, niceTicks, tickDigits } from "./scale";

describe("nice ticks", () => {
  it("uses 1, 2, 2.5 or 5 times a power of ten", () => {
    expect(niceStep(100, 5)).toBe(20);
    expect(niceStep(1, 5)).toBe(0.2);
    expect(niceStep(7.3, 6)).toBe(2);
  });
  it("covers the data with whole steps", () => {
    expect(niceDomain(3.2, 97.5, 5)).toEqual([0, 100]);
    expect(niceTicks(0, 1, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(tickDigits([0, 0.25, 0.5])).toBe(2);
    expect(tickDigits([0, 50, 100])).toBe(0);
  });
});

describe("histogram bins", () => {
  it("counts every value once, with the maximum in the last bin", () => {
    const values = Array.from({ length: 200 }, (_, i) => Math.sin(i) * 10 + i / 10);
    const bins = histogramBins(values);
    expect(bins.counts.reduce((a, b) => a + b, 0)).toBe(200);
    expect(bins.edges[0]).toBeLessThanOrEqual(Math.min(...values));
    expect(bins.edges[bins.edges.length - 1]).toBeGreaterThanOrEqual(Math.max(...values));
    expect(bins.counts.length).toBeGreaterThanOrEqual(5);
  });
  it("handles a constant sample", () => {
    expect(histogramBins([4, 4, 4]).counts).toEqual([3]);
  });
});

describe("tick digits", () => {
  it("shows every significant decimal of the step", () => {
    expect(tickDigits([0, 0.025])).toBe(3);
    expect(tickDigits([0, 2.5])).toBe(1);
    expect(tickDigits([0, 2e-7])).toBe(6);
    expect(tickDigits([0, 1000])).toBe(0);
  });
});

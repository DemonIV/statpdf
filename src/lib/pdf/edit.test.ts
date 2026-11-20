import { rgb } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { applyEdits, LINE_HEIGHT, type EditItem } from "./edit";
import { CSS_FONT_METRICS } from "./edit-style";
import { baselineOffset, verticalMetrics } from "./fonts";
import { colourName, fixture, fontBytes, makePdf, pageTexts, renderPage, textOnScreen } from "./test-utils";

const black = (rotate?: number) =>
  makePdf([{ text: " ", rotate }], (doc) => {
    // A black band across the top half of what the user sees.
    const page = doc.getPage(0);
    page.drawRectangle({ x: 0, y: 0, width: page.getWidth(), height: page.getHeight(), color: rgb(1, 1, 1) });
    if (rotate === 90) page.drawRectangle({ x: 0, y: 0, width: page.getWidth() / 2, height: page.getHeight(), color: rgb(0, 0, 0) });
    else page.drawRectangle({ x: 0, y: page.getHeight() / 2, width: page.getWidth(), height: page.getHeight() / 2, color: rgb(0, 0, 0) });
  });

describe("text", () => {
  it("lays lines out like the editor's CSS, upright on turned pages", async () => {
    const metrics = verticalMetrics(await fontBytes("Arimo-Regular"));
    for (const rotate of [0, 90, 270]) {
      const src = await makePdf([{ text: " ", rotate }]);
      const item: EditItem = { kind: "text", page: 0, x: 60, y: 100, text: "Şişli'de ığdır\nİkinci satır", family: "sans", bold: false, size: 20, color: "#123456" };
      const out = await applyEdits({ bytes: src }, [item], fontBytes);
      const { items } = await textOnScreen(out, 1);
      const [first, second] = ["Şişli'de ığdır", "İkinci satır"].map((s) => items.find((i) => i.str === s)!);
      expect(first.x).toBeCloseTo(60, 2);
      expect(first.y).toBeCloseTo(100 + baselineOffset(metrics, 20, LINE_HEIGHT), 2);
      expect(second.y - first.y).toBeCloseTo(LINE_HEIGHT * 20, 2);
      expect(first.angle).toBeCloseTo(0, 6);
    }
  });

  it("knows the vertical metrics the editor's fonts have in browsers", async () => {
    for (const [family, files] of [["sans", ["Arimo-Regular", "Arimo-Bold"]], ["serif", ["Tinos-Regular", "Tinos-Bold"]]] as const) {
      for (const file of files) {
        const metrics = verticalMetrics(await fontBytes(file));
        expect(metrics.ascent).toBeCloseTo(CSS_FONT_METRICS[family].ascent, 6);
        expect(metrics.descent).toBeCloseTo(CSS_FONT_METRICS[family].descent, 6);
      }
    }
  });

  it("embeds bold and serif faces", async () => {
    const out = await applyEdits(
      { bytes: await makePdf([{ text: " " }]) },
      [
        { kind: "text", page: 0, x: 50, y: 50, text: "Kalın", family: "sans", bold: true, size: 14, color: "#000000" },
        { kind: "text", page: 0, x: 50, y: 90, text: "Tırnaklı", family: "serif", bold: false, size: 14, color: "#000000" },
      ],
      fontBytes,
    );
    expect((await pageTexts(out))[0]).toContain("Kalın");
    expect((await pageTexts(out))[0]).toContain("Tırnaklı");
  });
});

describe("shapes", () => {
  it("covers content with a white box and multiplies a highlight", async () => {
    for (const rotate of [0, 90]) {
      const src = await black(rotate);
      const out = await applyEdits(
        { bytes: src },
        [
          // View coordinates: the black band is the top half as seen.
          { kind: "whiteout", page: 0, x: 100, y: 100, width: 100, height: 60, color: "#ffffff" },
          { kind: "highlight", page: 0, x: 300, y: 50, width: 100, height: 600, color: "#ffd400" },
        ],
        fontBytes,
      );
      const { pixel } = await renderPage(out, 1);
      expect(colourName(pixel(150, 130))).toBe("white");
      expect(colourName(pixel(90, 130))).toBe("black");
      // Highlighter over black stays black; over white it turns yellow.
      expect(colourName(pixel(350, 100))).toBe("black");
      const lower = rotate === 90 ? 560 : 640;
      expect(colourName(pixel(350, lower))).toBe("yellow");
    }
  });

  it("draws a framed rectangle and freehand ink", async () => {
    const out = await applyEdits(
      { bytes: await makePdf([{ text: " " }]) },
      [
        { kind: "rect", page: 0, x: 100, y: 100, width: 200, height: 100, stroke: "#d01010", strokeWidth: 4, fill: null },
        { kind: "ink", page: 0, strokes: [[[100, 400], [300, 400]], [[350, 500]]], color: "#1010d0", width: 6 },
      ],
      fontBytes,
    );
    const { pixel } = await renderPage(out, 1);
    expect(colourName(pixel(200, 100))).toBe("red");
    expect(colourName(pixel(200, 150))).toBe("white");
    expect(colourName(pixel(200, 400))).toBe("blue");
    expect(colourName(pixel(350, 500))).toBe("blue");
  });
});

describe("images", () => {
  it("places an image upright in its box, on a turned page too", async () => {
    for (const rotate of [0, 90, 180]) {
      const out = await applyEdits(
        { bytes: await makePdf([{ text: " ", rotate }]) },
        [{ kind: "image", page: 0, x: 100, y: 200, width: 240, height: 160, bytes: fixture("dpi-300.jpg") }],
        fontBytes,
      );
      const { pixel } = await renderPage(out, 1);
      expect([pixel(160, 240), pixel(280, 240), pixel(160, 320), pixel(280, 320)].map(colourName)).toEqual(["red", "green", "blue", "yellow"]);
      expect(colourName(pixel(90, 240))).toBe("white");
    }
  });

  it("rejects items on pages that do not exist", async () => {
    await expect(applyEdits({ bytes: await makePdf(1) }, [{ kind: "whiteout", page: 3, x: 0, y: 0, width: 1, height: 1, color: "#fff" }], fontBytes)).rejects.toThrow(RangeError);
  });
});

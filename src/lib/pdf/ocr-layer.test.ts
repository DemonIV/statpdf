import { describe, expect, it } from "vitest";
import { imagesToPdf } from "./images";
import { addTextLayer, type OcrWord } from "./ocr-layer";
import { colourName, fixture, fontBytes, makePdf, pageLines, pageTexts, renderPage, textOnScreen } from "./test-utils";

const line = (words: string[], top: number, left = 50): OcrWord[] => {
  let x = left;
  return words.map((text) => {
    const width = text.length * 9;
    const word = { text, x0: x, y0: top, x1: x + width, y1: top + 16 };
    x += width + 8;
    return word;
  });
};

describe("searchable text layer", () => {
  it("adds words that pdf.js can extract, in reading order", async () => {
    const src = await makePdf([{ text: " " }]);
    const words = [...line(["Taranmış", "belgede", "arama"], 100), ...line(["ğüşıöç", "İSTANBUL"], 130)];
    const out = await addTextLayer({ bytes: src }, [{ page: 0, words }], fontBytes);
    const [text] = await pageLines(out);
    expect(text.trim().split("\n").map((l) => l.trim())).toEqual(["Taranmış belgede arama", "ğüşıöç İSTANBUL"]);
  });

  it("stretches each word over its box", async () => {
    const out = await addTextLayer({ bytes: await makePdf([{ text: " ", rotate: 90 }]) }, [{ page: 0, words: [{ text: "kutu", x0: 100, y0: 200, x1: 220, y1: 230 }] }], fontBytes);
    const { items } = await textOnScreen(out, 1);
    const word = items.find((i) => i.str === "kutu")!;
    expect(word.x).toBeCloseTo(100, 1);
    expect(word.width).toBeCloseTo(120, 0);
    expect(word.angle).toBeCloseTo(0, 6);
  });

  it("stays invisible over the scanned image", async () => {
    const scan = await imagesToPdf([fixture("dpi-300.jpg")], { page: "fit", orientation: "auto", margin: 0 });
    const before = await renderPage(scan, 1, 2);
    const out = await addTextLayer({ bytes: scan }, [{ page: 0, words: [{ text: "GÖRÜNMEZ", x0: 10, y0: 10, x1: 130, y1: 60 }] }], fontBytes);
    const after = await renderPage(out, 1, 2);
    for (const [x, y] of [[40, 40], [120, 60], [200, 100]]) expect(after.pixel(x, y)).toEqual(before.pixel(x, y));
    expect(colourName(after.pixel(40, 40))).toBe("red");
    expect((await pageTexts(out))[0]).toBe("GÖRÜNMEZ");
  });
});

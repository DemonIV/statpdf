import { PDFDict, PDFDocument, PDFName, PDFNumber } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { addPageNumbers, addWatermark, pageNumberText, toRoman, type PageNumberOptions } from "./stamp";
import { fontBytes, makePdf, makePng, pageTexts, textOnScreen } from "./test-utils";

describe("roman numerals", () => {
  it("writes lower-case numerals and falls back to digits outside their range", () => {
    expect([1, 2, 4, 9, 14, 40, 90, 400, 1994, 3999].map(toRoman)).toEqual([
      "i", "ii", "iv", "ix", "xiv", "xl", "xc", "cd", "mcmxciv", "mmmcmxcix",
    ]);
    expect(toRoman(0)).toBe("0");
    expect(toRoman(4000)).toBe("4000");
  });
});

describe("page number text", () => {
  const base = { label: "Sayfa", numerals: "arabic" as const };
  it("follows the chosen format", () => {
    expect(pageNumberText(3, 20, { ...base, format: "n" })).toBe("3");
    expect(pageNumberText(3, 20, { ...base, format: "n-of-total" })).toBe("3 / 20");
    expect(pageNumberText(3, 20, { ...base, format: "page-n" })).toBe("Sayfa 3");
    expect(pageNumberText(3, 20, { ...base, format: "page-n-of-total" })).toBe("Sayfa 3 / 20");
    expect(pageNumberText(3, 20, { ...base, format: "n-of-total", numerals: "roman" })).toBe("iii / xx");
  });
});

const numbers: PageNumberOptions = {
  vertical: "bottom",
  horizontal: "center",
  margin: 30,
  format: "n-of-total",
  label: "Sayfa",
  numerals: "arabic",
  start: 1,
  firstPage: 0,
  size: 11,
  color: "#333333",
  font: "Arimo-Regular",
  fonts: fontBytes,
};

describe("page numbers", () => {
  it("skips the first pages and counts from the start number", async () => {
    const src = await makePdf(["Kapak", "Onay", "Giriş", "Yöntem"].map((text) => ({ text })));
    const out = await addPageNumbers({ bytes: src }, { ...numbers, firstPage: 2, start: 1 });
    expect(await pageTexts(out)).toEqual(["Kapak", "Onay", "Giriş1 / 2", "Yöntem2 / 2"]);
  });

  it("sits at the chosen spot of every page, whatever its size or rotation", async () => {
    const src = await makePdf([{}, { width: 842, height: 595 }, { rotate: 90 }]);
    for (const [vertical, horizontal] of [["bottom", "center"], ["top", "right"], ["bottom", "left"]] as const) {
      const out = await addPageNumbers({ bytes: src }, { ...numbers, vertical, horizontal, format: "n" });
      for (let n = 1; n <= 3; n += 1) {
        const { items, width, height } = await textOnScreen(out, n);
        const mark = items.find((i) => i.str === String(n))!;
        expect(mark.angle).toBeCloseTo(0, 6);
        if (horizontal === "center") expect(mark.x + mark.width / 2).toBeCloseTo(width / 2, 1);
        if (horizontal === "left") expect(mark.x).toBeCloseTo(30, 1);
        if (horizontal === "right") expect(mark.x + mark.width).toBeCloseTo(width - 30, 1);
        if (vertical === "bottom") expect(mark.y).toBeCloseTo(height - 30, 1);
        if (vertical === "top") expect(mark.y).toBeGreaterThan(30);
      }
    }
  });

  it("writes Roman numerals for front matter", async () => {
    const out = await addPageNumbers({ bytes: await makePdf(3) }, { ...numbers, format: "page-n", label: "Sayfa", numerals: "roman" });
    expect(await pageTexts(out)).toEqual(["Sayfa 1Sayfa i", "Sayfa 2Sayfa ii", "Sayfa 3Sayfa iii"]);
  });
});

describe("watermarks", () => {
  const text = { kind: "text" as const, text: "GİZLİDİR", font: "Arimo-Bold" as const, size: 60, color: "#cf3a32" };

  it("centres a turned, translucent text mark with Turkish letters", async () => {
    const out = await addWatermark({ bytes: await makePdf(2) }, { mark: text, opacity: 0.3, angle: 45, layout: "center", fonts: fontBytes });
    for (let n = 1; n <= 2; n += 1) {
      const { items } = await textOnScreen(out, n);
      const mark = items.find((i) => i.str === "GİZLİDİR")!;
      expect(mark.angle).toBeCloseTo(45, 3);
    }
    const doc = await PDFDocument.load(out);
    const states = doc.getPage(0).node.Resources()!.lookup(PDFName.of("ExtGState"), PDFDict);
    const alphas = states.values().map((s) => (s instanceof PDFDict ? s : doc.context.lookup(s, PDFDict)).lookup(PDFName.of("ca"), PDFNumber).asNumber());
    expect(alphas).toContain(0.3);
  });

  it("tiles the mark across the page and marks only the chosen pages", async () => {
    const out = await addWatermark({ bytes: await makePdf(3) }, { mark: { ...text, size: 24 }, opacity: 0.2, angle: 30, layout: "tile", pages: [1], fonts: fontBytes });
    const counts = [];
    for (let n = 1; n <= 3; n += 1) counts.push((await textOnScreen(out, n)).items.filter((i) => i.str === "GİZLİDİR").length);
    expect(counts[0]).toBe(0);
    expect(counts[1]).toBeGreaterThan(6);
    expect(counts[2]).toBe(0);
  });

  it("stamps an image at a fraction of the page width", async () => {
    const png = makePng(40, 20, (x) => [x * 6, 0, 120, 128]);
    const out = await addWatermark(
      { bytes: await makePdf([{}, { rotate: 90 }]) },
      { mark: { kind: "image", bytes: png, format: "png", scale: 0.5 }, opacity: 0.5, angle: 0, layout: "center", fonts: fontBytes },
    );
    const doc = await PDFDocument.load(out);
    const images = doc.getPage(1).node.Resources()!.lookup(PDFName.of("XObject"), PDFDict);
    expect(images.keys()).toHaveLength(1);
  });

  it("refuses an empty text", async () => {
    await expect(addWatermark({ bytes: await makePdf(1) }, { mark: { ...text, text: "  " }, opacity: 1, angle: 0, layout: "center", fonts: fontBytes })).rejects.toThrow();
  });
});

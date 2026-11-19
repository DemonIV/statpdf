import { describe, expect, it } from "vitest";
import { applyMatrix } from "./core";
import { imagesToPdf, orientationMatrix, placeImage, rasterPdf, readImageInfo } from "./images";
import { colourName, fixture, infoWithPdfJs, makePng, pageGeometry, renderPage } from "./test-utils";

const quadrants = async (bytes: Uint8Array, page: number) => {
  const { width, height, pixel } = await renderPage(bytes, page);
  return [pixel(width / 4, height / 4), pixel((3 * width) / 4, height / 4), pixel(width / 4, (3 * height) / 4), pixel((3 * width) / 4, (3 * height) / 4)].map(colourName);
};

describe("image headers", () => {
  it("reads JPEG size, EXIF orientation and JFIF resolution", () => {
    expect(readImageInfo(fixture("orient-6.jpg"))).toMatchObject({ format: "jpg", width: 40, height: 60, orientation: 6 });
    expect(readImageInfo(fixture("orient-1.jpg"))).toMatchObject({ width: 60, height: 40, orientation: 1 });
    expect(readImageInfo(fixture("dpi-300.jpg"))).toMatchObject({ width: 600, height: 300, dpi: 300 });
  });

  it("reads PNG size and pHYs resolution", () => {
    const info = readImageInfo(fixture("dpi-150.png"));
    expect(info).toMatchObject({ format: "png", width: 150, height: 300, orientation: 1 });
    expect(info?.dpi).toBe(150);
  });

  it("rejects other formats", () => {
    expect(readImageInfo(new TextEncoder().encode("GIF89a........................"))).toBeNull();
  });
});

describe("orientation", () => {
  it("puts the stored top-left corner where EXIF says it is shown", () => {
    // Image space has (0, 1) at the stored top-left. Expected display corner
    // in a 100 × 50 box (x, y measured with y up).
    const corners: Record<number, [number, number]> = {
      1: [0, 50], 2: [100, 50], 3: [100, 0], 4: [0, 0], 5: [0, 50], 6: [100, 50], 7: [100, 0], 8: [0, 0],
    };
    for (const [o, corner] of Object.entries(corners)) {
      const [x, y] = applyMatrix(orientationMatrix(Number(o), 0, 0, 100, 50), 0, 1);
      expect([x, y]).toEqual(corner);
    }
  });

  it("shows every EXIF orientation upright in the PDF", async () => {
    const files = Array.from({ length: 8 }, (_, i) => fixture(`orient-${i + 1}.jpg`));
    const out = await imagesToPdf(files, { page: "fit", orientation: "auto", margin: 0 });
    const geometry = await pageGeometry(out);
    for (let n = 1; n <= 8; n += 1) {
      expect(geometry[n - 1].view).toEqual([0, 0, 45, 30]);
      expect(await quadrants(out, n)).toEqual(["red", "green", "blue", "yellow"]);
    }
  });

  it("embeds JPEG bytes unchanged", async () => {
    const jpeg = fixture("orient-6.jpg");
    const out = await imagesToPdf([jpeg], { page: "a4", orientation: "auto", margin: 20 });
    expect(Buffer.from(out).includes(Buffer.from(jpeg.subarray(0, 600)))).toBe(true);
  });
});

describe("page layout", () => {
  const info = { width: 4000, height: 3000, orientation: 1, dpi: null };

  it("sizes 'fit' pages from the recorded resolution", async () => {
    const out = await imagesToPdf([fixture("dpi-300.jpg"), fixture("dpi-150.png")], { page: "fit", orientation: "auto", margin: 0 });
    expect((await pageGeometry(out)).map((g) => g.view)).toEqual([
      [0, 0, 144, 72],
      [0, 0, 72, 144],
    ]);
  });

  it("assumes 96 dpi when none is recorded and caps huge pages", () => {
    expect(placeImage(info, { page: "fit", orientation: "auto", margin: 0 })).toMatchObject({ pageWidth: 3000, pageHeight: 2250 });
    const huge = placeImage({ ...info, width: 40_000, height: 10_000 }, { page: "fit", orientation: "auto", margin: 0 });
    expect(huge.pageWidth).toBeCloseTo(14_400, 6);
    expect(huge.pageHeight).toBeCloseTo(3_600, 6);
  });

  it("turns A4 to landscape for wide images and centres them inside the margin", () => {
    const place = placeImage(info, { page: "a4", orientation: "auto", margin: 36 });
    expect(place.pageWidth).toBeCloseTo(841.89, 2);
    expect(place.pageHeight).toBeCloseTo(595.28, 2);
    expect(place.height).toBeCloseTo(595.28 - 72, 2);
    expect(place.x).toBeCloseTo((841.89 - place.width) / 2, 6);
    const portrait = placeImage(info, { page: "letter", orientation: "portrait", margin: 0 });
    expect([portrait.pageWidth, portrait.pageHeight, portrait.width]).toEqual([612, 792, 612]);
    // An EXIF-turned photo counts as portrait.
    expect(placeImage({ ...info, orientation: 6 }, { page: "a4", orientation: "auto", margin: 0 }).pageWidth).toBeCloseTo(595.28, 2);
  });

  it("keeps transparency of PNG images", async () => {
    const png = makePng(20, 20, (x) => (x < 10 ? [0, 0, 200, 255] : [0, 0, 0, 0]));
    const out = await imagesToPdf([png], { page: "fit", orientation: "auto", margin: 0 });
    const { width, height, pixel } = await renderPage(out, 1);
    expect(colourName(pixel(width / 4, height / 2))).toBe("blue");
    expect(colourName(pixel((3 * width) / 4, height / 2))).toBe("white");
  });
});

describe("raster documents", () => {
  it("fills each page with its image and keeps the given information", async () => {
    const out = await rasterPdf([{ bytes: fixture("dpi-300.jpg"), width: 400, height: 200 }], { Title: "Sıkıştırılmış" });
    expect((await pageGeometry(out))[0].view).toEqual([0, 0, 400, 200]);
    expect(await quadrants(out, 1)).toEqual(["red", "green", "blue", "yellow"]);
    expect((await infoWithPdfJs(out)).Title).toBe("Sıkıştırılmış");
  });
});

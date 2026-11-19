import { PDFArray, PDFDict, PDFDocument, PDFName, PDFPageLeaf, PDFRawStream, degrees } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import {
  applyMatrix,
  copyPages,
  drawInFrame,
  itemMatrix,
  loadPdf,
  PdfError,
  pageView,
  savePdf,
  viewRectToUser,
  viewToUser,
  type PageView,
} from "./core";
import { FontSet } from "./fonts";
import { fontBytes, latin1Text, makePdf, openWithPdfJs, pageTexts } from "./test-utils";

const view = (rotation: PageView["rotation"]): PageView => {
  const box = { x: 10, y: 20, width: 200, height: 300 };
  const turned = rotation === 90 || rotation === 270;
  return { box, rotation, width: turned ? 300 : 200, height: turned ? 200 : 300 };
};

describe("view geometry", () => {
  it("maps the visible top-left corner for every rotation", () => {
    // Top-left of what the user sees, in user space.
    expect(viewToUser(view(0), 0, 0)).toEqual([10, 320]);
    expect(viewToUser(view(90), 0, 0)).toEqual([10, 20]);
    expect(viewToUser(view(180), 0, 0)).toEqual([210, 20]);
    expect(viewToUser(view(270), 0, 0)).toEqual([210, 320]);
  });

  it("maps the bottom-right corner to the opposite corner", () => {
    expect(viewToUser(view(0), 200, 300)).toEqual([210, 20]);
    expect(viewToUser(view(90), 300, 200)).toEqual([210, 320]);
    expect(viewToUser(view(180), 200, 300)).toEqual([10, 320]);
    expect(viewToUser(view(270), 300, 200)).toEqual([10, 20]);
  });

  it("turns a view rectangle into a user box", () => {
    expect(viewRectToUser(view(90), { x: 0, y: 0, width: 300, height: 100 })).toEqual({ x: 10, y: 20, width: 100, height: 300 });
  });

  it("builds item frames whose y axis points up on screen", () => {
    for (const rotation of [0, 90, 180, 270] as const) {
      const v = view(rotation);
      const m = itemMatrix(v, 50, 60);
      const origin = applyMatrix(m, 0, 0);
      const up = applyMatrix(m, 0, 10);
      const right = applyMatrix(m, 10, 0);
      expect(origin).toEqual(viewToUser(v, 50, 60));
      const near = (a: number[], b: number[]) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 9));
      near(up, viewToUser(v, 50, 50));
      near(right, viewToUser(v, 60, 60));
    }
  });
});

describe("drawing in view coordinates", () => {
  it("places upright text where the user put it on rotated and cropped pages", async () => {
    const doc = await PDFDocument.create();
    const fonts = new FontSet(doc, fontBytes);
    const { font } = await fonts.get("Arimo-Regular");
    const specs = [0, 90, 180, 270];
    for (const rotation of specs) {
      const page = doc.addPage([400, 600]);
      page.setCropBox(20, 30, 300, 500);
      page.setRotation(degrees(rotation));
      const v = pageView(page);
      drawInFrame(page, itemMatrix(v, 40, 70), () => page.drawText(`R${rotation}`, { x: 0, y: 0, size: 12, font }));
    }
    const bytes = await doc.save();
    const pdf = await openWithPdfJs(bytes);
    const { Util } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    for (let n = 1; n <= specs.length; n += 1) {
      const page = await pdf.getPage(n);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const item = content.items.find((i) => "str" in i && i.str.startsWith("R"));
      if (!item || !("transform" in item)) throw new Error("text not found");
      const m = Util.transform(viewport.transform, item.transform);
      expect(m[4]).toBeCloseTo(40, 3);
      expect(m[5]).toBeCloseTo(70, 3);
      // Upright on screen: no rotation, y flipped by the viewport.
      expect(m[0]).toBeCloseTo(12, 3);
      expect(m[1]).toBeCloseTo(0, 6);
      expect(m[2]).toBeCloseTo(0, 6);
      expect(m[3]).toBeCloseTo(-12, 3);
    }
    await pdf.close();
  });
});

describe("loading", () => {
  it("rejects bytes that are not a PDF", async () => {
    await expect(loadPdf(new TextEncoder().encode("hello"))).rejects.toMatchObject({ reason: "invalid" });
  });

  it("does not stamp pdf-lib into the document information", async () => {
    const bytes = await makePdf(1, (doc) => {
      doc.setProducer("Microsoft Word");
      doc.setCreator("Word");
    });
    const doc = await loadPdf(bytes);
    expect(doc.getProducer()).toBe("Microsoft Word");
    expect(doc.getCreator()).toBe("Word");
  });

  it("drops stale cross-reference streams so they are not written again", async () => {
    const bytes = await makePdf(2);
    const doc = await loadPdf(bytes);
    const xrefs = doc.context
      .enumerateIndirectObjects()
      .filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Type")) === PDFName.of("XRef"));
    expect(xrefs).toHaveLength(0);
  });
});

describe("saving", () => {
  it("removes the content of deleted pages", async () => {
    // Text that deflate cannot shrink much, so the page's weight is visible.
    let seed = 7;
    const big = Array.from({ length: 20_000 }, () => String.fromCharCode(97 + ((seed = (seed * 48271) % 2147483647) % 26))).join("");
    const bytes = await makePdf([{}, { text: big }, {}]);
    const doc = await loadPdf(bytes);
    doc.removePage(1);
    const out = await savePdf(doc);
    expect(out.length).toBeLessThan(bytes.length / 2);
    expect(await pageTexts(out)).toEqual(["Sayfa 1", "Sayfa 3"]);
  });

  it("never adds a blank page", async () => {
    const doc = await PDFDocument.create();
    const out = await savePdf(doc);
    const reloaded = await PDFDocument.load(out);
    expect(reloaded.getPageCount()).toBe(0);
  });
});

describe("copying pages", () => {
  it("keeps annotations pointing at their copied page, with no orphan pages", async () => {
    const bytes = await makePdf(2, (doc) => {
      const page = doc.getPage(0);
      const annot = doc.context.obj({ Type: "Annot", Subtype: "Text", Rect: [10, 10, 30, 30], P: page.ref });
      const annots = doc.context.obj([doc.context.register(annot)]);
      page.node.set(PDFName.of("Annots"), annots);
    });
    const src = await loadPdf(bytes);
    const dest = await PDFDocument.create();
    const [copied] = await copyPages(dest, src, [0]);
    dest.addPage(copied);
    const out = await savePdf(dest);
    const reloaded = await PDFDocument.load(out);
    const leaves = reloaded.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFPageLeaf);
    expect(leaves).toHaveLength(1);
    const page = reloaded.getPage(0);
    const annot = page.node.lookup(PDFName.of("Annots"), PDFArray).lookup(0, PDFDict);
    expect(annot.get(PDFName.of("P"))).toBe(page.ref);
    expect(latin1Text(out)).not.toContain("Sayfa 2");
  });
});

describe("errors", () => {
  it("carries a reason", () => {
    const error = new PdfError("wrong-password");
    expect(error).toBeInstanceOf(Error);
    expect(error.reason).toBe("wrong-password");
  });
});

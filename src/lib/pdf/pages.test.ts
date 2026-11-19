import { PDFDocument, PDFName, PDFNumber, PDFPageTree } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { arrangePages, cropPdf, mergePdfs, splitGroups, splitPdf } from "./pages";
import { protectPdf } from "./security";
import { infoWithPdfJs, makePdf, pageGeometry, pageTexts } from "./test-utils";

describe("merging", () => {
  it("joins documents in order and keeps each page's size", async () => {
    const a = await makePdf([{ text: "A1" }, { text: "A2", width: 842, height: 595 }]);
    const b = await makePdf([{ text: "B1" }, { text: "B2" }, { text: "B3", width: 300, height: 400 }]);
    const out = await mergePdfs([{ bytes: b }, { bytes: a }]);
    expect(await pageTexts(out)).toEqual(["B1", "B2", "B3", "A1", "A2"]);
    const geometry = await pageGeometry(out);
    expect(geometry[2].view).toEqual([0, 0, 300, 400]);
    expect(geometry[4].view).toEqual([0, 0, 842, 595]);
  });

  it("opens encrypted sources with their password", async () => {
    const locked = await protectPdf(await makePdf([{ text: "Gizli" }]), {
      userPassword: "p",
      allowPrinting: true,
      allowCopying: true,
      allowModifying: true,
    });
    await expect(mergePdfs([{ bytes: locked }])).rejects.toMatchObject({ reason: "encrypted" });
    const out = await mergePdfs([{ bytes: await makePdf([{ text: "Açık" }]) }, { bytes: locked, password: "p" }]);
    expect(await pageTexts(out)).toEqual(["Açık", "Gizli"]);
  });

  it("reports progress per file", async () => {
    const seen: string[] = [];
    await mergePdfs([{ bytes: await makePdf(1) }, { bytes: await makePdf(1) }], (done, total) => seen.push(`${done}/${total}`));
    expect(seen).toEqual(["1/2", "2/2"]);
  });
});

describe("splitting", () => {
  it("plans parts by ranges, by size and page by page", () => {
    expect(splitGroups({ kind: "every", size: 2 }, 5)).toEqual([[0, 1], [2, 3], [4]]);
    expect(splitGroups({ kind: "single" }, 3)).toEqual([[0], [1], [2]]);
    expect(splitGroups({ kind: "ranges", groups: [[0, 1], [4]] }, 5)).toEqual([[0, 1], [4]]);
  });

  it("writes one file per part with the source's title", async () => {
    const src = await makePdf(5, (doc) => doc.setTitle("Tez"));
    const parts = await splitPdf({ bytes: src }, { kind: "ranges", groups: [[0, 1, 2], [4]] });
    expect(parts.map((p) => p.pages)).toEqual([[0, 1, 2], [4]]);
    expect(await pageTexts(parts[0].bytes)).toEqual(["Sayfa 1", "Sayfa 2", "Sayfa 3"]);
    expect(await pageTexts(parts[1].bytes)).toEqual(["Sayfa 5"]);
    expect((await infoWithPdfJs(parts[1].bytes)).Title).toBe("Tez");
  });
});

describe("arranging pages", () => {
  it("reorders, deletes and extracts", async () => {
    const src = await makePdf(4);
    const out = await arrangePages({ bytes: src }, [{ source: 3 }, { source: 0 }]);
    expect(await pageTexts(out)).toEqual(["Sayfa 4", "Sayfa 1"]);
  });

  it("duplicates a page without copying its content", async () => {
    let seed = 3;
    const noise = Array.from({ length: 8000 }, () => String.fromCharCode(97 + ((seed = (seed * 48271) % 2147483647) % 26))).join("");
    const src = await makePdf([{ text: noise }]);
    // pdf.js only extracts the part of the line that lies on the page.
    const [visible] = await pageTexts(src);
    const out = await arrangePages({ bytes: src }, [{ source: 0 }, { source: 0 }, { source: 0 }]);
    expect(await pageTexts(out)).toEqual([visible, visible, visible]);
    expect(out.length).toBeLessThan(src.length * 1.3);
  });

  it("adds rotation to what the page already has", async () => {
    const src = await makePdf([{ rotate: 90 }, {}, {}]);
    const out = await arrangePages({ bytes: src }, [
      { source: 0, rotate: 90 },
      { source: 1, rotate: -90 },
      { source: 2, rotate: 360 },
      { source: 2, rotate: 180 },
    ]);
    expect((await pageGeometry(out)).map((g) => g.rotate)).toEqual([180, 270, 0, 180]);
  });

  it("keeps sizes that pages inherited from an intermediate tree node", async () => {
    const src = await makePdf([{ text: "Küçük", width: 300, height: 300 }, { text: "Büyük" }], (doc) => {
      const { context } = doc;
      const root = doc.catalog.Pages();
      const rootRef = doc.catalog.get(PDFName.of("Pages")) as import("@cantoo/pdf-lib").PDFRef;
      const [small, big] = doc.getPages();
      const node = PDFPageTree.withContext(context, rootRef);
      const nodeRef = context.register(node);
      node.set(PDFName.of("MediaBox"), context.obj([0, 0, 300, 300]));
      small.node.delete(PDFName.of("MediaBox"));
      node.pushLeafNode(small.ref);
      small.node.setParent(nodeRef);
      root.set(PDFName.of("Kids"), context.obj([nodeRef, big.ref]));
      root.set(PDFName.of("Count"), PDFNumber.of(2));
    });
    expect((await pageGeometry(src))[0].view).toEqual([0, 0, 300, 300]);
    const out = await arrangePages({ bytes: src }, [{ source: 1 }, { source: 0 }]);
    expect(await pageTexts(out)).toEqual(["Büyük", "Küçük"]);
    expect((await pageGeometry(out)).map((g) => g.view)).toEqual([
      [0, 0, 595, 842],
      [0, 0, 300, 300],
    ]);
  });

  it("drops form fields that only appeared on deleted pages", async () => {
    const src = await makePdf(2, (doc) => {
      const form = doc.getForm();
      const kept = form.createTextField("kalan");
      kept.setText("görünür");
      kept.addToPage(doc.getPage(0), { x: 50, y: 500, width: 200, height: 20 });
      const gone = form.createTextField("gizli");
      gone.setText("TC 12345678901");
      gone.addToPage(doc.getPage(1), { x: 50, y: 500, width: 200, height: 20 });
    });
    const out = await arrangePages({ bytes: src }, [{ source: 0 }]);
    const doc = await PDFDocument.load(out);
    expect(doc.getForm().getFields().map((f) => f.getName())).toEqual(["kalan"]);
  });

  it("keeps the document information", async () => {
    const src = await makePdf(2, (doc) => doc.setTitle("Rapor"));
    const out = await arrangePages({ bytes: src }, [{ source: 1 }]);
    expect((await infoWithPdfJs(out)).Title).toBe("Rapor");
  });

  it("refuses an empty result or a page that does not exist", async () => {
    const src = await makePdf(2);
    await expect(arrangePages({ bytes: src }, [])).rejects.toThrow();
    await expect(arrangePages({ bytes: src }, [{ source: 2 }])).rejects.toThrow(RangeError);
  });
});

describe("cropping", () => {
  it("crops by margins as seen, on upright and turned pages", async () => {
    const src = await makePdf([{ width: 600, height: 800 }, { width: 600, height: 800, rotate: 90 }]);
    const out = await cropPdf({ bytes: src }, { top: 10, right: 20, bottom: 30, left: 40 });
    const [upright, turned] = await pageGeometry(out);
    // Upright: x from 40 to 580, y from 30 to 790.
    expect(upright.view).toEqual([40, 30, 580, 790]);
    // Turned 90° clockwise: the visible top is the page's left edge, the
    // visible right is its top, and so on.
    expect(turned.view).toEqual([10, 40, 570, 780]);
    expect(turned.rotate).toBe(90);
  });

  it("crops only the chosen pages and refuses margins that leave nothing", async () => {
    const src = await makePdf(2);
    const out = await cropPdf({ bytes: src }, { top: 50, right: 50, bottom: 50, left: 50 }, [1]);
    const geometry = await pageGeometry(out);
    expect(geometry[0].view).toEqual([0, 0, 595, 842]);
    expect(geometry[1].view).toEqual([50, 50, 545, 792]);
    await expect(cropPdf({ bytes: src }, { top: 420, right: 0, bottom: 420, left: 0 })).rejects.toThrow(RangeError);
  });
});

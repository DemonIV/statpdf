import { PDFDocument, PDFName, PDFRawStream } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { optimizePdf } from "./optimize";
import { makePdf, makePng, pageTexts, renderPage } from "./test-utils";

/** A deliberately wasteful file: uncompressed and hex-encoded streams, a logo embedded twice, editor data. */
async function wasteful(): Promise<Uint8Array> {
  return makePdf(2, async (doc) => {
    const { context } = doc;
    const logo = makePng(120, 80, (x, y) => [(x * 2) % 256, (y * 3) % 256, 90, 255]);
    for (const page of doc.getPages()) {
      // Each page embeds its own copy of the same image, as merged files do.
      const image = await doc.embedPng(logo);
      page.drawImage(image, { x: 100, y: 300, width: 240, height: 160 });
      const ops = Array.from({ length: 400 }, (_, i) => `0 0 1 RG ${50 + (i % 40)} ${100 + i} m 300 ${100 + i} l S`).join("\n");
      const plain = context.register(context.stream(ops));
      const hex = Buffer.from("0.5 g 400 50 100 30 re f\n".repeat(20)).toString("hex").toUpperCase() + ">";
      const hexed = context.register(context.stream(hex, { Filter: "ASCIIHexDecode" }));
      const contents = page.node.Contents();
      if (contents && "push" in contents) {
        contents.push(plain);
        contents.push(hexed);
      }
      page.node.set(PDFName.of("PieceInfo"), context.obj({ Editor: { Private: context.register(context.stream("x".repeat(5000))) } }));
    }
  });
}

describe("lossless compression", () => {
  it("shrinks the file and leaves every pixel and word as it was", async () => {
    const src = await wasteful();
    const { bytes, before, after } = await optimizePdf({ bytes: src });
    expect(before).toBe(src.length);
    expect(after).toBe(bytes.length);
    expect(after).toBeLessThan(before * 0.8);
    expect(await pageTexts(bytes)).toEqual(await pageTexts(src));
    for (const n of [1, 2]) {
      const a = await renderPage(src, n, 0.5);
      const b = await renderPage(bytes, n, 0.5);
      let same = true;
      for (let y = 0; y < a.height && same; y += 3) for (let x = 0; x < a.width; x += 3) if (a.pixel(x, y).join() !== b.pixel(x, y).join()) same = false;
      expect(same).toBe(true);
    }
  });

  it("keeps one copy of identical images and drops editor data", async () => {
    const src = await wasteful();
    const { bytes } = await optimizePdf({ bytes: src });
    const images = (doc: PDFDocument) =>
      doc.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")).length;
    const before = images(await PDFDocument.load(src));
    const doc = await PDFDocument.load(bytes);
    expect(before).toBeGreaterThan(1);
    expect(images(doc)).toBe(before / 2);
    expect(doc.getPage(0).node.get(PDFName.of("PieceInfo"))).toBeUndefined();
  });

  it("never touches the metadata dates", async () => {
    const src = await makePdf(1);
    const original = (await PDFDocument.load(src, { updateMetadata: false })).getModificationDate();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const { bytes } = await optimizePdf({ bytes: src });
    expect((await PDFDocument.load(bytes, { updateMetadata: false })).getModificationDate()).toEqual(original);
  });
});

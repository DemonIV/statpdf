import { PDFDocument, PDFName, PDFRef } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { buildXmp, clearMetadata, parsePdfDate, readMetadata, writeMetadata } from "./meta";
import { latin1Text, makePdf, openWithPdfJs } from "./test-utils";

async function pdfJsMetadata(bytes: Uint8Array) {
  const pdf = await openWithPdfJs(bytes);
  const { info, metadata } = await pdf.getMetadata();
  await pdf.close();
  return { info: info as Record<string, unknown>, xmp: metadata };
}

const withInfo = () =>
  makePdf(2, (doc) => {
    doc.setTitle("Eski başlık");
    doc.setAuthor("Ali Veli");
    doc.setSubject("Konu");
    doc.setKeywords(["a", "b"]);
    doc.setCreator("Microsoft® Word");
    doc.setProducer("macOS Quartz");
    doc.setCreationDate(new Date("2024-01-31T09:00:00Z"));
  });

describe("reading", () => {
  it("reads the document information", async () => {
    const report = await readMetadata({ bytes: await withInfo() });
    expect(report).toMatchObject({
      title: "Eski başlık",
      author: "Ali Veli",
      subject: "Konu",
      keywords: "a b",
      creator: "Microsoft® Word",
      producer: "macOS Quartz",
      pageCount: 2,
      hasXmp: false,
    });
    expect(report.created?.toISOString()).toBe("2024-01-31T09:00:00.000Z");
  });

  it("falls back to XMP when /Info is missing", async () => {
    const bytes = await makePdf(1, (doc) => {
      const xmp = buildXmp({ title: "XMP başlığı", author: "Ayşe & Can", subject: "", keywords: "anahtar", creator: "LaTeX", producer: "", created: null, modified: new Date("2025-05-05T05:05:05Z") });
      doc.catalog.set(PDFName.of("Metadata"), doc.context.register(doc.context.flateStream(new TextEncoder().encode(xmp), { Type: "Metadata", Subtype: "XML" })));
      const info = doc.context.trailerInfo.Info;
      if (info instanceof PDFRef) doc.context.delete(info);
      delete doc.context.trailerInfo.Info;
    });
    const report = await readMetadata({ bytes });
    expect(report).toMatchObject({ title: "XMP başlığı", author: "Ayşe & Can", keywords: "anahtar", creator: "LaTeX", hasXmp: true });
    expect(report.modified?.toISOString()).toBe("2025-05-05T05:05:05.000Z");
  });
});

describe("writing", () => {
  it("writes /Info and a matching XMP packet", async () => {
    const out = await writeMetadata({ bytes: await withInfo() }, { title: "Yeni başlık <1>", author: "Zeynep Şahin", subject: "", keywords: "tez, istatistik" });
    const { info, xmp } = await pdfJsMetadata(out);
    expect(info).toMatchObject({ Title: "Yeni başlık <1>", Author: "Zeynep Şahin", Keywords: "tez, istatistik", Creator: "Microsoft® Word" });
    expect(info.Subject).toBeUndefined();
    expect(xmp?.get("dc:title")).toBe("Yeni başlık <1>");
    expect(xmp?.get("dc:creator")).toEqual(["Zeynep Şahin"]);
    expect(xmp?.get("pdf:keywords")).toBe("tez, istatistik");
    const report = await readMetadata({ bytes: out });
    expect(report.title).toBe("Yeni başlık <1>");
    expect(report.created?.toISOString()).toBe("2024-01-31T09:00:00.000Z");
  });

  it("asks readers to show the title instead of the file name", async () => {
    const out = await writeMetadata({ bytes: await makePdf(1) }, { title: "Başlık", author: "", subject: "", keywords: "" });
    const doc = await PDFDocument.load(out);
    expect(doc.catalog.getViewerPreferences()?.getDisplayDocTitle()).toBe(true);
  });

  it("keeps a PDF/A identification in the new XMP", () => {
    const xml = buildXmp({ title: "t", author: "", subject: "", keywords: "", creator: "", producer: "", created: null, modified: new Date(0), pdfa: { part: "2", conformance: "B" } });
    expect(xml).toContain("<pdfaid:part>2</pdfaid:part>");
    expect(xml).toContain("<pdfaid:conformance>B</pdfaid:conformance>");
  });
});

describe("clearing", () => {
  it("removes /Info and XMP, and adds no dates of its own", async () => {
    const written = await writeMetadata({ bytes: await withInfo() }, { title: "x", author: "y", subject: "", keywords: "" });
    const out = await clearMetadata({ bytes: written });
    const { info, xmp } = await pdfJsMetadata(out);
    for (const key of ["Title", "Author", "Subject", "Keywords", "Creator", "Producer", "CreationDate", "ModDate"]) {
      expect(info[key]).toBeUndefined();
    }
    expect(xmp).toBeNull();
    expect(latin1Text(out)).not.toMatch(/Word|Quartz|pdf-lib/);
  });
});

describe("PDF dates", () => {
  it("parses full and partial dates with time zones", () => {
    expect(parsePdfDate("D:20240131120000+03'00'")?.toISOString()).toBe("2024-01-31T09:00:00.000Z");
    expect(parsePdfDate("D:20240131120000Z")?.toISOString()).toBe("2024-01-31T12:00:00.000Z");
    expect(parsePdfDate("D:2024")?.toISOString()).toBe("2024-01-01T00:00:00.000Z");
    expect(parsePdfDate("20240131")?.toISOString()).toBe("2024-01-31T00:00:00.000Z");
    expect(parsePdfDate("dün")).toBeNull();
  });
});

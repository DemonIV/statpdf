import fontkit from "@cantoo/fontkit";
import { PDFDocument } from "@cantoo/pdf-lib";
import { unzipSync, strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { buildDocx } from "./docx";
import { buildBlocks, fontStyle, pageLinesText, pageText } from "./text";
import { fontBytes, pageRuns } from "./test-utils";

/** A two-page report: title, section heading, body paragraphs, a hyphenated break and page numbers. */
async function report(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(await fontBytes("Arimo-Regular"), { subset: true });
  const bold = await doc.embedFont(await fontBytes("Arimo-Bold"), { subset: true });
  const write = (page: ReturnType<typeof doc.addPage>, lines: [string, number, typeof regular, number][]) => {
    for (const [text, size, font, y] of lines) page.drawText(text, { x: 72, y: page.getHeight() - y, size, font });
  };
  const p1 = doc.addPage([595, 842]);
  write(p1, [
    ["Araştırma Raporu", 22, bold, 90],
    ["Giriş", 15, bold, 130],
    ["Bu çalışma örneklem büyüklüğü ile istatis-", 11, regular, 160],
    ["tiksel güç arasındaki ilişkiyi inceler ve", 11, regular, 173.5],
    ["sonuçları tartışır.", 11, regular, 187],
    ["İkinci paragraf yeni bir düşünceyle başlar", 11, regular, 214],
    ["ve iki satır sürer.", 11, regular, 227.5],
  ]);
  p1.drawText("1", { x: 290, y: 30, size: 10, font: regular });
  const p2 = doc.addPage([595, 842]);
  write(p2, [
    ["Yöntem", 15, bold, 90],
    ["Veriler Kahraman-", 11, regular, 120],
    ["Maraş ilinden toplandı.", 11, regular, 133.5],
  ]);
  p2.drawText("2", { x: 290, y: 30, size: 10, font: regular });
  return doc.save();
}

const plain = (b: { segments: { text: string }[] }) => b.segments.map((s) => s.text).join("");

describe("font styles", () => {
  it("reads bold and italic from PostScript names", () => {
    expect(fontStyle("ABCDEF+TimesNewRomanPS-BoldItalicMT")).toEqual({ bold: true, italic: true });
    expect(fontStyle("Calibri-Light")).toEqual({ bold: false, italic: false });
    expect(fontStyle("Arial-ItalicMT")).toEqual({ bold: false, italic: true });
    expect(fontStyle(undefined)).toEqual({ bold: false, italic: false });
  });
});

describe("rebuilding structure", () => {
  it("finds headings, joins paragraph lines and mends hyphenation", async () => {
    const pages = await pageRuns(await report());
    const blocks = buildBlocks(pages, { dropPageNumbers: true });
    expect(blocks.map((b) => [b.kind, b.kind === "heading" ? b.level : 0, plain(b), b.pageBreakBefore])).toEqual([
      ["heading", 1, "Araştırma Raporu", false],
      ["heading", 2, "Giriş", false],
      ["paragraph", 0, "Bu çalışma örneklem büyüklüğü ile istatistiksel güç arasındaki ilişkiyi inceler ve sonuçları tartışır.", false],
      ["paragraph", 0, "İkinci paragraf yeni bir düşünceyle başlar ve iki satır sürer.", false],
      ["heading", 2, "Yöntem", true],
      ["paragraph", 0, "Veriler Kahraman- Maraş ilinden toplandı.", false],
    ]);
    expect(blocks[0].segments[0].bold).toBe(true);
    expect(blocks[2].segments.every((s) => !s.bold)).toBe(true);
  });

  it("keeps page numbers in plain text and lines as laid out when asked", async () => {
    const [first] = await pageRuns(await report());
    const text = pageText(first);
    expect(text.split("\n\n")).toContain("1");
    expect(pageLinesText(first).split("\n").slice(2, 4)).toEqual(["Bu çalışma örneklem büyüklüğü ile istatis-", "tiksel güç arasındaki ilişkiyi inceler ve"]);
  });
});

describe("Word output", () => {
  it("writes headings, paragraphs and page breaks into a valid DOCX", async () => {
    const blocks = buildBlocks(await pageRuns(await report()), { dropPageNumbers: true });
    const bytes = await buildDocx(blocks, { title: "Rapor", language: "tr-TR" });
    const files = unzipSync(bytes);
    const xml = strFromU8(files["word/document.xml"]);
    expect(xml).toContain('<w:pStyle w:val="Heading1"/>');
    expect(xml).toContain("istatistiksel güç");
    expect(xml).toContain("<w:pageBreakBefore/>");
    expect(xml).toMatch(/<w:b\/>[\s\S]*Araştırma Raporu/);
    expect(strFromU8(files["word/styles.xml"])).toContain('w:val="tr-TR"');
  });
});

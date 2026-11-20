import fontkit from "@cantoo/fontkit";
import { PDFDict, PDFDocument, PDFName, StandardFonts, degrees, type PDFFont } from "@cantoo/pdf-lib";
import { Font as StandardFont } from "@cantoo/pdf-lib/standard-fonts";
import { describe, expect, it } from "vitest";
import { compose, invertMatrix, loadPdf, pageView, viewMatrix } from "../core";
import { applyEdits } from "../edit";
import { FontSet } from "../fonts";
import { fixture, fontBytes, pageTexts, renderPage, textOnScreen } from "../test-utils";
import { parseCMap, splitCodes } from "./cmap";
import { glyphToUnicode } from "./glyphs";
import { formatOperand, latin1, parseContent, type PdfString } from "./lexer";
import { replaceRuns, TextEditError, type ReplaceOutcome } from "./replace";
import { readPageText } from "./runs";

const ascii = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));

describe("content streams", () => {
  it("splits operations and remembers where each one is", () => {
    const source = "q 1 0 0 1 10 20 cm BT /F1 12 Tf (a\\(b\\)c\\101) Tj [<0041> -250 (B)] TJ ET Q";
    const ops = parseContent(ascii(source));
    expect(ops.map((o) => o.op)).toEqual(["q", "cm", "BT", "Tf", "Tj", "TJ", "ET", "Q"]);
    expect(source.slice(ops[4].start, ops[4].end)).toBe("(a\\(b\\)c\\101) Tj");
    expect(latin1((ops[4].operands[0] as PdfString).bytes)).toBe("a(b)cA");
    expect(source.slice(ops[5].start, ops[5].end)).toBe("[<0041> -250 (B)] TJ");
    expect(ops[1].operands).toEqual([1, 0, 0, 1, 10, 20]);
  });

  it("keeps an inline image as one operation, whatever its data holds", () => {
    const ops = parseContent(ascii("q BI /W 2 /H 1 /BPC 8 /CS /G ID \u0000EIÿ) EI Q"));
    expect(ops.map((o) => o.op)).toEqual(["q", "BI", "Q"]);
  });

  it("writes operands back", () => {
    expect(formatOperand([{ kind: "string", bytes: Uint8Array.of(0x41, 0x0a) }, -12.5, 1 / 3, { kind: "name", value: "A B" }])).toBe("[<410a> -12.5 0.3333 /A#20B]");
  });
});

describe("cmaps and glyph names", () => {
  it("reads ToUnicode maps and splits codes by codespace", () => {
    const cmap = parseCMap(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap
      1 begincodespacerange <0000> <FFFF> endcodespacerange
      2 beginbfchar <0003> <0020> <0011> <00660069> endbfchar
      2 beginbfrange <0024> <0026> <0041> <0030> <0031> [<015F> <D83DDE00>] endbfrange
      endcmap end end`);
    const unicode = cmap.unicode[2]!;
    expect([3, 0x11, 0x25, 0x30, 0x31].map((c) => unicode.get(c))).toEqual([" ", "fi", "B", "ş", "😀"]);
    expect(splitCodes(Uint8Array.of(0, 0x24, 0, 0x25), cmap.codespace).map((c) => [c.code, c.offset])).toEqual([[0x24, 0], [0x25, 2]]);
    const mixed = parseCMap("2 begincodespacerange <00> <80> <8140> <9ffc> endcodespacerange");
    expect(splitCodes(Uint8Array.of(0x41, 0x81, 0x40), mixed.codespace).map((c) => [c.code, c.length])).toEqual([[0x41, 1], [0x8140, 2]]);
  });

  it("turns glyph names into text", () => {
    expect(["Scedilla", "gbreve", "dotlessi", "Idotaccent", "uni015F", "u1F600", "f_f_i", "quoteright", "a.sc", "g123"].map(glyphToUnicode)).toEqual([
      "Ş",
      "ğ",
      "ı",
      "İ",
      "ş",
      "😀",
      "ffi",
      "’",
      "a",
      "",
    ]);
  });
});

// ── Fixtures ─────────────────────────────────────────────────────────────

interface Fonts {
  helvetica: PDFFont;
  arimo: PDFFont;
}

/** A one-page document whose content stream is written by hand. */
async function handmade(content: (fonts: Fonts & { name: (font: PDFFont) => string }) => string, rotate = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const page = doc.addPage([595, 842]);
  const fonts = { helvetica: await doc.embedFont(StandardFonts.Helvetica), arimo: await doc.embedFont(await fontBytes("Arimo-Regular"), { subset: true }) };
  const names = new Map<PDFFont, string>();
  const name = (font: PDFFont) => {
    let found = names.get(font);
    if (!found) {
      found = page.node.newFontDictionary("F", font.ref).decodeText();
      names.set(font, found);
    }
    return `/${found}`;
  };
  const stream = content({ ...fonts, name });
  page.node.set(PDFName.of("Contents"), doc.context.register(doc.context.stream(stream)));
  if (rotate) page.setRotation(degrees(rotate));
  return doc.save();
}

const hex = (font: PDFFont, text: string) => font.encodeText(text).toString();

/** Runs of a page with their baseline start in view coordinates. */
async function viewRuns(bytes: Uint8Array, index = 0) {
  const doc = await loadPdf(bytes);
  const page = doc.getPage(index);
  const toView = invertMatrix(viewMatrix(pageView(page)))!;
  return readPageText(page)!.runs.map((run) => {
    const m = compose(toView, run.matrix);
    return { text: run.text, x: m[4], y: m[5], width: run.width * Math.hypot(m[0], m[1]), editable: run.editable, run };
  });
}

async function rewrite(bytes: Uint8Array, edits: { run: number; text: string }[], index = 0): Promise<{ bytes: Uint8Array; outcome: ReplaceOutcome }> {
  const doc = await loadPdf(bytes);
  const page = doc.getPage(index);
  const runs = readPageText(page)!.runs;
  const outcome = await replaceRuns(
    page,
    edits.map((e) => ({ ...e, original: runs[e.run].text })),
    new FontSet(doc, fontBytes),
  );
  return { bytes: await doc.save(), outcome };
}

const fontKeys = async (bytes: Uint8Array) => {
  const doc = await loadPdf(bytes);
  return doc.getPage(0).node.Resources()!.lookup(PDFName.of("Font"), PDFDict).keys().map((k) => k.decodeText());
};

/** pdf.js text items gathered into lines (it splits lines at font changes and wide spaces). */
async function lines(bytes: Uint8Array) {
  const { items } = await textOnScreen(bytes, 1);
  const out: { text: string; x: number; y: number; end: number }[] = [];
  for (const item of items) {
    const line = out.find((l) => Math.abs(l.y - item.y) < 0.5);
    if (line) {
      line.text = `${line.text} ${item.str}`;
      line.end = Math.max(line.end, item.x + item.width);
      line.x = Math.min(line.x, item.x);
    } else {
      out.push({ text: item.str, x: item.x, y: item.y, end: item.x + item.width });
    }
  }
  return out.map((l) => ({ ...l, text: l.text.replace(/\s+/g, " ").trim() }));
}

const helveticaWidth = (text: string, size: number) => {
  const metrics = StandardFont.load("Helvetica");
  const names: Record<string, string> = { " ": "space", ".": "period", ",": "comma", ":": "colon", "1": "one", "2": "two", "5": "five", "0": "zero" };
  return [...text].reduce((sum, c) => sum + (metrics.getWidthOfGlyph(names[c] ?? c) as number), 0) * (size / 1000);
};

// ── Reading ──────────────────────────────────────────────────────────────

describe("reading runs", () => {
  it("finds each line of a browser-made PDF where pdf.js draws it", async () => {
    const bytes = fixture("chromium-text.pdf");
    const runs = await viewRuns(bytes);
    const { items } = await textOnScreen(bytes, 1);
    expect(runs.map((r) => r.text)).toEqual(items.map((i) => i.str));
    runs.forEach((run, i) => {
      expect(run.x).toBeCloseTo(items[i].x, 2);
      expect(run.y).toBeCloseTo(items[i].y, 2);
      expect(run.width).toBeCloseTo(items[i].width, 1);
      expect(run.editable).toBe(true);
    });
    expect(runs[2].run.font).toMatchObject({ name: "Tinos-Regular", family: "serif", bold: false });
    expect(runs[1].run.font).toMatchObject({ name: "Arimo-Bold", family: "sans", bold: true });
  });

  it("reads standard fonts, kerned TJ arrays and turned pages", async () => {
    for (const rotate of [0, 90]) {
      const bytes = await handmade(
        ({ helvetica, arimo, name }) => `BT ${name(helvetica)} 12 Tf 60 700 Td (Hello, world) Tj ET
          BT ${name(arimo)} 16 Tf 1 0 0 1 60 640 Tm [${hex(arimo, "AV")} 80 ${hex(arimo, "AVA")} -2000 ${hex(arimo, "Far")}] TJ ET`,
        rotate,
      );
      const runs = await viewRuns(bytes);
      const { items } = await textOnScreen(bytes, 1);
      expect(runs.map((r) => r.text)).toEqual(["Hello, world", "AVAVA", "Far"]);
      for (const run of runs) {
        const item = items.find((i) => i.str === run.text)!;
        expect(run.x).toBeCloseTo(item.x, 2);
        expect(run.y).toBeCloseTo(item.y, 2);
      }
    }
  });

  it("leaves out invisible text such as an OCR layer", async () => {
    const bytes = await handmade(({ helvetica, name }) => `BT 3 Tr ${name(helvetica)} 12 Tf 60 700 Td (Hidden) Tj ET BT 0 Tr ${name(helvetica)} 12 Tf 60 600 Td (Shown) Tj ET`);
    expect((await viewRuns(bytes)).map((r) => r.text)).toEqual(["Shown"]);
  });
});

// ── Rewriting ────────────────────────────────────────────────────────────

describe("rewriting runs", () => {
  it("rewrites with the run's own font when it has the glyphs", async () => {
    const src = fixture("chromium-text.pdf");
    const before = await textOnScreen(src, 1);
    const { bytes, outcome } = await rewrite(src, [{ run: 0, text: "Fatura no: 2024-110 / Tarih: 21.11.2026" }]);
    expect(outcome).toEqual({ substituted: [], missing: [] });
    const after = await textOnScreen(bytes, 1);
    expect(after.items.map((i) => i.str)).toEqual(["Fatura no: 2024-110 / Tarih: 21.11.2026", ...before.items.slice(1).map((i) => i.str)]);
    after.items.forEach((item, i) => {
      expect(item.x).toBeCloseTo(before.items[i].x, 2);
      expect(item.y).toBeCloseTo(before.items[i].y, 2);
    });
    expect((await fontKeys(bytes)).some((k) => k.startsWith("SPDF"))).toBe(false);
  });

  it("writes characters the subset lacks with a matching substitute, in the run's colour", async () => {
    const src = fixture("chromium-text.pdf");
    const { bytes, outcome } = await rewrite(src, [{ run: 3, text: "Mavi renkli bir paragraf" }]);
    expect(outcome.substituted).toEqual([3]);
    const line = (await lines(bytes)).find((l) => l.text.startsWith("Mavi"))!;
    expect(line.text).toBe("Mavi renkli bir paragraf");
    expect(line.x).toBeCloseTo(45, 2);
    // The substituted word is drawn in the line's blue.
    const runs = await viewRuns(bytes);
    const run = runs[3];
    const { pixel } = await renderPage(bytes, 1, 2);
    let blue = 0;
    for (let x = run.x + 60; x < run.x + run.width; x += 0.5) {
      for (let y = run.y - 8; y < run.y; y += 0.5) {
        const [r, , b] = pixel(x * 2, y * 2);
        if (b > r + 60) blue += 1;
      }
    }
    expect(blue).toBeGreaterThan(20);
  });

  it("writes letters the run's font lacks with another copy of the same font", async () => {
    // Word keeps a WinAnsi and an Identity-H copy of each font; here Arimo plays the second copy of "Helvetica".
    const made = await handmade(
      ({ helvetica, arimo, name }) => `BT ${name(helvetica)} 12 Tf 60 700 Td (Ali Veli) Tj ET BT ${name(arimo)} 12 Tf 60 680 Td [${hex(arimo, "Ayşe")}] TJ ET`,
    );
    const doc = await PDFDocument.load(made);
    for (const [, object] of doc.context.enumerateIndirectObjects()) {
      const base = object instanceof PDFDict ? object.lookupMaybe(PDFName.of("BaseFont"), PDFName) : undefined;
      if (base?.decodeText().startsWith("Arimo")) (object as PDFDict).set(PDFName.of("BaseFont"), PDFName.of("ABCDEF+Helvetica"));
    }
    const { bytes, outcome } = await rewrite(await doc.save(), [{ run: 0, text: "Ayşe Veli" }]);
    expect(outcome.substituted).toEqual([]);
    expect((await fontKeys(bytes)).some((k) => k.startsWith("SPDF"))).toBe(false);
    expect((await pageTexts(bytes))[0]).toContain("Ayşe Veli");
    // Read back, the line is one run again although it now uses both copies.
    expect((await viewRuns(bytes))[0]).toMatchObject({ text: "Ayşe Veli", x: 60 });
  });

  it("deletes a run and leaves the rest of its line where it was", async () => {
    const src = await handmade(({ helvetica, name }) => `BT ${name(helvetica)} 12 Tf 60 700 Td [(Ad: Ali) -15000 (Soyad: Veli) -2000 (Tarih)] TJ ET`);
    expect((await viewRuns(src)).map((r) => r.text)).toEqual(["Ad: Ali", "Soyad: Veli", "Tarih"]);
    const before = await textOnScreen(src, 1);
    const { bytes } = await rewrite(src, [{ run: 1, text: "" }]);
    const after = await textOnScreen(bytes, 1);
    expect(after.items.map((i) => i.str)).toEqual(["Ad: Ali", "Tarih"]);
    expect(after.items[1].x).toBeCloseTo(before.items.find((i) => i.str === "Tarih")!.x, 3);
  });

  it("moves the shared end of a run by the change in width, keeping its spacing", async () => {
    const src = await handmade(({ helvetica, name }) => `BT ${name(helvetica)} 12 Tf 60 700 Td (Toplam 120 TL) Tj ET BT ${name(helvetica)} 12 Tf 60 680 Td (Alt satir) Tj ET`);
    const { bytes } = await rewrite(src, [{ run: 0, text: "Toplam 1.250 TL" }]);
    const { items } = await textOnScreen(bytes, 1);
    expect(items.map((i) => i.str)).toEqual(["Toplam 1.250 TL", "Alt satir"]);
    expect(items[0].x).toBeCloseTo(60, 3);
    expect(items[0].width).toBeCloseTo(helveticaWidth("Toplam 1.250 TL", 12), 2);
  });

  it("keeps the line moves and spacing of ' and \" operators", async () => {
    const src = await handmade(
      ({ helvetica, name }) => `BT ${name(helvetica)} 12 Tf 14 TL 60 700 Td (First line) Tj (Second line) ' 2 1 (Third line) " (Fourth line) ' ET`,
    );
    const before = await lines(src);
    const { bytes } = await rewrite(src, [
      { run: 1, text: "Second row" },
      { run: 2, text: "Third row" },
    ]);
    const after = await lines(bytes);
    expect(after.map((l) => l.text)).toEqual(["First line", "Second row", "Third row", "Fourth line"]);
    after.forEach((line, i) => {
      expect(line.x).toBeCloseTo(60, 3);
      expect(line.y).toBeCloseTo(before[i].y, 3);
    });
    // Character spacing 1 and word spacing 2 still apply to the third and fourth lines
    // (pdf.js leaves the spacing after the last glyph out of the width).
    expect(after[2].end - after[2].x).toBeCloseTo(helveticaWidth("Third row", 12) + 8 + 2, 2);
    expect(after[3].end).toBeCloseTo(before[3].end, 3);
  });

  it("leaves gaps for spaces when the font has no space glyph", async () => {
    const src = await handmade(({ arimo, name }) => `BT ${name(arimo)} 20 Tf 60 700 Td [${hex(arimo, "Hello")} -333 ${hex(arimo, "world")}] TJ ET`);
    expect((await viewRuns(src))[0].text).toBe("Hello world");
    const { bytes, outcome } = await rewrite(src, [{ run: 0, text: "Hello old world" }]);
    expect(outcome.substituted).toEqual([]);
    expect((await pageTexts(bytes))[0].replace(/\s+/g, " ")).toBe("Hello old world");
  });

  it("changes nothing outside the rewritten run", async () => {
    const src = fixture("chromium-text.pdf");
    const run = (await viewRuns(src))[1];
    const { bytes } = await rewrite(src, [{ run: 1, text: "Toplam tutar: 2.150,00 TL" }]);
    const a = await renderPage(src, 1);
    const b = await renderPage(bytes, 1);
    const size = run.run.size;
    const box = { x0: run.x - 3, x1: run.x + run.width + 3, y0: run.y - 1.2 * size * 0.75 - 3, y1: run.y + 0.4 * size * 0.75 + 3 };
    let outside = 0;
    let inside = 0;
    for (let y = 0; y < a.height; y += 1) {
      for (let x = 0; x < a.width; x += 1) {
        const same = a.pixel(x, y).every((v, k) => v === b.pixel(x, y)[k]);
        const within = x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
        if (!same && within) inside += 1;
        if (!same && !within) outside += 1;
      }
    }
    expect(inside).toBeGreaterThan(0);
    expect(outside).toBe(0);
  });

  it("puts new text in the same place on a turned page", async () => {
    const src = await handmade(({ helvetica, name }) => `BT ${name(helvetica)} 14 Tf 80 500 Td (Rotated text) Tj ET`, 90);
    const before = await textOnScreen(src, 1);
    const { bytes } = await rewrite(src, [{ run: 0, text: "Rotated words" }]);
    const after = await textOnScreen(bytes, 1);
    expect(after.items[0].str).toBe("Rotated words");
    expect(after.items[0].x).toBeCloseTo(before.items[0].x, 3);
    expect(after.items[0].y).toBeCloseTo(before.items[0].y, 3);
    expect(after.items[0].angle).toBeCloseTo(before.items[0].angle, 3);
  });

  it("is applied before drawn items and checks it rewrites the run the editor saw", async () => {
    const src = fixture("chromium-text.pdf");
    const out = await applyEdits(
      { bytes: src },
      [
        { kind: "replace", page: 0, run: 4, original: "Ad: Ali", text: "Ad: Ayşe" },
        { kind: "text", page: 0, x: 300, y: 400, text: "Ek not", family: "sans", bold: false, size: 12, color: "#000000" },
      ],
      fontBytes,
    );
    const text = (await pageTexts(out))[0];
    expect(text).toContain("Ad: Ayşe");
    expect(text).toContain("Ek not");
    await expect(applyEdits({ bytes: src }, [{ kind: "replace", page: 0, run: 4, original: "Ad: Veli", text: "x" }], fontBytes)).rejects.toThrow(TextEditError);
  });
});

// ── Documents from other producers ───────────────────────────────────────

/** Pixels that differ between two renders, outside a view-space box (with a 2 px margin). */
async function changedOutside(a: Uint8Array, b: Uint8Array, box: { x0: number; x1: number; y0: number; y1: number }) {
  const ra = await renderPage(a, 1);
  const rb = await renderPage(b, 1);
  let changed = 0;
  for (let y = 0; y < ra.height; y += 1) {
    for (let x = 0; x < ra.width; x += 1) {
      if (x >= box.x0 - 2 && x <= box.x1 + 2 && y >= box.y0 - 2 && y <= box.y1 + 2) continue;
      if (ra.pixel(x, y).some((v, k) => v !== rb.pixel(x, y)[k])) changed += 1;
    }
  }
  return changed;
}

describe("documents from other producers", () => {
  // cairo embeds each font twice (WinAnsi and Identity-H) and switches copies
  // letter by letter, as Word does; LibreOffice writes simple TrueType subsets.
  for (const [file, lines] of [
    ["cairo-text.pdf", 9],
    ["libreoffice-text.pdf", 11],
  ] as const) {
    it(`reads whole lines of ${file} and rewrites each one in place`, async () => {
      const src = fixture(file);
      const runs = await viewRuns(src);
      const { items } = await textOnScreen(src, 1);
      expect(runs.length).toBe(lines);
      for (const { run, x, y, width } of runs) {
        // Each run lies on a line pdf.js reads, starting inside one of its items.
        const line = items.filter((i) => Math.abs(i.y - y) < 0.6);
        expect(line.some((i) => x >= i.x - 0.6 && x <= i.x + i.width + 0.6)).toBe(true);
        expect(squash(line.map((i) => i.str).join(""))).toContain(squash(run.text));
        expect(run.editable).toBe(true);

        // Swap two letters: the document's fonts have both, whichever copy holds them.
        const chars = [...run.text];
        const i = chars.findIndex((c) => c.trim());
        const j = chars.findIndex((c, k) => k > i && c.trim() && c !== chars[i]);
        [chars[i], chars[j]] = [chars[j], chars[i]];
        const swapped = chars.join("");
        const { bytes, outcome } = await rewrite(src, [{ run: run.index, text: swapped }]);
        expect(outcome.substituted).toEqual([]);
        expect(squash((await textOnScreen(bytes, 1)).items.map((it) => it.str).join(""))).toContain(squash(swapped));
        // Upright pages: one em of the run is its font size in view points.
        const size = Math.hypot(run.matrix[2], run.matrix[3]);
        const box = { x0: x - 1, x1: x + width + 1, y0: y - size * run.font.ascent - 1, y1: y - size * run.font.descent + 1 };
        expect(await changedOutside(src, bytes, box)).toBe(0);
      }
    });
  }
});

const squash = (text: string) => text.replace(/\s+/g, "");

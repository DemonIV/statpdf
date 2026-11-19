import { PDFDocument, PDFName, PDFString } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { infoDict, loadPdf, PdfError } from "./core";
import { describeSecurity, protectPdf, unlockPdf } from "./security";
import { fixture, infoWithPdfJs, latin1Text, makePdf, openWithPdfJs, pageTexts } from "./test-utils";

// The fixtures are encrypted by pypdf (scripts/pdf_fixtures.py) and read
// back with pdf.js, so neither side of a check is our own code.
const TITLE = "Rapor (taslak) \\ 1) Şişli";
const AUTHOR = "Ayşe Yılmaz";
const cases = [
  { file: "aes256.pdf", password: "kullanıcı", algorithm: "AES-256" },
  { file: "aes128.pdf", password: "parola", algorithm: "AES-128" },
  { file: "rc4-128.pdf", password: "parola", algorithm: "RC4 128-bit" },
];

async function annotationsOf(bytes: Uint8Array) {
  const pdf = await openWithPdfJs(bytes);
  const outline = await pdf.getOutline();
  const annots = await (await pdf.getPage(1)).getAnnotations();
  await pdf.close();
  return {
    outline: outline?.map((o) => o.title),
    note: annots.find((a) => a.subtype === "Text")?.contentsObj?.str,
    url: annots.find((a) => a.subtype === "Link")?.url,
  };
}

describe("unlocking", () => {
  for (const { file, password } of cases) {
    it(`decrypts ${file} with its open password`, async () => {
      const out = await unlockPdf(fixture(file), password);
      expect(await pageTexts(out)).toEqual(["Page 1 secret text", "Page 2 secret text"]);
      const info = await infoWithPdfJs(out);
      expect(info.Title).toBe(TITLE);
      expect(info.Author).toBe(AUTHOR);
      expect(await annotationsOf(out)).toEqual({ outline: ["1) Giriş"], note: "Not: (önemli", url: "https://example.org/a(b" });
      // The copy is plain: pdf-lib itself reads it as unencrypted.
      expect((await PDFDocument.load(out)).isEncrypted).toBe(false);
    });
  }

  it("opens with the owner password too", async () => {
    const out = await unlockPdf(fixture("aes256.pdf"), "sahip-1");
    expect((await pageTexts(out))[0]).toBe("Page 1 secret text");
  });

  it("asks for a password, then rejects a wrong one", async () => {
    await expect(unlockPdf(fixture("aes128.pdf"))).rejects.toMatchObject({ reason: "encrypted" });
    await expect(unlockPdf(fixture("aes128.pdf"), "yanlış")).rejects.toMatchObject({ reason: "wrong-password" });
  });

  it("lifts restrictions from a file that opens without a password", async () => {
    const out = await unlockPdf(fixture("restricted.pdf"));
    const pdf = await openWithPdfJs(out);
    expect(await pdf.getPermissions()).toBeNull();
    await pdf.close();
    expect((await infoWithPdfJs(out)).Title).toBe(TITLE);
  });

  it("keeps decrypted literal strings intact", async () => {
    // Some writers store encrypted strings as escaped literals rather than
    // hex. Build such a file and check that the bytes survive the round trip.
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.encrypt({ userPassword: "a", ownerPassword: "b" });
    const security = doc.context.security!;
    const info = infoDict(doc);
    const infoRef = doc.context.trailerInfo.Info as import("@cantoo/pdf-lib").PDFRef;
    const plain = new TextEncoder().encode("(x) \\ y)");
    const sealed = security.getEncryptFn(infoRef.objectNumber, infoRef.generationNumber)(plain);
    const escaped = Array.from(sealed, (b) => {
      const c = String.fromCharCode(b);
      return c === "(" || c === ")" || c === "\\" ? `\\${c}` : b === 10 ? "\\n" : b === 13 ? "\\r" : c;
    }).join("");
    info.set(PDFName.of("Title"), PDFString.of(escaped));
    const locked = await doc.save({ useObjectStreams: false });
    expect((await infoWithPdfJs(locked, "a")).Title).toBe("(x) \\ y)");
    const out = await unlockPdf(locked, "a");
    expect((await infoWithPdfJs(out)).Title).toBe("(x) \\ y)");
  });
});

describe("protecting", () => {
  const options = { userPassword: "Gizli-Şifre 1", ownerPassword: "sahip", allowPrinting: false, allowCopying: false, allowModifying: false };

  it("encrypts with AES-256 so pdf.js needs the password", async () => {
    const src = await makePdf(2, (doc) => doc.setTitle(TITLE));
    const out = await protectPdf(src, options);
    await expect(openWithPdfJs(out)).rejects.toMatchObject({ name: "PasswordException" });
    await expect(openWithPdfJs(out, "yanlış")).rejects.toMatchObject({ name: "PasswordException" });
    expect(await pageTexts(out, options.userPassword)).toEqual(["Sayfa 1", "Sayfa 2"]);
    expect(await pageTexts(out, "sahip")).toEqual(["Sayfa 1", "Sayfa 2"]);
    expect((await describeSecurity(out)).algorithm).toBe("AES-256");
  });

  it("encrypts strings in dictionaries, so the title is neither plain nor garbled", async () => {
    const src = await makePdf(1, (doc) => {
      doc.setTitle(TITLE);
      doc.setAuthor(AUTHOR);
    });
    const out = await protectPdf(src, options);
    expect(latin1Text(out)).not.toContain("Rapor");
    const info = await infoWithPdfJs(out, options.userPassword);
    expect(info.Title).toBe(TITLE);
    expect(info.Author).toBe(AUTHOR);
  });

  it("records the chosen permissions", async () => {
    const out = await protectPdf(await makePdf(1), { ...options, allowPrinting: true });
    const security = await describeSecurity(out);
    expect(security).toMatchObject({ encrypted: true, needsPassword: true });
    expect(security.permissions).toEqual({ printing: true, copying: false, modifying: false, annotating: false });
  });

  it("can restrict permissions without an open password", async () => {
    const out = await protectPdf(await makePdf(1), { ...options, userPassword: "", ownerPassword: "" });
    const security = await describeSecurity(out);
    expect(security.needsPassword).toBe(false);
    expect(security.permissions?.printing).toBe(false);
    expect(await pageTexts(out)).toEqual(["Sayfa 1"]);
  });

  it("round-trips through our own loader", async () => {
    const out = await protectPdf(await makePdf(3, (doc) => doc.setTitle(TITLE)), options);
    const doc = await loadPdf(out, { password: options.userPassword });
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getTitle()).toBe(TITLE);
    const plain = await unlockPdf(out, options.userPassword);
    expect(await pageTexts(plain)).toEqual(["Sayfa 1", "Sayfa 2", "Sayfa 3"]);
    expect((await infoWithPdfJs(plain)).Title).toBe(TITLE);
  });
});

describe("describing protection", () => {
  it("names the algorithm and whether a password is needed", async () => {
    for (const { file, algorithm } of cases) {
      expect(await describeSecurity(fixture(file))).toMatchObject({ encrypted: true, needsPassword: true, algorithm });
    }
    const restricted = await describeSecurity(fixture("restricted.pdf"));
    expect(restricted).toMatchObject({ encrypted: true, needsPassword: false });
    expect(restricted.permissions?.printing).toBe(false);
    expect(await describeSecurity(await makePdf(1))).toMatchObject({ encrypted: false, needsPassword: false });
  });

  it("rejects non-PDF input", async () => {
    await expect(describeSecurity(new Uint8Array([1, 2, 3]))).rejects.toBeInstanceOf(PdfError);
  });
});

import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFStream, PDFString, type PDFObject } from "@cantoo/pdf-lib";
import { loadPdf, PdfError, savePdf } from "./core";

// Password protection and its removal. pdf-lib's encryption covers the
// key setup and stream encryption, but its writer leaves strings in
// dictionaries (titles, bookmark names, link targets) unencrypted, which
// readers then "decrypt" into garbage. `protectPdf` encrypts those strings
// itself and writes every object at the top level, where each string is
// encrypted with its own object's key.

export interface ProtectOptions {
  /** Asked for when the file is opened. Empty: it opens freely and only the permissions apply. */
  userPassword: string;
  /** Lifts the permissions. When empty a random one is used, so nobody can lift them. */
  ownerPassword?: string;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowModifying: boolean;
}

export async function protectPdf(bytes: Uint8Array, options: ProtectOptions, source: { password?: string } = {}): Promise<Uint8Array> {
  const doc = await loadPdf(bytes, source);
  doc.setModificationDate(new Date());
  doc.encrypt({
    algorithm: "AES-256",
    userPassword: options.userPassword,
    ownerPassword: options.ownerPassword || randomPassword(),
    permissions: {
      printing: options.allowPrinting ? "highResolution" : false,
      copying: options.allowCopying,
      modifying: options.allowModifying,
      annotating: options.allowModifying,
      fillingForms: options.allowModifying,
      documentAssembly: options.allowModifying,
      // Screen readers keep working whatever the copy setting.
      contentAccessibility: true,
    },
  });
  encryptStrings(doc);
  return savePdf(doc, { touch: false, objectStreams: false });
}

/** Writes a decrypted copy. With no password, works for files that only restrict permissions. */
export async function unlockPdf(bytes: Uint8Array, password?: string): Promise<Uint8Array> {
  const doc = await loadPdf(bytes, { password });
  return savePdf(doc, { touch: false });
}

function randomPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function encryptStrings(doc: PDFDocument): void {
  const { context } = doc;
  const security = context.security;
  if (!security) throw new Error("encrypt() must run first");
  const encryptRef = context.trailerInfo.Encrypt;
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (ref === encryptRef) continue;
    const encrypt = security.getEncryptFn(ref.objectNumber, ref.generationNumber);
    encryptIn(object, encrypt);
  }
}

function encryptIn(object: PDFObject, encrypt: (bytes: Uint8Array) => Uint8Array): void {
  const seal = (value: PDFObject) =>
    value instanceof PDFString || value instanceof PDFHexString ? PDFHexString.fromBytes(encrypt(value.asBytes())) : null;
  if (object instanceof PDFDict) {
    const type = object.get(PDFName.of("Type"));
    // A signature's /Contents is never encrypted (ISO 32000-2, 7.6.2).
    const signature = type === PDFName.of("Sig") || type === PDFName.of("DocTimeStamp");
    for (const [key, value] of object.entries()) {
      if (signature && key === PDFName.of("Contents")) continue;
      const sealed = seal(value);
      if (sealed) object.set(key, sealed);
      else encryptIn(value, encrypt);
    }
  } else if (object instanceof PDFArray) {
    for (let i = 0; i < object.size(); i += 1) {
      const value = object.get(i);
      const sealed = seal(value);
      if (sealed) object.set(i, sealed);
      else encryptIn(value, encrypt);
    }
  } else if (object instanceof PDFStream) {
    encryptIn(object.dict, encrypt);
  }
}

// ── Inspecting a file's protection ───────────────────────────────────────

export interface SecurityInfo {
  encrypted: boolean;
  /** An open password is required (otherwise only permissions are restricted). */
  needsPassword: boolean;
  /** e.g. "AES-256", "RC4 128-bit"; null when not encrypted or not recognised. */
  algorithm: string | null;
  permissions: {
    printing: boolean;
    copying: boolean;
    modifying: boolean;
    annotating: boolean;
  } | null;
}

export async function describeSecurity(bytes: Uint8Array): Promise<SecurityInfo> {
  let raw: PDFDocument;
  try {
    raw = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  } catch (cause) {
    throw new PdfError("invalid", { cause });
  }
  if (!raw.isEncrypted) return { encrypted: false, needsPassword: false, algorithm: null, permissions: null };
  const encrypt = raw.context.lookup(raw.context.trailerInfo.Encrypt);
  const dict = encrypt instanceof PDFDict ? encrypt : null;
  const num = (key: string) => dict?.lookupMaybe(PDFName.of(key), PDFNumber)?.asNumber();
  const p = num("P") ?? -1;
  let needsPassword = false;
  try {
    await loadPdf(bytes);
  } catch (error) {
    if (!(error instanceof PdfError) || error.reason !== "encrypted") throw error;
    needsPassword = true;
  }
  return {
    encrypted: true,
    needsPassword,
    algorithm: algorithmName(dict, num("V"), num("Length")),
    permissions: {
      printing: (p & (1 << 2)) !== 0,
      modifying: (p & (1 << 3)) !== 0,
      copying: (p & (1 << 4)) !== 0,
      annotating: (p & (1 << 5)) !== 0,
    },
  };
}

function algorithmName(dict: PDFDict | null, v: number | undefined, length: number | undefined): string | null {
  if (v === 5) return "AES-256";
  if (v === 4) {
    const filter = dict?.lookupMaybe(PDFName.of("CF"), PDFDict)?.lookupMaybe(PDFName.of("StdCF"), PDFDict);
    const method = filter?.get(PDFName.of("CFM"));
    return method === PDFName.of("AESV2") ? "AES-128" : "RC4 128-bit";
  }
  if (v === 2) return `RC4 ${length ?? 40}-bit`;
  if (v === 1) return "RC4 40-bit";
  return null;
}
